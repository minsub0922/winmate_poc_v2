"""Real app + admin with isolated accounts and state for the 채팅 로직 관리 checks — no model keys, no production writes.

Without keys no decision model answers and the LLM stand-in refuses every ask (the chat's fixed sentences still work), so the checks run
offline and the same way every time.

The chat logic the admin saves goes to a temp ``WINMATE_CHAT_LOGIC`` (never app/data/runtime/chat_logic.json).
    WINMATE_API_PORT=8814 WINMATE_ADMIN_WEB_DIST=<admin build> app/.venv/bin/python -B admin/tests/fixtures/chat_logic_server.py
    WINMATE_CHAT_LOGIC_REAL_MODELS=1 …   # keep the configured models (real calls) — to see 「시험」 answer for real
"""
from dataclasses import replace
import os
from pathlib import Path
import sys
import tempfile

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))
with tempfile.TemporaryDirectory(prefix='winmate-chat-logic-') as directory:
    tmp = Path(directory)
    for name, relative in {
        'WINMATE_ADMIN_DATA': 'admin', 'WINMATE_AUTH_DIR': 'auth', 'WINMATE_CHAT_LOGIC': 'chat_logic.json', 'WINMATE_CHAT_SESSION_DB': 'chat_sessions.sqlite',
        'WINMATE_LAYOUT_LIBRARY': 'library.json', 'WINMATE_LAYOUT_PRESETS': 'presets.json', 'WINMATE_LAYOUT_FLOWS': 'flows.json',
        'WINMATE_ACCOUNT_DATA_DB': 'accounts.sqlite', 'WINMATE_RESOURCE_SWITCHES': 'switches.json',
        'WINMATE_TEMPLATE_DB': 'templates.sqlite', 'WINMATE_SPATIAL_DB': 'spatial.sqlite', 'WINMATE_STORYBOARD_DIR': 'storyboards',
    }.items():
        os.environ[name] = str(tmp / relative)
    os.environ.update(WINMATE_CACHE_BACKEND='memory', WINMATE_SPATIAL_RENDERER='off', WINMATE_SPATIAL_PREWARM='off')
    from app.api import main
    from app.api.poc import settings, service
    from admin import server
    import uvicorn

    os.environ['WINMATE_PROVIDER_CHECK_INTERVAL'] = 'off'   # no scheduled provider probes from a test server
    if os.environ.get('WINMATE_CHAT_LOGIC_REAL_MODELS') != '1':   # default: no keys — nothing here calls a model. 1: the root .env's models (「결과」 · 「시험」 for real)
        from app.api import proposal_chat
        from app.api.poc.provider import ProviderError

        class NoModel:
            """Stands where the LLM provider would be: the chat's fixed answers work, whatever a model must write fails like a missing key."""

            def model_for(self, tier):
                return ''

            def generate_json(self, **kwargs):
                raise ProviderError('no_api_key', '모델 키가 없는 검사 서버입니다.')

            stream_text = generate_json

        keyless = settings.load_settings({}, [])
        settings._SETTINGS = keyless
        # the admin's provider layer rebuilds the settings from .env when it starts (admin/providers.py apply) — keep them keyless
        settings.reload_settings = lambda *args, **kwargs: keyless
        proposal_chat.require_provider = lambda settings, feature: NoModel()
    main.initialize_poc = lambda: service.initialize(require_provider=False, warm=False)
    metrics = main.DailyCatalogMetrics
    main.DailyCatalogMetrics = lambda _, collect: metrics(tmp / 'metrics.sqlite', collect)
    auth = main.app.state.auth
    auth.reconfigure(replace(auth.config, enabled=True, auth_dir=tmp / 'auth', iterations=2000))
    auth.set_credentials('admin', 'chat-logic-isolated-password')
    uvicorn.run(server.app, host='127.0.0.1', port=int(os.environ.get('WINMATE_API_PORT', '8814')), log_level='warning')
