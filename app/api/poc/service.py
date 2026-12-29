"""Integration façade: ``initialize()``, ``capabilities()`` and job dispatch used by ``routes.py`` — strict real-only."""
from __future__ import annotations

from collections import OrderedDict
import logging
from datetime import datetime,timezone
import threading
from typing import Any, Dict

from . import imports, knowledge
from .. import telemetry
from .adapters import layout as layout_adapter
from .adapters import review as review_adapter
from .adapters import rfp as rfp_adapter
from .adapters import requirements as requirements_adapter
from .adapters import search as search_adapter
from .adapters import storyboard as storyboard_adapter
from .adapters import compose as compose_adapter
from .adapters import industry as industry_adapter
from .adapters import llm as llm_adapter
from .adapters.common import Prepared
from .jobs import KINDS, BadRequest, Conflict, Job, JobManager, NotFound
from .steps import StepStore
from .provider import get_provider, provider_usage, ProviderError
from .settings import FUNCTIONS, Settings, get_settings
from .strict import FAILURES, STRICT_POLICY

log = logging.getLogger('winmate.poc')
JOBS = JobManager()
# Model answers of resumable browser work (장 채우기) by step key — app/api/poc/steps.py
STEPS = StepStore()
_ADAPTERS = {'rfp': rfp_adapter, 'requirements': requirements_adapter, 'layout': layout_adapter, 'storyboard': storyboard_adapter, 'review': review_adapter,
             'compose': compose_adapter, 'industry': industry_adapter}
_NEEDS_KB = ('layout', 'search', 'rerank', 'review', 'storyboard')
_IMPORT_OF = {'rfp': 'rfp', 'layout': 'layout', 'search': 'layout', 'rerank': 'layout', 'review': 'review', 'storyboard': 'storyboard'}
_STATE: Dict[str, Any] = {'initialized': False, 'warm': 'idle', 'warm_error': None, 'import_errors': {}}
_LOCK = threading.Lock()


class PocStartupError(RuntimeError):
    """Raised by :func:`initialize` when the strict runtime cannot serve AI features (no Gemini provider)."""

    def __init__(self, message: str, code: str = 'no_api_key') -> None:
        super().__init__(message)
        self.code = code


def initialize(warm: bool = True, require_provider: bool = True) -> dict:
    """Call from the app lifespan. Reads settings (runtime only), checks the provider, imports and the KB snapshot.

    The server always starts: a missing provider or a failed connection probe is recorded in
    ``capabilities()['connection']`` (``verified: False`` + code/message) and logged, and AI endpoints answer
    503/502 as before while every non-AI screen keeps working. ``require_provider=True`` (default) runs the
    startup connection probe; tests pass ``False`` to skip it. Legacy dummy settings are logged as ignored.
    ``warm=True`` builds layout cards + the TF-IDF index in the background.
    """
    settings = get_settings()
    for warning in settings.warnings:
        log.warning('PoC settings: %s', warning)
    provider, reason = get_provider(settings)
    _STATE['connection']=None
    now=lambda: datetime.now(timezone.utc).isoformat()
    if provider is None:
        # AI 설정이 없어도 서버는 시작한다 — AI 요청만 503(no_api_key 등)으로 답한다
        message=FAILURES.get(reason, FAILURES['no_api_key'])[2]
        _STATE['connection']={'verified':False,'code':reason or 'no_api_key','message':message,'checked_at':now()}
        log.warning('AI 제공자를 쓸 수 없어 AI 기능 없이 시작합니다: %s', message)
    elif require_provider:
        try:
            probe=provider.generate_json(stage='startup:connection',user='Return JSON with connected true.',schema={'type':'OBJECT','properties':{'connected':{'type':'BOOLEAN'}},'required':['connected']},max_output_tokens=1024,max_attempts=2,cache_allowed=False)
            if not isinstance(probe.data,dict) or probe.data.get('connected') is not True:
                raise PocStartupError('AI 연결 확인 응답 형식이 올바르지 않습니다.','invalid_output')
            _STATE['connection']={'verified':True,'model':probe.model,'ms':probe.ms,'checked_at':now()}
        except (ProviderError, PocStartupError) as exc:
            code=getattr(exc,'code','invalid_output')
            message=str(exc) if isinstance(exc,PocStartupError) else 'AI 실제 연결 확인 실패: '+code+' — 서버 키·모델·네트워크를 확인하세요.'
            _STATE['connection']={'verified':False,'code':code,'message':message,'checked_at':now()}
            log.warning('AI 연결 확인에 실패했지만 서버는 시작합니다: %s', message)
    imports.ensure_paths()
    errors: Dict[str, str] = {}
    for name, loader in (('rfp', imports.rfp), ('layout', imports.layout), ('storyboard', imports.story), ('review', imports.score)):
        try:
            loader()
        except imports.PocImportError as exc:
            errors[name] = str(exc)[:400]
    _STATE['import_errors'] = errors
    _STATE['initialized'] = True
    for name, err in errors.items():
        log.error('PoC import failed (%s): %s', name, err)
    kb_ok = knowledge.status().get('available')
    if warm and kb_ok and 'layout' not in errors:
        with _LOCK:
            if _STATE['warm'] == 'idle':
                _STATE['warm'] = 'running'
                threading.Thread(target=_warm, args=(settings,), name='winmate-kb-warm', daemon=True).start()
    return capabilities()


def _warm(settings: Settings) -> None:
    try:
        knowledge.layout_assets(settings.kb_cache)
        knowledge.story_kb()
        knowledge.score_assets()
        _STATE['warm'] = 'ready'
    except Exception as exc:  # noqa: BLE001
        _STATE['warm'], _STATE['warm_error'] = 'error', f'{type(exc).__name__}: {exc}'[:400]
        log.warning('PoC KB warm-up failed: %s', _STATE['warm_error'])


def capabilities() -> dict:
    """Secret-free description of what each function can do right now (Gemini available / unavailable)."""
    settings = get_settings()
    provider, reason = get_provider(settings)
    kb = knowledge.status()
    provider_name = getattr(provider, 'name', getattr(settings, 'provider', 'openrouter'))
    errs = _STATE.get('import_errors') or {}
    functions = {}
    for name in FUNCTIONS:
        needs_kb = name in _NEEDS_KB
        import_error = errs.get(_IMPORT_OF.get(name, ''), None)
        kb_ready = (not needs_kb or bool(kb.get('available'))) and not import_error
        ready = kb_ready and provider is not None
        if provider is None:
            why = reason or 'no_api_key'
        elif import_error:
            why = 'import_error'
        elif not kb_ready:
            why = kb.get('code') or 'kb_missing'
        else:
            why = None
        functions[name] = {'mode': 'real', 'effective': 'llm' if ready else 'unavailable', 'ready': bool(ready), 'needs_kb': needs_kb,
                           'needs_provider': True, 'engine': ('bm25+tfidf+' if name == 'search' else '') + provider_name, 'unavailable_reason': why,
                           'provider_reason': None if provider is not None else (reason or 'no_api_key'), 'import_error': import_error,
                           'offline_override': False, 'rule_fallback': False}
    return {
        'initialized': _STATE['initialized'], 'connection':_STATE.get('connection'), 'policy': dict(STRICT_POLICY), 'settings': settings.public(),
        'provider': {'name': provider_name, 'available': provider is not None, 'reason': None if provider is not None else (reason or 'no_api_key'),
                     'model': getattr(provider, 'model', None) if provider is not None else settings.model,
                     'quick_model': getattr(provider, 'quick_model', None) if provider is not None else settings.quick_model,
                     'usage': provider_usage()},
        'functions': functions, 'knowledge': kb, 'warm': _STATE['warm'], 'warm_error': _STATE['warm_error'],
        'jobs': {'kinds': list(KINDS), 'recent': JOBS.recent(10), 'persistence': 'disk' if JOBS.archive is not None else 'memory'},
        'search_cache': search_adapter.CACHE.stats(),
        'notes': list(kb.get('notes') or knowledge.NOTES) + [
            '엄격한 실제 실행: 모든 AI 기능은 서버 AI로만 실행하며 규칙 대체 · 더미 · offline 요청이 없습니다.',
            '모든 결과의 llm.effective 는 실제로 성공한 AI 호출이 있을 때만 llm 입니다. 모델 단계가 실패하면 작업은 error 로 끝납니다.',
            '계약 · 제한 사항: app/api/poc/STRICT.md · NOTES.md',
        ],
    }


def submit(body: Any) -> tuple[int, dict]:
    if not isinstance(body, dict):
        raise BadRequest('요청 본문은 JSON 객체여야 합니다.')
    kind = body.get('kind')
    if kind not in _ADAPTERS:
        raise BadRequest(f'kind 는 {", ".join(KINDS)} 중 하나여야 합니다.')
    settings = get_settings()
    prepared: Prepared = _ADAPTERS[kind].prepare(body, settings)  # raises 422 / 503 before any job exists
    job = JOBS.submit(kind, prepared.title, prepared.params, prepared.fn)
    return 202, job.snapshot(0)


# 화면이 만든 요청 열쇠(job_key) → 작업 id. 응답을 받지 못한 제출을 다시 보내도 같은 작업을 돌려준다(모델을 두 번 부르지 않는다)
_LLM_KEYS: 'OrderedDict[tuple, str]' = OrderedDict()
_LLM_LOCK = threading.Lock()


def submit_llm(body: Any) -> tuple[int, dict]:
    """``POST /api/llm`` 과 같은 요청을 서버 작업으로 — 화면을 떠나거나 새로 고쳐도 끝까지 만들고, id 로 결과를 받는다.

    ``{…/api/llm 요청, job_title?, job_key?}`` → 202 작업 스냅샷(``kind: 'llm'``, 결과 = ``/api/llm`` 의 응답)."""
    if not isinstance(body, dict):
        raise BadRequest('요청 본문은 JSON 객체여야 합니다.')
    title, key = body.get('job_title') or 'AI 작업', body.get('job_key')
    if not isinstance(title, str) or (key is not None and (not isinstance(key, str) or not 0 < len(key) <= 300)):
        raise BadRequest('job_title · job_key 는 문자열이어야 합니다.')
    slot = (str(telemetry.current().get('username') or ''), key)
    with _LLM_LOCK:
        if key and slot in _LLM_KEYS:
            try:
                return 202, JOBS.get(_LLM_KEYS[slot]).snapshot(0)
            except NotFound:
                _LLM_KEYS.pop(slot)
        request, provider = llm_adapter.parse({k: v for k, v in body.items() if k not in ('job_title', 'job_key', 'stream')}, get_settings())

        def run(job: Job) -> dict:
            result = llm_adapter.complete(request, provider)
            job.check_cancel()
            return {**result, 'llm': {'effective': 'llm', 'calls_ok': 1, 'model': result.get('model')}}
        job = JOBS.submit('llm', title.strip()[:80] or 'AI 작업', {'feature': request.feature}, run)
        if key:
            _LLM_KEYS[slot] = job.id
            while len(_LLM_KEYS) > 500:
                _LLM_KEYS.popitem(last=False)
    return 202, job.snapshot(0)


def answer(job_id: str, body: Any) -> dict:
    if not isinstance(body, dict):
        raise BadRequest('요청 본문은 JSON 객체여야 합니다.')
    job = JOBS.get(job_id)
    if job.kind != 'layout':
        raise Conflict('이 작업은 답을 받지 않습니다.')
    JOBS.resume(job_id, layout_adapter.resume_fn, before=lambda j: layout_adapter.validate_answers(j, body))
    return job.snapshot(job.last_seq)


def cancel(job_id: str) -> dict:
    return JOBS.cancel(job_id).snapshot(0, include_result=False)


def get_job(job_id: str, since: int = 0) -> Job:
    return JOBS.get(job_id)


def retry(job_id: str) -> dict:
    from .strict import require_provider
    job=JOBS.get(job_id)
    require_provider(get_settings(),job.kind)
    return JOBS.retry(job_id).snapshot(0)
