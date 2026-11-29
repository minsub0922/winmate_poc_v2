"""채팅 로직 관리 — 대화형 제안서의 라우팅 종류 · 판단 기준 · 답(others 포함) · 프롬프트 · 문턱을 본다 · 바꾼다.

라우팅 종류마다 켜고 끈다(``POST /switch`` — 그 값만 바로 저장한다). 두 분기(Decision · LLM)가 있는 단계는 분기마다 값 · 「입력」(모델에게 실제로
보내는 것) · 「결과」(그 호출을 실제 모델로 돌린 답)를 본다. 「입력」 · 「결과」 · 「시험」(발화 하나를 실제 모델로)은 저장하지 않은 초안으로도 돈다
(``app/api/chat_preview.py``).

값은 ``app/api/chat_logic.py`` 가 검증하고 저장한다(기본값과 다른 값만 ``app/data/runtime/chat_logic.json`` 에). 관리자 격리 DB 가 아니라
**실제 앱**에 반영된다 — 앱은 다음 요청부터 그 값으로 동작하고(다시 띄우지 않는다), 열려 있는 대화 화면은 몇 초 안에 따라온다(화면이 지문을 되묻는다).
"""
from __future__ import annotations

import json
from typing import Any, Callable

from fastapi import APIRouter, Body, Request
from fastapi.responses import JSONResponse

from app.api import chat_logic as logic
from app.api import chat_preview as preview
from app.api.poc.jobs import BadRequest

MAX_BODY = 256 * 1024


def chat_logic_router(store: Callable[[], object], actor: Callable[[], str]) -> APIRouter:
    """store(): 관리자 Store(변경 이력), actor(): 현재 요청의 관리자 아이디."""
    router = APIRouter(prefix='/api/chat-logic')

    def refused(status: int, message: str, problems: list = ()) -> JSONResponse:
        return JSONResponse({'detail': message, 'problems': list(problems)}, status_code=status)

    async def confirmed(request: Request):
        """The request body — a JSON object carrying ``confirmed: true`` and the ``rev`` the editor loaded."""
        raw = await request.body()
        if len(raw) > MAX_BODY:
            return None, refused(413, '채팅 로직이 너무 큽니다.')
        try:
            body = json.loads(raw or b'{}')
        except ValueError:
            return None, refused(422, '요청을 읽지 못했습니다.')
        if not isinstance(body, dict) or body.get('confirmed') is not True or type(body.get('rev')) is not int:
            return None, refused(422, '저장을 확인한 요청이 아닙니다.')
        return body, None

    @router.get('')
    def current():
        return logic.admin_view()

    @router.put('')
    async def save(request: Request):
        body, problem = await confirmed(request)
        if problem:
            return problem
        try:
            saved = logic.save(body.get('logic'), actor(), body['rev'])
        except logic.LogicError as exc:
            return refused(422, str(exc), exc.problems)
        except logic.Conflict as exc:
            return refused(409, str(exc))
        store().event('chat-logic.update', 'chat-logic', {'rev': saved.meta['rev'], 'changed': saved.meta['changed']}, actor())
        return logic.admin_view()

    @router.delete('')
    async def reset(request: Request):
        body, problem = await confirmed(request)
        if problem:
            return problem
        try:
            saved = logic.reset(actor(), body['rev'])
        except logic.Conflict as exc:
            return refused(409, str(exc))
        store().event('chat-logic.reset', 'chat-logic', {'rev': saved.meta['rev']}, actor())
        return logic.admin_view()

    def with_draft(body: Any, run: Callable[[dict], dict]):
        """Run ``run(body)`` on the page's draft logic (nothing is saved). A draft that breaks a rule is reported like a refused save."""
        if not isinstance(body, dict):
            return refused(422, '요청을 읽지 못했습니다.')
        try:
            with logic.using(body.get('logic')):
                return run(body)
        except logic.LogicError as exc:
            return refused(422, str(exc), exc.problems)
        except BadRequest as exc:
            return refused(422, str(exc))

    @router.post('/preview')
    def model_input(body: Any = Body(default=None)):
        """입력 — 고른 단계의 호출마다 모델에게 보내는 것(Decision: question_type · 지시 · 보기 · state / LLM: 지시 · 프롬프트 · 형식 · 호출 값). 모델은 부르지 않는다."""
        return with_draft(body, lambda b: {'calls': preview.model_inputs(str(b.get('entry') or ''), str(b.get('preview') or ''), str(b.get('custom') or ''))})

    @router.post('/run')
    def run_call(body: Any = Body(default=None)):
        """결과 — 그 호출 하나를 실제 모델로 돌린다: 모델의 답 그대로와, 실제 코드가 그 답에서 읽어 낸 것. 대화에는 남지 않는다."""
        return with_draft(body, lambda b: preview.run(str(b.get('entry') or ''), str(b.get('preview') or ''), b.get('index'), str(b.get('custom') or '')))

    @router.post('/switch')
    async def switch(request: Request):
        """라우팅 종류 하나를 켜고 끈다 — 그 값만 바로 저장한다(초안의 다른 값은 저장하지 않는다). 앱은 다음 요청부터 따른다."""
        body, problem = await confirmed(request)
        if problem:
            return problem
        try:
            saved = logic.switch(body.get('path'), body.get('on'), actor(), body['rev'])
        except logic.LogicError as exc:
            return refused(422, str(exc), exc.problems)
        except logic.Conflict as exc:
            return refused(409, str(exc))
        store().event('chat-logic.switch', 'chat-logic', {'rev': saved.meta['rev'], 'path': str(body.get('path')), 'on': bool(body.get('on'))}, actor())
        return logic.admin_view()

    @router.post('/try')
    def try_it(body: Any = Body(default=None)):
        """시험 — 발화 하나를 실제 모델로 돌린다: 어느 종류로 가는지 · 누가 판단했는지 · 무슨 답이 나오는지. 대화에는 남지 않는다."""
        return with_draft(body, lambda b: preview.try_turn(b.get('message'), b.get('situation')))

    return router
