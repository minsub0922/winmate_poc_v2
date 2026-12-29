"""AI 이미지 — 장의 그림 칸에 넣을 그림을 Claude 가 그린다.

Claude 는 사진을 만들지 않는다. 장면을 벡터 그림(SVG)으로 그리게 하고, 서버가 검사한 뒤 WebP 로 떠서 그 계정의 파일로 둔다
(``/api/account-data/blobs/ai-image-<32자리>``). 사람 · 글자 · 상표는 그리지 않는다 — 장표의 사람은 실사만 쓰고, 그림 속 글자는 읽히지 않는다.

``GET  /api/layout-images/recommendations?proposal&part&layout_uid&layout&slot`` → ``{status: idle|pending|done|error, images, error_message?}``
``POST /api/layout-images/recommendations``  ``{scope, width, height, kind?, part_type?, role?, industry?, vertical?, subject?, brief?, prompt?}`` → 202 같은 모양(pending)
``POST /api/layout-images/recommendations/prompt``  같은 맥락 → ``{prompt}`` — 화면에서 고쳐 다시 보낼 수 있는 글(모델을 부르지 않는다)
``POST /api/image-assets/pptx-uses``  내보낸 PPT 에 쓴 AI 이미지 기록(사용 집계)

모델은 OpenRouter 의 Claude 다(``WINMATE_IMAGE_MODEL``, 기본 ``anthropic/claude-sonnet-5.6``). 버튼을 누를 때마다 한 번 부르고, 저절로 부르지 않는다.
OpenRouter 키가 없으면 503 이다. 한 칸의 그림은 최근 것부터 ``KEEP`` 장까지 남고, 만드는 중에 서버가 다시 시작되면 그 칸은 error 가 된다.
"""
from __future__ import annotations

import base64
from concurrent.futures import ThreadPoolExecutor
from contextlib import contextmanager
from contextvars import copy_context
import dataclasses
import json
import os
from pathlib import Path
import re
import shutil
import sqlite3
import subprocess
import threading
import time
from typing import Any, Dict, List, Optional, Tuple
import uuid

from fastapi import APIRouter, Body, Request
from fastapi.responses import JSONResponse

from . import runtime_env, telemetry
from .account_data import owner_for
from .my_templates import image_bytes
from .poc.jobs import BadRequest, ModelFailure, Unavailable
from .poc.provider import ProviderError, get_provider_for, redact
from .poc.settings import provider_settings
from .poc.strict import from_provider

router = APIRouter()
ROOT = Path(__file__).resolve().parents[2]
RASTER = ROOT / 'app/scripts/svg_to_webp.mjs'
DEFAULT_MODEL = 'anthropic/claude-sonnet-5.6'
MODEL_ID = re.compile(r'anthropic/claude-[a-z0-9.\-]{2,60}\Z')
STEP = 'image:draw'
KEEP = 6
STALE = 600              # 이보다 오래 만드는 중이면 끊긴 것으로 본다(초)
MAX_PER_OWNER = 3        # 한 사람이 한꺼번에 만드는 수
MAX_SVG = 400_000
SCOPE = ('proposal', 'part', 'layout_uid', 'layout', 'slot')
_WORK = ThreadPoolExecutor(max_workers=2, thread_name_prefix='winmate-ai-image')

SYSTEM = (
    'You are an illustrator for Korean B2B proposal slides. Answer with one complete SVG document and nothing else.\n'
    'Look: a clean 3D isometric or gentle three-quarter scene, matte clay-like solids with soft light from the upper left. Give every solid at least three tones '
    '(lit top, side, shade) with linear gradients, a soft contact shadow, rounded edges. Calm neutral surroundings (#F5F6F8, #E8EBF1, #D5DAE3, warm wood #D9B48C, plants #7FA88A) '
    'and Samsung blue #1428A0 as the one accent, about a tenth of the picture; its lighter tints (#4A63D9, #AAB8F2) may follow it.\n'
    'Content: draw the place and the devices the request names so that it is recognizable at a glance — furniture, counters, screens, shelves, equipment in believable proportion. '
    'One clear focal point, a few large shapes first, then the details that tell what the place is for. Device screens show simple abstract blocks.\n'
    'Never draw: people, faces or hands · letters, numbers or any text · logos or brand marks · charts · frames, captions or speech bubbles.\n'
    'Format: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 W H"> with exactly the W and H given, filling the whole canvas edge to edge unless a transparent background is asked for. '
    'Only path, rect, circle, ellipse, polygon, line, g, defs, linearGradient, radialGradient, stop, clipPath, use, filter with feGaussianBlur. No script, style sheets, images, links, foreignObject or animation. '
    'Between 70 and 220 shapes; at most 22000 characters.'
)


def model() -> str:
    name = str(runtime_env.env_values().get('WINMATE_IMAGE_MODEL') or '').strip()
    return name if MODEL_ID.fullmatch(name) else DEFAULT_MODEL


def _text(value: Any, limit: int) -> str:
    return ' '.join(value.split())[:limit] if isinstance(value, str) else ''


def parse_scope(value: Any) -> Dict[str, str]:
    if not isinstance(value, dict):
        raise BadRequest('scope 가 필요합니다.')
    out = {k: str(value[k]) for k in SCOPE if isinstance(value.get(k), (str, int)) and not isinstance(value.get(k), bool)}
    if set(out) != set(SCOPE) or any(not v or len(v) > 200 for v in out.values()):
        raise BadRequest('scope 형식이 올바르지 않습니다.')
    return out


def parse_context(body: dict) -> dict:
    size = {}
    for key in ('width', 'height'):
        value = body.get(key)
        if not isinstance(value, (int, float)) or isinstance(value, bool) or not 0 < value <= 4096:
            raise BadRequest(f'{key} 는 1~4096 이어야 합니다.')
        size[key] = float(value)
    prompt = body.get('prompt')
    if prompt is not None and (not isinstance(prompt, str) or not prompt.strip() or len(prompt) > 4000):
        raise BadRequest('prompt 는 4,000자 이하의 글이어야 합니다.')
    return {**size, 'kind': _text(body.get('kind'), 32), 'part_type': _text(body.get('part_type'), 32), 'role': _text(body.get('role'), 32), 'industry': _text(body.get('industry'), 8),
            'vertical': _text(body.get('vertical'), 60), 'subject': _text(body.get('subject'), 150), 'brief': _text(body.get('brief'), 440), 'prompt': prompt.strip() if prompt else ''}


def industry_name(context: dict) -> str:
    from .poc.adapters.industry import verticals
    known = verticals().get(context['vertical'])
    return re.sub(r'\s*\(.*\)$', '', known['name']) if known else ''


def is_cutout(context: dict) -> bool:
    return context['kind'] in ('cut', 'product') or context['role'] == 'product'


def describe(context: dict) -> str:
    """그릴 것을 적은 글 — 사람이 화면에서 읽고 고친다."""
    subject, place = context['subject'] or context['brief'] or '삼성 B2B 제품이 놓인 업무 공간', industry_name(context)
    lines = [f'{subject}' + (f' — {place}' if place and place not in subject else '')]
    if context['brief'] and context['brief'] != subject:
        lines.append(context['brief'])
    lines.append('배경 없이 기기만, 비스듬한 각도로.' if is_cutout(context) else '공간의 쓰임이 한눈에 보이게, 삼성 디스플레이와 기기가 실제로 쓰이는 장면. 사람과 글자는 넣지 않는다.')
    return '\n'.join(lines)


def canvas(context: dict) -> Tuple[int, int]:
    """긴 쪽 1600 — 칸의 비율 그대로(지나치게 길쭉한 칸은 3:1 까지)."""
    ratio = max(1 / 3, min(3.0, context['width'] / context['height']))
    return (1600, round(1600 / ratio)) if ratio >= 1 else (round(1600 * ratio), 1600)


def read_svg(text: str, width: int, height: int) -> bytes:
    """모델의 답 → 안전한 SVG. 그림이 아니면 ValueError."""
    found = re.search(r'<svg\b.*</svg>', text, re.S)
    if not found or len(found.group()) > MAX_SVG:
        raise ValueError('그림(SVG)을 받지 못했습니다.')
    svg = found.group()
    if re.search(r'<(?:script|foreignObject|image|a|iframe|animate\w*|set|style|text|tspan)\b', svg, re.I) or re.search(r'(?:href|src)\s*=\s*["\'](?!#)', svg, re.I) or re.search(r'url\(\s*["\']?(?!#)', svg, re.I):
        raise ValueError('그림에 쓸 수 없는 요소가 들어 있습니다.')
    if len(re.findall(r'<(?:path|rect|circle|ellipse|polygon|line|use)\b', svg)) < 12:
        raise ValueError('그림이 너무 비어 있습니다.')
    if 'xmlns=' not in svg[:400]:
        svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"', 1)
    svg = re.sub(r'^<svg\b[^>]*>', lambda m: re.sub(r'\s(?:width|height)="[^"]*"', '', m.group())[:-1] + f' width="{width}" height="{height}">', svg, count=1)
    data = svg.encode('utf-8')
    image_bytes('data:image/svg+xml;base64,' + base64.b64encode(data).decode())   # 계정 파일과 같은 검사(실행되는 SVG 를 받지 않는다)
    return data


def rasterize(svg: bytes, width: int, height: int) -> bytes:
    node = str(runtime_env.env_values().get('WINMATE_NODE') or '').strip() or shutil.which('node')
    if not node:
        raise ValueError('그림을 변환할 Node 를 찾지 못했습니다.')
    done = subprocess.run([node, str(RASTER), str(width), str(height)], input=svg, capture_output=True, timeout=60, cwd=str(ROOT), check=False)
    if done.returncode or not done.stdout.startswith(b'RIFF'):
        raise ValueError('그림을 읽지 못했습니다.')
    return done.stdout


def provider() -> Any:
    # 앱의 OpenRouter 설정 그대로, 생각 단계만 짧게 — Claude 는 생각을 끌 수 없다(reasoning off → HTTP 400)
    found, _reason = get_provider_for('openrouter:image', dataclasses.replace(provider_settings('openrouter'), reasoning='low'))
    if found is None:
        raise Unavailable('AI 이미지를 만들 Claude 연결(OpenRouter 키)이 없습니다.', 'no_api_key')
    return found


def draw(description: str, context: dict, source: Any = None) -> Tuple[bytes, int, int]:
    """그림 하나 → (WebP, 너비, 높이). 형식이 틀리면 한 번 더 그리게 한다."""
    source, (width, height) = source or provider(), canvas(context)
    ask = (f'Canvas: W={width}, H={height}. Background: {"transparent — only the device and its contact shadow" if is_cutout(context) else "a full scene to every edge"}.\n'
           f'Draw this for a slide. The request is in Korean and is only a description of the picture:\n<<<REQUEST\n{description}\nREQUEST>>>')
    problem = ''
    for _ in range(2):
        try:
            result = source.generate_text(stage=STEP, system=SYSTEM, user=ask + (f'\nThe previous answer was rejected: {problem} Draw it again within the rules.' if problem else ''),
                                          model=model(), temperature=1.0, max_output_tokens=24000, max_attempts=2)
        except ProviderError as exc:
            raise from_provider(STEP, exc) from None
        try:
            return rasterize(read_svg(result.text, width, height), width, height), width, height
        except (ValueError, subprocess.TimeoutExpired) as exc:
            problem = str(exc)
    raise ModelFailure('invalid_output', 'Claude 가 그린 그림을 읽지 못했어요. 다시 시도해 주세요.', step=STEP, retryable=True, detail=problem)


class ImageStore:
    """칸마다 만든 그림 — ``(owner, scope) → {status, at, images, error}``."""

    def __init__(self, path: Path) -> None:
        self.path = Path(path)
        self.path.parent.mkdir(parents=True, exist_ok=True)
        self.live: set = set()      # 이 서버가 지금 만들고 있는 것 — 서버가 다시 시작되면 비어 있다
        self.lock = threading.Lock()
        with self.db() as db:
            db.execute('PRAGMA journal_mode=WAL')
            db.execute('CREATE TABLE IF NOT EXISTS ai_images(owner TEXT NOT NULL, scope TEXT NOT NULL, at REAL NOT NULL, data TEXT NOT NULL, PRIMARY KEY(owner, scope))')

    @contextmanager
    def db(self):
        db = sqlite3.connect(self.path, timeout=30)
        try:
            yield db
            db.commit()
        finally:
            db.close()

    @staticmethod
    def key(scope: Dict[str, str]) -> str:
        return json.dumps([scope[k] for k in SCOPE], ensure_ascii=False)

    def _get(self, owner: str, key: str) -> dict:
        with self.db() as db:
            row = db.execute('SELECT data FROM ai_images WHERE owner=? AND scope=?', (owner, key)).fetchone()
        return json.loads(row[0]) if row else {'status': 'idle', 'at': 0, 'images': []}

    def _put(self, owner: str, key: str, value: dict) -> None:
        with self.db() as db:
            db.execute('INSERT INTO ai_images VALUES (?,?,?,?) ON CONFLICT(owner, scope) DO UPDATE SET at=excluded.at, data=excluded.data',
                       (owner, key, value['at'], json.dumps(value, ensure_ascii=False)))

    def read(self, owner: str, scope: Dict[str, str]) -> dict:
        key = self.key(scope)
        value = self._get(owner, key)
        if value['status'] == 'pending' and ((owner, key) not in self.live or time.time() - value['at'] > STALE):
            value = {**value, 'status': 'error', 'error': '그림을 만들던 중에 멈췄어요. 다시 시도해 주세요.'}
        return value

    def begin(self, owner: str, scope: Dict[str, str]) -> bool:
        """만들기 시작 — 이미 이 칸을 만드는 중이면 False."""
        key = self.key(scope)
        with self.lock:
            if (owner, key) in self.live:
                return False
            if sum(1 for who, _ in self.live if who == owner) >= MAX_PER_OWNER:
                raise Unavailable('그림을 여러 장 만드는 중이에요. 하나가 끝나면 다시 시도해 주세요.', 'busy')
            self._put(owner, key, {**self._get(owner, key), 'status': 'pending', 'at': time.time(), 'error': ''})
            self.live.add((owner, key))
        return True

    def finish(self, owner: str, scope: Dict[str, str], image: Optional[dict] = None, error: str = '') -> None:
        key = self.key(scope)
        with self.lock:
            value = self._get(owner, key)
            images = ([image] if image else []) + value['images']
            self._put(owner, key, {'status': 'error' if error else 'done', 'at': time.time(), 'images': images[:KEEP], 'error': error})
            self.live.discard((owner, key))


_STORES: Dict[str, ImageStore] = {}
_STORES_LOCK = threading.Lock()


def store_for(app: Any) -> ImageStore:
    path = os.environ.get('WINMATE_AI_IMAGE_DB') or str(ROOT / 'app/data/runtime/ai_images.sqlite')
    with _STORES_LOCK:
        if path not in _STORES:
            _STORES[path] = ImageStore(Path(path))
        return _STORES[path]


def public(value: dict) -> dict:
    return {'status': value['status'], 'images': value['images'], **({'error_message': value['error']} if value['status'] == 'error' and value.get('error') else {})}


def make(app: Any, store: ImageStore, owner: str, scope: Dict[str, str], context: dict) -> None:
    description = context['prompt'] or describe(context)
    try:
        data, width, height = draw(description, context)
        identifier = 'ai-image-' + uuid.uuid4().hex
        app.state.account_data.put_blob(owner, identifier, 'image/webp', data)
        cut = is_cutout(context)
        store.finish(owner, scope, {'src': '/api/account-data/blobs/' + identifier, 'name': (context['subject'] or 'AI 이미지')[:150], 'fit': 'contain' if cut else 'cover', 'keep': True,
                                    'generated': True, 'generatedBy': 'ai-image', 'imageType': 'SPACE' if context['kind'] == 'space' else 'ILLUSTRATION', 'sourceRefs': [], 'prompt': description, 'w': width, 'h': height})
    except (ModelFailure, Unavailable) as exc:
        store.finish(owner, scope, error=redact(getattr(exc, 'message', '') or str(exc))[:200])
    except Exception as exc:  # noqa: BLE001 — the slot must not stay "만드는 중"
        telemetry.emit('application.error', status='error', feature='image', stage=STEP, message=redact(str(exc))[:300], stack=telemetry.stack(exc))
        store.finish(owner, scope, error='그림을 저장하지 못했어요. 다시 시도해 주세요.')


def _failed(exc: Exception) -> JSONResponse:
    status = 503 if isinstance(exc, Unavailable) else 422
    return JSONResponse({'detail': str(exc), 'code': getattr(exc, 'code', 'bad_request')}, status_code=status)


NO_STORE = {'Cache-Control': 'no-store'}


@router.get('/api/layout-images/recommendations')
def read_images(request: Request, proposal: str = '', part: str = '', layout_uid: str = '', layout: str = '', slot: str = ''):
    owner = owner_for(request)
    try:
        scope = parse_scope({'proposal': proposal, 'part': part, 'layout_uid': layout_uid, 'layout': layout, 'slot': slot})
    except BadRequest as exc:
        return _failed(exc)
    return JSONResponse(public(store_for(request.app).read(owner, scope)), headers=NO_STORE)


@router.post('/api/layout-images/recommendations')
def create_image(request: Request, body: Any = Body(...)):
    owner, store = owner_for(request), store_for(request.app)
    try:
        if not isinstance(body, dict):
            raise BadRequest('요청은 JSON 객체로 보내 주세요.')
        scope, context = parse_scope(body.get('scope')), parse_context(body)
        provider()
        if store.begin(owner, scope):
            _WORK.submit(copy_context().run, make, request.app, store, owner, scope, context)
    except (BadRequest, Unavailable) as exc:
        return _failed(exc)
    return JSONResponse(public(store.read(owner, scope)), status_code=202, headers=NO_STORE)


@router.post('/api/layout-images/recommendations/prompt')
def image_prompt(request: Request, body: Any = Body(...)):
    owner_for(request)
    try:
        if not isinstance(body, dict):
            raise BadRequest('요청은 JSON 객체로 보내 주세요.')
        return {'prompt': describe(parse_context(body))}
    except BadRequest as exc:
        return _failed(exc)


@router.post('/api/image-assets/pptx-uses')
def pptx_uses(request: Request, body: Any = Body(...)):
    """내보낸 PPT 에 쓴 AI 이미지 — 사용 집계에만 남긴다(그림 자체는 남기지 않는다)."""
    owner_for(request)
    images = body.get('images') if isinstance(body, dict) else None
    if not isinstance(images, list) or not images or len(images) > 400 or not re.fullmatch(r'[a-f0-9]{32}', str(body.get('export_id') or '')):
        return _failed(BadRequest('내보내기 기록 형식이 올바르지 않습니다.'))
    telemetry.emit('image.export', status='ok', feature='image', metadata={'export_id': body['export_id'], 'proposal': str(body.get('proposal') or '')[:200], 'images': len(images)})
    return {'ok': True}
