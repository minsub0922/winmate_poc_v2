"""채팅 로직 — 대화형 제안서의 라우팅 · 답 · 프롬프트를 한곳에서 정한다(관리자 「채팅 로직 관리」). 앱은 그 값으로 동작한다.

* 기본값: ``proposal_chat.py`` 의 상수와, 화면과 함께 쓰는 ``app/web/src/domain/proposals/chat-start.json``(인사 · 추천 질문 · 버튼 이름).
* 관리자가 바꾼 값만 한 JSON 파일에 남는다(``WINMATE_CHAT_LOGIC``, 기본 ``app/data/runtime/chat_logic.json`` — ``{v, rev, at, by, set: {경로: 값}}``).
* 앱은 요청마다 :func:`current` 로 기본값에 그 값을 덮은 문서를 읽는다. 파일이 바뀌면 다시 읽으므로 서버를 다시 띄우지 않아도 된다.
  화면은 ``GET /api/proposal-chat/logic``(:func:`client_view`)을 받고, 턴 결과의 ``logic``(문서의 지문)이 달라지면 다시 받는다.

문서의 모양(:func:`defaults`): ``system`` · ``floors`` · ``intents``(라우팅 종류마다 판단 기준 ``when`` · 답) · ``custom``(관리자가 더한 종류 —
정해진 문장이나 LLM 이 쓴 한두 문장으로 답한다) · ``files``(첨부 파일의 종류 판단 · 확인 문장) · ``start``(인사 · 추천 질문) · ``tasks``(추천 ·
지식 베이스 · 장 나누기 · 샘플 활용의 프롬프트와 문턱). 값마다의 규칙은 :data:`FIELDS` — 관리자 화면은 이 목록으로 입력칸을 그리고, 저장은
같은 규칙으로 검증한다(:func:`check`). 규칙에 맞지 않는 값은 저장되지 않고, 파일이 망가졌으면 기본값으로 동작한다.
"""
from __future__ import annotations

from contextlib import contextmanager
import copy
import hashlib
import json
import os
import re
import threading
import time
from pathlib import Path
from typing import Any, Dict, Iterator, List, Optional, Sequence, Tuple

ROOT = Path(__file__).resolve().parents[2]
START_FILE = ROOT / 'app/web/src/domain/proposals/chat-start.json'
DEFAULT_PATH = ROOT / 'app/data/runtime/chat_logic.json'
VERSION = 1
MAX_CUSTOM = 12
CUSTOM_KEY = re.compile(r'c_[a-z0-9]{4,12}\Z')
TAG = re.compile(r'@\{((?:product|solution|subscription):[A-Za-z0-9_.-]{1,80})\}')
BRANCHES = ('route', 'recommend', 'knowledge', 'deck_plan', 'sample_plan')
EXAMPLE_KINDS = ('brief', 'rfp', 'deck')   # rfp · deck: 파일이 있어야 하는 질문
WIDER = {   # /v2/turn 이 더 고를 수 있는 일(chat_actions.py) — 이름은 관리자 화면의 항목 이름
    'composing': '제안서 제작 시작', 'sample_search': '샘플 사례 찾기', 'dss_edit': 'DSS 추가 · 삭제 · 교체', 'improve': '만든 제안서 고치기', 'layout_choice': '다른 레이아웃 구성 보기',
    'recompose': '제안서 다시 구성', 'market_research': '시장 자료 찾기', 'history_search': '이전 제안서 찾기',
}
# 못 알아들었을 때 「가능한 작업」으로 보여 주는 말 — 켜 둔 일만
CAN_DO = (('brief', '요구사항이나 요구서로 제안서 만들기'), ('recommend', '제품 · 솔루션 · 서비스 추천'), ('sample_search', '비슷한 샘플 사례 찾기'),
          ('dss_edit', '연결한 제품 · 솔루션 바꾸기'), ('improve', '만든 제안서 고치기'), ('layout_choice', '레이아웃 구성 고르기'),
          ('market_research', '시장 자료 찾기'), ('history_search', '이전 제안서 찾기'))
SPOKEN = ('improve', 'layout_choice', 'recompose')   # 그 가운데 모델이 답을 쓰는 것 — 나머지는 카드가 답이다(추천 질문도 그렇다)
BUILT_IN = (*WIDER, 'brief', 'revise', 'recommend', 'confirm_file', 'file_yes', 'file_fix', 'ask_deck_use', 'use_deck', 'use_content', 'others')


class Conflict(Exception):
    """The record changed since the editor loaded it (another window saved first)."""


class LogicError(ValueError):
    """The document breaks a rule: ``problems`` = [{path, message}]."""

    def __init__(self, problems: List[dict]) -> None:
        super().__init__(problems[0]['message'] if problems else '채팅 로직이 올바르지 않습니다.')
        self.problems = problems


def store_path() -> Path:
    return Path(os.environ.get('WINMATE_CHAT_LOGIC') or DEFAULT_PATH)


# ================================================================ defaults
_DEFAULTS: Optional[dict] = None


def defaults() -> dict:
    """The built-in logic (a fresh copy)."""
    global _DEFAULTS
    if _DEFAULTS is None:
        from . import proposal_chat as pc   # the constants are the defaults (imported here: proposal_chat imports this module)
        start = json.loads(START_FILE.read_text(encoding='utf-8'))
        hint = pc.REPLY_HINT
        _DEFAULTS = {
            'system': pc.SYSTEM,
            'floors': {'route': pc.ROUTE_CONFIDENCE, 'file': pc.FIELD_CONFIDENCE},
            'intents': {
                'brief': {'on': True, 'when': pc.ACTIONS['brief'], 'reply': hint['brief']},
                'revise': {'on': True, 'when': pc.ACTIONS['revise'], 'reply': hint['revise']},
                'recommend': {'on': True, 'when': pc.ACTIONS['recommend']},
                **{key: {'on': True, 'when': pc.ACTIONS[key], **({'reply': hint[key]} if key in SPOKEN else {})} for key in WIDER},
                'file_yes': {'when': pc.ACTIONS['file_yes']},
                'file_fix': {'when': pc.ACTIONS['file_fix']},
                'ask_deck_use': {'on': True, 'when': pc.ACTIONS['ask_deck_use'], 'text': pc.DECK_USE_REPLY},
                'use_deck': {'on': True, 'when': pc.ACTIONS['use_deck'], 'reply': hint['use_deck'], 'ask': start['deck_uses']['use_deck']},
                'use_content': {'on': True, 'when': pc.ACTIONS['use_content'], 'reply': hint['use_content'], 'ask': start['deck_uses']['use_content']},
                'others': {'on': True, 'when': pc.ACTIONS['others'], 'text': pc.OTHERS_REPLY, 'button': True,
                           'button_label': start['others']['button_label'], 'request_prefix': start['others']['request_prefix']},
            },
            'custom': [],
            # 두 분기가 있는 단계에서 Decision 분기를 쓰는가(끄면 그 단계는 LLM 분기만 탄다)
            'branch': {key: True for key in BRANCHES},
            'files': {
                'on': True, 'rule': pc.FILE_KIND_RULE, 'confirm': pc.CONFIRM_REPLY, 'yes': start['yes'],
                'requirements': {'on': True, 'name': pc.FILE_KIND_NAME['requirements'], 'when': pc.FILE_KIND_TEXT['requirements'], 'reply': hint['requirements']},
                'proposal': {'on': True, 'name': pc.FILE_KIND_NAME['proposal'], 'when': pc.FILE_KIND_TEXT['proposal'], 'reply': hint['proposal']},
                'other': {'when': pc.FILE_KIND_TEXT['other']},
            },
            'start': {'greetings': list(start['greetings']), 'examples': [dict(e) for e in start['examples']]},
            'tasks': {
                'recommend': {'rule': pc.RECOMMEND_RULE, 'score': pc.RECOMMEND_SCORE, 'levels': list(pc.RECOMMEND_LEVELS), 'write': pc.RECOMMEND_WRITE_RULE,
                              'none': pc.RECOMMEND_NONE_RULE, 'count': int(start['recommend_count']), 'fit': pc.RECOMMEND_FIT, 'near': pc.RECOMMEND_NEAR,
                              'spread': pc.RECOMMEND_SPREAD, 'unsure': pc.RECOMMEND_UNSURE},
                'knowledge': {'rule': pc.KNOWLEDGE_RULE, 'kind_rule': pc.KNOWLEDGE_KIND_RULE, 'kinds': dict(pc.KNOWLEDGE_KINDS), 'floor': pc.KIND_CONFIDENCE},
                'deck_plan': {'rule': pc.DECK_RULE, 'skip': pc.SKIP_TEXT},
                'sample_plan': {'rule': pc.SAMPLE_RULE, 'floor': pc.SAMPLE_UPDATE},
                'sample_patch': {'rule': pc.PATCH_RULE, 'excluded': pc.PATCH_EXCLUDED, 'full': pc.PATCH_FULL, 'drop': pc.PATCH_DROP},
            },
        }
        for spec in fields():   # the same normal form a saved value has (trimmed) — so "differs from the default" is exact
            value, problem = _value(spec, _get(_DEFAULTS, spec['path']))
            assert not problem, problem
            _set(_DEFAULTS, spec['path'], value)
    return copy.deepcopy(_DEFAULTS)


# ================================================================ fields (what can be set, and its rule)
def _f(path: str, label: str, kind: str = 'text', **rule: Any) -> dict:
    return {'path': path, 'label': label, 'type': kind, **rule}


def _fields() -> List[dict]:
    from . import proposal_chat as pc
    kinds = list(pc.KNOWLEDGE_KINDS)
    out = [
        _f('system', '공통 지시', max=4000),
        _f('floors.route', 'Decision 확신 문턱', 'number', min=0, max=1, step=.05),
        _f('floors.file', '파일 종류 확신 문턱', 'number', min=0, max=1, step=.05),
        _f('start.greetings', '인사', 'lines', min_items=1, max_items=8, max=200),
        _f('start.examples', '추천 질문', 'examples', min_items=0, max_items=3, max=300),
        _f('custom', '더한 종류', 'custom'),
        _f('files.rule', '판단 기준', max=600),
        _f('files.confirm', '확인 문장', 'line', max=200, need=['{name}', '{kind}']),
        _f('files.yes', '버튼', 'line', max=12),
        _f('files.other.when', '그 밖의 파일', max=600),
    ]
    for kind, name in (('requirements', '요구서'), ('proposal', '제안서')):
        out += [_f(f'files.{kind}.on', f'{name} 받기', 'bool'), _f(f'files.{kind}.name', f'{name}를 부르는 이름', 'line', max=12),
                _f(f'files.{kind}.when', f'{name}로 보는 기준', max=600), _f(f'files.{kind}.reply', f'{name}일 때 답에 담을 내용', max=600)]
    for key in ('brief', 'revise', 'recommend', *WIDER, 'use_deck', 'use_content'):
        out.append(_f(f'intents.{key}.when', '판단 기준', max=900))
    for key in ('brief', 'revise', *SPOKEN, 'use_deck', 'use_content'):
        out.append(_f(f'intents.{key}.reply', '답에 담을 내용', max=600))
    for key in ('brief', 'revise', 'recommend', *WIDER, 'ask_deck_use', 'use_deck', 'use_content', 'others'):
        out.append(_f(f'intents.{key}.on', '사용', 'bool'))
    out.append(_f('files.on', '사용', 'bool'))
    out += [_f(f'branch.{key}', 'Decision 사용', 'bool') for key in BRANCHES]
    for key in ('use_deck', 'use_content'):
        out.append(_f(f'intents.{key}.ask', '활용 질문에 놓는 말', 'line', max=120))
    out += [
        _f('intents.file_yes.when', '「맞다」로 보는 기준', max=600), _f('intents.file_fix.when', '「다른 종류」로 보는 기준', max=600),
        _f('intents.ask_deck_use.when', '판단 기준', max=600), _f('intents.ask_deck_use.text', '묻는 문장', 'line', max=160),
        _f('intents.others.when', '판단 기준', max=900), _f('intents.others.text', '답 문장', 'line', max=160),
        _f('intents.others.button', '버튼', 'bool'), _f('intents.others.button_label', '버튼 이름', 'line', max=20),
        _f('intents.others.request_prefix', '요청 글 머리말', 'line', max=30, empty=True),
        _f('tasks.recommend.rule', '고르는 기준(LLM)', max=1500), _f('tasks.recommend.score', '맞는 정도(Decision)', max=600),
        _f('tasks.recommend.levels', '맞는 정도의 단계', 'lines', min_items=4, max_items=4, max=200),
        _f('tasks.recommend.write', '이유 쓰기', max=1200), _f('tasks.recommend.none', '맞는 것이 없을 때', max=1200),
        _f('tasks.recommend.count', '고르는 수', 'number', min=1, max=8, step=1, integer=True),
        _f('tasks.recommend.fit', '추천 문턱', 'number', min=0, max=3, step=.05), _f('tasks.recommend.near', '가까운 것까지', 'number', min=0, max=3, step=.05),
        _f('tasks.recommend.spread', '가장 맞는 것과의 차이', 'number', min=0, max=3, step=.05), _f('tasks.recommend.unsure', 'LLM 으로 넘기는 문턱', 'number', min=0, max=3, step=.05),
        _f('tasks.knowledge.rule', '읽는 기준', max=1500), _f('tasks.knowledge.kind_rule', '갈래 고르는 기준', max=600),
        _f('tasks.knowledge.floor', '갈래 확신 문턱', 'number', min=0, max=1, step=.05),
        *[_f(f'tasks.knowledge.kinds.{k}', k, 'line', max=120) for k in kinds],
        _f('tasks.deck_plan.rule', '장을 파트로 나누는 기준', max=1500), _f('tasks.deck_plan.skip', '옮기지 않는 장', 'line', max=200),
        _f('tasks.sample_plan.rule', '쓸 수 없는 장 고르기', max=2000), _f('tasks.sample_plan.floor', '뺄 장 문턱', 'number', min=0, max=1, step=.05),
        _f('tasks.sample_patch.rule', '샘플 장 고쳐 쓰기', max=8000, need=['{excluded}', '{full}']),
        _f('tasks.sample_patch.excluded', '제외한 대상', max=1500), _f('tasks.sample_patch.full', '표지 · 바뀐 제품', max=1500),
        _f('tasks.sample_patch.drop', '뺄 장 확인', max=3000),
    ]
    return out


FIELDS: List[dict] = []   # filled on first use (needs the defaults)


def fields() -> List[dict]:
    if not FIELDS:
        FIELDS.extend(_fields())
    return FIELDS


def _get(doc: Any, path: str) -> Any:
    for key in path.split('.'):
        doc = doc[key]
    return doc


def _set(doc: dict, path: str, value: Any) -> None:
    keys = path.split('.')
    for key in keys[:-1]:
        doc = doc[key]
    doc[keys[-1]] = value


def _line(value: Any, limit: int, empty: bool = False) -> Optional[str]:
    if not isinstance(value, str):
        return None
    text = value.strip()
    return text if (text or empty) and len(text) <= limit else None


def _custom(value: Any) -> Tuple[Optional[List[dict]], str]:
    """Routing kinds the admin added: answered directly — a fixed sentence, or one the LLM writes from ``text``."""
    if not isinstance(value, list) or len(value) > MAX_CUSTOM:
        return None, f'더한 종류는 {MAX_CUSTOM}개까지입니다.'
    out, seen = [], set()
    for item in value:
        if not isinstance(item, dict) or set(item) - {'key', 'label', 'on', 'when', 'mode', 'text', 'button'}:
            return None, '더한 종류의 형식이 올바르지 않습니다.'
        key, label, when, text = item.get('key'), _line(item.get('label'), 30), _line(item.get('when'), 900), _line(item.get('text'), 600)
        if not isinstance(key, str) or not CUSTOM_KEY.fullmatch(key) or key in seen:
            return None, '더한 종류의 key 가 올바르지 않습니다.'
        if not label or not when or not text or item.get('mode') not in ('fixed', 'llm'):
            return None, f'「{label or key}」: 이름 · 판단 기준 · 답을 모두 적어야 합니다.'
        if item['mode'] == 'fixed' and len(text) > 160:
            return None, f'「{label}」: 정해진 답 문장은 160자 이하입니다.'
        seen.add(key)
        out.append({'key': key, 'label': label, 'on': item.get('on') is not False, 'when': when, 'mode': item['mode'], 'text': text, 'button': item.get('button') is True})
    return out, ''


def _examples(value: Any, rule: dict) -> Tuple[Optional[List[dict]], str]:
    if not isinstance(value, list) or not rule['min_items'] <= len(value) <= rule['max_items']:
        return None, f'추천 질문은 {rule["max_items"]}개까지입니다.'
    out, seen = [], set()
    for item in value:
        kind = item.get('kind') if isinstance(item, dict) else None
        text = _line(item.get('text'), rule['max']) if isinstance(item, dict) else None
        if kind not in EXAMPLE_KINDS or kind in seen or not text:
            return None, '추천 질문은 종류(요구사항 · RFP · 기존 제안서)마다 하나씩, 비어 있지 않아야 합니다.'
        if '@' in TAG.sub('', text):
            return None, '추천 질문의 태그는 @{product:id} · @{solution:id} 모양으로 적습니다.'
        seen.add(kind)
        out.append({'kind': kind, 'text': text})
    return out, ''


def _value(spec: dict, value: Any) -> Tuple[Any, str]:
    """(normalized value, problem) of one field."""
    kind, label = spec['type'], spec['label']
    if kind == 'bool':
        return (value, '') if type(value) is bool else (None, f'{label}: 켜짐 · 꺼짐이어야 합니다.')
    if kind == 'number':
        ok = isinstance(value, (int, float)) and type(value) is not bool and spec['min'] <= value <= spec['max'] and (not spec.get('integer') or int(value) == value)
        return ((int(value) if spec.get('integer') else float(value)), '') if ok else (None, f'{label}: {spec["min"]}~{spec["max"]} 사이의 수여야 합니다.')
    if kind in ('text', 'line'):
        text = _line(value, spec.get('max', 4000), bool(spec.get('empty')))
        if text is None:
            return None, f'{label}: 비어 있지 않은 {spec.get("max", 4000)}자 이하의 글이어야 합니다.'
        if kind == 'line' and '\n' in text:
            return None, f'{label}: 한 줄이어야 합니다.'
        missing = [x for x in spec.get('need', []) if x not in text]
        return (None, f'{label}: {" · ".join(missing)} 자리가 있어야 합니다.') if missing else (text, '')
    if kind == 'lines':
        if not isinstance(value, list) or not spec['min_items'] <= len(value) <= spec['max_items']:
            return None, f'{label}: {spec["min_items"]}~{spec["max_items"]}줄이어야 합니다.'
        rows = [_line(x, spec['max']) for x in value]
        return (None, f'{label}: 줄마다 비어 있지 않은 {spec["max"]}자 이하의 글이어야 합니다.') if None in rows else (rows, '')
    if kind == 'examples':
        return _examples(value, spec)
    return _custom(value)


def check(doc: Any) -> dict:
    """The document with every field normalized — or :class:`LogicError` listing what breaks a rule. Unknown fields are refused."""
    problems: List[dict] = []
    clean = defaults()
    if not isinstance(doc, dict):
        raise LogicError([{'path': '', 'message': '채팅 로직은 JSON 객체여야 합니다.'}])
    known = {spec['path'] for spec in fields()}
    for path in _leaves(doc):
        if path not in known and not any(path.startswith(p + '.') for p in ('custom', 'start.greetings', 'start.examples', 'tasks.recommend.levels')):
            problems.append({'path': path, 'message': f'모르는 항목입니다: {path}'})
    for spec in fields():
        try:
            given = _get(doc, spec['path'])
        except (KeyError, TypeError):
            continue   # not given → the default stays
        value, problem = _value(spec, given)
        if problem:
            problems.append({'path': spec['path'], 'message': problem})
        else:
            _set(clean, spec['path'], value)
    rec = clean['tasks']['recommend']
    if not rec['unsure'] <= rec['near'] <= rec['fit']:
        problems.append({'path': 'tasks.recommend.fit', 'message': '추천 문턱은 「LLM 으로 넘기는 문턱 ≤ 가까운 것까지 ≤ 추천 문턱」 순서여야 합니다.'})
    names = [clean['files'][k]['name'] for k in ('requirements', 'proposal')]
    if names[0] == names[1]:
        problems.append({'path': 'files.proposal.name', 'message': '요구서와 제안서의 이름이 같을 수 없습니다.'})
    if problems:
        raise LogicError(problems)
    return clean


def _leaves(doc: Any, prefix: str = '') -> List[str]:
    if isinstance(doc, dict) and doc:
        return [p for k, v in doc.items() for p in _leaves(v, f'{prefix}.{k}' if prefix else str(k))]
    return [prefix]


# ================================================================ store
_LOCK = threading.Lock()
_CACHE: Dict[str, Any] = {'key': None, 'logic': None}


def _fingerprint(doc: dict) -> str:
    return hashlib.sha1(json.dumps(doc, ensure_ascii=False, sort_keys=True).encode('utf-8')).hexdigest()[:12]


def _read(path: Path) -> dict:
    """The saved record ``{v, rev, at, by, set}`` — an empty one when there is no file or it cannot be read."""
    try:
        raw = json.loads(path.read_text(encoding='utf-8'))
    except (OSError, ValueError):
        return {'set': {}}
    return raw if isinstance(raw, dict) and isinstance(raw.get('set'), dict) else {'set': {}}


def _merged(saved: dict) -> Tuple[dict, List[dict]]:
    """Defaults with the saved values on top. A saved value that no longer passes its rule is left out (reported, not fatal)."""
    doc = defaults()
    by_path = {spec['path']: spec for spec in fields()}
    dropped = []
    for path, given in saved.items():
        spec = by_path.get(path)
        value, problem = _value(spec, given) if spec else (None, f'모르는 항목입니다: {path}')
        if problem:
            dropped.append({'path': path, 'message': problem})
        else:
            _set(doc, path, value)
    return doc, dropped


class Logic(dict):
    """The merged document plus what the server asks of it."""

    stamp = ''      # fingerprint of the document in force — the web reloads its view when a turn reports another one
    meta: dict = {}

    def intent(self, key: str) -> dict:
        return self['intents'].get(key) or next((c for c in self['custom'] if c['key'] == key), {})

    def custom_keys(self) -> List[str]:
        return [c['key'] for c in self['custom'] if c['on']]

    def is_custom(self, key: str) -> bool:
        return any(c['key'] == key for c in self['custom'])

    def on(self, key: str) -> bool:
        """Is this kind of route switched on (every kind can be switched off — the admin's list)."""
        return self['files']['on'] if key in ('file', 'confirm_file') else self['intents'][key].get('on', True)

    def deck_uses(self) -> List[str]:
        return [k for k in ('use_deck', 'use_content') if self.on(k)]

    def file_names(self) -> Dict[str, str]:
        """The file kinds the chat takes → their names. 제안서 needs a way to use it."""
        out = {}
        for kind in ('requirements', 'proposal'):
            if self['files']['on'] and self['files'][kind]['on'] and (kind != 'proposal' or self.deck_uses()):
                out[kind] = self['files'][kind]['name']
        return out

    def decides(self, branch: str) -> bool:
        """Does this step take its Decision branch (when a decision model is configured)."""
        return bool(self['branch'].get(branch, True))

    def when(self, key: str) -> str:
        return self.intent(key).get('when', '')

    def fixed(self, key: str) -> bool:
        """No model writes this action's answer."""
        return key in ('confirm_file', 'ask_deck_use', 'others') or self.intent(key).get('mode') == 'fixed'


_LOCAL = threading.local()


@contextmanager
def using(doc: Any) -> Iterator[Logic]:
    """Run this thread on ``doc`` instead of the saved logic — the admin's unsaved draft (모델 입력 미리 보기 · 시험). The document is
    validated (:class:`LogicError`); nothing is stored and no other request sees it."""
    logic = Logic(check(doc))
    logic.stamp = _fingerprint(logic)
    logic.meta = {'draft': True}
    previous = getattr(_LOCAL, 'logic', None)
    _LOCAL.logic = logic
    try:
        yield logic
    finally:
        _LOCAL.logic = previous


def current() -> Logic:
    """What the app runs on now (re-read when the file changes)."""
    draft = getattr(_LOCAL, 'logic', None)
    if draft is not None:
        return draft
    path = store_path()
    try:
        stat = path.stat()
        key = (str(path), stat.st_mtime_ns, stat.st_size)
    except OSError:
        key = (str(path), 0, 0)
    with _LOCK:
        if _CACHE['key'] != key:
            saved = _read(path) if key[1] else {'set': {}}
            doc, dropped = _merged(saved['set'])
            logic = Logic(doc)
            logic.stamp = _fingerprint(doc)
            logic.meta = {'rev': saved.get('rev') if type(saved.get('rev')) is int else 0, 'stamp': logic.stamp, 'at': saved.get('at'), 'by': saved.get('by'),
                          'changed': sorted(saved['set']), 'dropped': dropped}
            _CACHE.update(key=key, logic=logic)
        return _CACHE['logic']


def _write(changed: dict, by: str, rev: Optional[int]) -> None:
    path = store_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    temp = path.with_name(path.name + f'.{os.getpid()}.tmp')
    with _LOCK:
        previous = _read(path).get('rev')
        previous = previous if type(previous) is int else 0
        if rev is not None and rev != previous:
            raise Conflict('다른 창에서 먼저 저장했습니다. 다시 불러온 뒤 수정해 주세요.')
        record = {'v': VERSION, 'rev': previous + 1, 'at': int(time.time()), 'by': str(by or '')[:80], 'set': changed}
        temp.write_text(json.dumps(record, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
        os.replace(temp, path)
        _CACHE['key'] = None


def save(doc: Any, by: str = '', rev: Optional[int] = None) -> Logic:
    """Validate the whole document and keep what differs from the defaults (``rev``: the record the editor loaded — a newer one is a
    :class:`Conflict`). Atomic; the app picks it up on its next request."""
    clean = check(doc)
    base = defaults()
    _write({spec['path']: _get(clean, spec['path']) for spec in fields() if _get(clean, spec['path']) != _get(base, spec['path'])}, by, rev)
    return current()


SWITCHES = ('intents.brief.on', 'intents.revise.on', 'intents.recommend.on', *(f'intents.{key}.on' for key in WIDER), 'files.on', 'intents.ask_deck_use.on', 'intents.use_deck.on',
            'intents.use_content.on', 'intents.others.on')   # the routing kinds' on/off, in the order of the admin's list
_CUSTOM_SWITCH = re.compile(r'custom\.(c_[a-z0-9]{4,12})\.(on|button)\Z')


def switch(path: Any, on: Any, by: str = '', rev: Optional[int] = None) -> Logic:
    """Throw one switch on its own — a routing kind's on/off, a step's Decision branch, any other on/off value (``custom.<key>.on|button``
    for a kind the admin added). The rest of the saved logic stays as it is and nothing else of the page's unsaved draft is stored.
    The app follows at once, like any save."""
    if type(on) is not bool or not isinstance(path, str):
        raise LogicError([{'path': str(path), 'message': '켜기 · 끄기 값이 올바르지 않습니다.'}])
    saved, _dropped = _merged(_read(store_path())['set'])
    added = _CUSTOM_SWITCH.match(path)
    if added:
        item = next((c for c in saved['custom'] if c['key'] == added.group(1)), None)
        if item is None:
            raise LogicError([{'path': 'custom', 'message': '아직 저장하지 않은 종류입니다. 먼저 저장해 주세요.'}])
        item[added.group(2)] = on
    elif any(spec['path'] == path and spec['type'] == 'bool' for spec in fields()):
        _set(saved, path, on)
    else:
        raise LogicError([{'path': path, 'message': '켜고 끌 수 없는 항목입니다.'}])
    return save(saved, by, rev)


def reset(by: str = '', rev: Optional[int] = None) -> Logic:
    """Back to the built-in logic."""
    _write({}, by, rev)
    return current()


# ================================================================ views
def tags(text: str) -> List[dict]:
    """``'… @{product:qm55c} …'`` → ``[{t}, {ref}, {t}]`` (the web's message segments)."""
    out, at = [], 0
    for m in TAG.finditer(text):
        if m.start() > at:
            out.append({'t': text[at:m.start()]})
        out.append({'ref': m.group(1)})
        at = m.end()
    if at < len(text):
        out.append({'t': text[at:]})
    return out


def client_view(logic: Optional[Logic] = None) -> dict:
    """What the web app needs: the start of a chat, the buttons, the kinds it may be told to answer."""
    logic = logic or current()
    others, files, intents = logic['intents']['others'], logic['files'], logic['intents']
    return {
        'stamp': logic.stamp,
        'routing_version': 2,   # the turn endpoint the screen uses: /v2/turn (chat_actions.py)
        'greetings': logic['start']['greetings'],
        'examples': [{'kind': e['kind'], 'file': e['kind'] != 'brief', 'text': e['text'], 'segs': tags(e['text'])} for e in logic['start']['examples']
                     if (e['kind'] == 'brief' and logic.on('brief')) or (e['kind'] == 'rfp' and 'requirements' in logic.file_names())
                     or (e['kind'] == 'deck' and 'proposal' in logic.file_names())],
        'deck_uses': [{'kind': k, 'text': intents[k]['ask']} for k in logic.deck_uses()],
        'others': {'button': others['button'], 'button_label': others['button_label'], 'request_prefix': others['request_prefix']},
        'yes': files['yes'],
        'file_names': logic.file_names(),
        'attach': bool(logic.file_names()),   # no file kind is on → the web takes no attachment
        'recommend': {'on': logic.on('recommend'), 'count': logic['tasks']['recommend']['count']},
        'custom': [{'key': c['key'], 'button': c['button']} for c in logic['custom'] if c['on']],
        'available_tasks': [text for key, text in CAN_DO if logic.on(key)],
    }


# 관리자 화면의 목록 — 라우팅 종류마다: 이름 · 묶음 · 켜고 끄는 항목 · 그 종류에 딸린 값 · 흐름(단계마다 누가 하는가 · 그 단계가 쓰는 값)
def _step(name: str, by: str, *paths: str, preview: str = '', branch: str = '', decision: Sequence[str] = (), llm: Sequence[str] = ()) -> dict:
    """One step of a kind's flow. ``by``: decision (two branches — Decision · LLM) | llm | fixed | search | app.
    ``paths``: the values the step uses (both branches, when it has two). A two-branch step also says what only one branch uses:
    ``branches`` = {decision: {switch: the path that turns the Decision branch off, fields}, llm: {fields}}.
    ``preview``: which model input · result the step can show (app/api/chat_preview.py) — '' for steps no model of the chat takes part in."""
    out: Dict[str, Any] = {'name': name, 'by': by, 'fields': list(paths)}
    if preview:
        out['preview'] = preview
    if branch:
        out['branches'] = {'decision': {'switch': f'branch.{branch}', 'fields': list(decision)}, 'llm': {'fields': list(llm)}}
    return out


def _route(*paths: str, preview: str = 'route', floor: str = 'floors.route') -> dict:
    """The step that judges where a turn goes (task ``chat.route``): the criteria are both branches', the floor the Decision's, the common instruction the LLM's."""
    return _step('판단', 'decision', *paths, preview=preview, branch='route', decision=[floor], llm=['system'])


def _saved_steps() -> List[dict]:
    """What follows once the requirement is taken: saved · summarized · matched · sample cases found (the app's own search — not this logic)."""
    return [_step('요구사항 저장', 'app'), _step('요약', 'llm'), _step('DSS 매칭', 'app'), _step('샘플 사례', 'search')]


def _wider_steps(key: str) -> List[dict]:
    """What the app does after a turn chose one of :data:`WIDER`."""
    return {
        'composing': [_step('구성', 'app')],
        'sample_search': [_step('업종 · 낱말로 후보', 'search'), _step('순위', 'search')],
        'dss_edit': [_step('뺄 것 · 넣을 것 읽기', 'llm'), _step('DSS 고치기', 'app')],
        'improve': [_step('고칠 장 정하기', 'llm'), _step('그 장만 다시 쓰기', 'llm')],
        'layout_choice': [_step('고를 수 있는 구성', 'app')],
        'recompose': [_step('다시 만들지 확인', 'fixed'), _step('구성', 'app')],
        'market_research': [_step('웹 검색', 'search'), _step('원문 대조', 'llm')],
        'history_search': [_step('내 제안서에서 찾기', 'search')],
    }[key]


def custom_flow() -> List[dict]:
    """The flow of a kind the admin added: judged like every turn, then answered (a fixed sentence, or the LLM writes it)."""
    return [_route(), _step('답', 'fixed', preview='reply')]


def outline() -> List[dict]:
    """The page's entries, in order. ``fields`` = paths of :data:`FIELDS`; ``toggle`` = the path that switches the kind on and off."""
    def answer(key: str) -> dict:
        return _step('답', 'llm', 'system', f'intents.{key}.reply', preview='reply')
    kinds = [spec['path'] for spec in fields() if spec['path'].startswith('tasks.knowledge.kinds.')]
    return [
        {'key': 'common', 'label': '공통', 'group': '기본', 'fields': ['system', 'floors.route'], 'flow': []},
        {'key': 'start', 'label': '시작 화면', 'group': '기본', 'fields': ['start.greetings', 'start.examples'], 'flow': []},
        {'key': 'brief', 'label': '제안서 제작 요청', 'group': '라우팅', 'intent': 'brief', 'toggle': 'intents.brief.on', 'fields': [],
         'flow': [_route('intents.brief.when'), answer('brief'), *_saved_steps(),
                  _step('뺄 장 고르기', 'decision', 'tasks.sample_plan.rule', preview='sample_plan', branch='sample_plan', decision=['tasks.sample_plan.floor']),
                  _step('장 고쳐 쓰기', 'llm', 'tasks.sample_patch.rule', 'tasks.sample_patch.excluded', 'tasks.sample_patch.full', 'tasks.sample_patch.drop', preview='sample_patch'),
                  _step('구성', 'app')]},
        {'key': 'revise', 'label': '요구사항 추가 · 수정', 'group': '라우팅', 'intent': 'revise', 'toggle': 'intents.revise.on', 'fields': [],
         'flow': [_route('intents.revise.when'), answer('revise'), *_saved_steps()]},
        {'key': 'recommend', 'label': 'DSS 추천 질문', 'group': '라우팅', 'intent': 'recommend', 'toggle': 'intents.recommend.on', 'fields': [],
         'flow': [_route('intents.recommend.when'), _step('샘플 사례', 'search'),
                  _step('고르기', 'decision', 'tasks.recommend.count', preview='recommend_pick', branch='recommend',
                        decision=['tasks.recommend.score', 'tasks.recommend.levels', 'tasks.recommend.fit', 'tasks.recommend.near', 'tasks.recommend.spread', 'tasks.recommend.unsure'],
                        llm=['system', 'tasks.recommend.rule']),
                  _step('이유 쓰기', 'llm', 'system', 'tasks.recommend.write', 'tasks.recommend.none', preview='recommend_why'), _step('@태그 답', 'app')]},
        *[{'key': key, 'label': label, 'group': '라우팅', 'intent': key, 'toggle': f'intents.{key}.on', 'fields': [],
           'flow': [_route(f'intents.{key}.when'), *([answer(key)] if key in SPOKEN else []), *_wider_steps(key)]} for key, label in WIDER.items()],
        {'key': 'file', 'label': '첨부 파일 확인', 'group': '라우팅', 'intent': 'confirm_file', 'toggle': 'files.on', 'fields': [],
         'flow': [_route('files.requirements.on', 'files.proposal.on', 'files.rule', 'files.requirements.when', 'files.proposal.when', 'files.other.when', preview='file_kind', floor='floors.file')
                  | {'name': '파일 종류'},
                  _step('확인 문장', 'fixed', 'files.confirm', 'files.requirements.name', 'files.proposal.name', 'files.yes'),
                  _route('intents.file_yes.when', 'intents.file_fix.when', preview='file_answer') | {'name': '확인에 대한 답'},
                  _step('답', 'llm', 'system', 'files.requirements.reply', 'files.proposal.reply', preview='file_reply'), _step('요구서 → 제작 요청', 'app'), _step('제안서 → 읽기 · 복원', 'app')]},
        {'key': 'ask_deck_use', 'label': '제안서 활용 방법 묻기', 'group': '라우팅', 'intent': 'ask_deck_use', 'toggle': 'intents.ask_deck_use.on', 'fields': [],
         'flow': [_route('intents.ask_deck_use.when'), _step('묻는 문장', 'fixed', 'intents.ask_deck_use.text'),
                  _step('고를 말', 'fixed', 'intents.use_deck.ask', 'intents.use_content.ask')]},
        {'key': 'use_deck', 'label': '장표를 그대로 활용', 'group': '라우팅', 'intent': 'use_deck', 'toggle': 'intents.use_deck.on', 'fields': [],
         'flow': [_route('intents.use_deck.when'), answer('use_deck'),
                  _step('장 → 파트', 'decision', 'tasks.deck_plan.rule', 'tasks.deck_plan.skip', preview='deck_plan', branch='deck_plan'),
                  _step('복원한 장 놓기', 'app'), _step('제품 이름 바꾸기', 'app'), _step('장표 보기', 'app')]},
        {'key': 'use_content', 'label': '내용만 참고', 'group': '라우팅', 'intent': 'use_content', 'toggle': 'intents.use_content.on', 'fields': [],
         'flow': [_route('intents.use_content.when'), answer('use_content'),
                  _step('장의 갈래', 'decision', *kinds, preview='knowledge_kind', branch='knowledge', decision=['tasks.knowledge.kind_rule', 'tasks.knowledge.floor'], llm=['tasks.knowledge.rule']),
                  _step('사실 읽기', 'llm', 'tasks.knowledge.rule', preview='knowledge_facts'), *_saved_steps()]},
        {'key': 'others', 'label': 'others', 'group': '라우팅', 'intent': 'others', 'toggle': 'intents.others.on', 'fields': [],
         'flow': [_route('intents.others.when'), _step('답 문장', 'fixed', 'intents.others.text'),
                  _step('버튼', 'fixed', 'intents.others.button', 'intents.others.button_label', 'intents.others.request_prefix'), _step('사용자님의 목소리', 'app')]},
    ]


def admin_view() -> dict:
    """Everything the admin page draws from: the logic in force, the defaults, the fields and the entries."""
    logic = current()
    return {'logic': dict(logic), 'defaults': defaults(), 'fields': fields(), 'outline': outline(), 'custom_flow': custom_flow(), 'meta': logic.meta,
            'limits': {'custom': MAX_CUSTOM, 'example_kinds': list(EXAMPLE_KINDS)}}
