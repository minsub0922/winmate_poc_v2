"""새 화면에 맞춰 더한 서버 요소 — 업종 추론 · 요구사항 상세 정리 · 뒤에서 도는 LLM 요청 · 의견을 실은 자동 구성 · AI 이미지 · 화면 주소."""
import json
import os
import tempfile
import time
from types import SimpleNamespace
from unittest.mock import patch
import unittest

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.api import ai_images
from app.api.account_data import AccountDataStore
from app.api.poc import imports, service
from app.api.poc.adapters import compose, industry, rfp
from app.api.poc.jobs import BadRequest, Job, ModelFailure

SVG = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000">' + ''.join(f'<rect x="{i * 90}" y="{i * 50}" width="200" height="120" fill="#1428A0"/>' for i in range(14)) + '</svg>')


class Provider:
    name = model = 'fake'
    available = True

    def __init__(self, *answers):
        self.answers, self.calls = list(answers), []

    def model_for(self, tier):
        return 'fake'

    def _next(self, kwargs):
        self.calls.append(kwargs)
        value = self.answers.pop(0)
        if isinstance(value, Exception):
            raise value
        return value

    def generate_json(self, **kwargs):
        return SimpleNamespace(data=self._next(kwargs), model='fake', prompt_tokens=1, output_tokens=1, cached=False, ms=1, attempts=1)

    def generate_text(self, **kwargs):
        return SimpleNamespace(text=self._next(kwargs), model='fake', prompt_tokens=1, output_tokens=1, cached=False, ms=1, attempts=1)


def job():
    return Job('test', 'test', {}, 100)


class Industry(unittest.TestCase):
    def run_with(self, *answers):
        provider = Provider(*answers)
        return industry.run(job(), 'k1', '전국 300개 매장 버거 브랜드', '', SimpleNamespace(provider=provider)), provider

    def test_three_known_verticals_with_their_group(self):
        ids = list(industry.verticals())[:3]
        out, _ = self.run_with({'candidates': [{'id': i, 'probability': 90 - n, 'reason': '매장'} for n, i in enumerate(ids)]})
        self.assertEqual((out['source_key'], [c['id'] for c in out['candidates']], out['llm']['effective']), ('k1', ids, 'llm'))
        self.assertTrue(all(c['name'] and c['group'] for c in out['candidates']))

    def test_an_unknown_or_repeated_id_is_asked_again_then_fails(self):
        first = list(industry.verticals())[0]
        bad = {'candidates': [{'id': first}, {'id': first}, {'id': 'nowhere'}]}
        with self.assertRaises(ModelFailure):
            self.run_with(bad, bad)


class DetailedForm(unittest.TestCase):
    def test_items_are_kept_only_when_the_source_says_them(self):
        rp = imports.rfp()
        source = '본사 1층 로비에 55인치 사이니지 4대를 설치한다. 기존 주차관제 시스템은 그대로 사용한다. 원격 관리 소프트웨어는 선택 사항이다.'
        provider = Provider({'space': '본사 1층 로비', 'products': [
            {'name': '55인치 사이니지', 'detail': '4대', 'status': 'included', 'quote': '55인치 사이니지 4대를 설치'},
            {'name': '로봇청소기', 'detail': '', 'status': 'included', 'quote': '로봇청소기 도입'}],
            'solutions': [{'name': '원격 관리 소프트웨어', 'detail': '100개 라이선스', 'status': 'conditional', 'quote': '원격 관리 소프트웨어는 선택 사항'}]})
        out = rfp.detail_form(rp, {'free': '요약'}, [{'text': source, 'quote': ''}], source, provider, rfp.ModeTracker('real', provider), job())
        self.assertEqual((out['space'], out['details']), ('본사 1층 로비', '요약'))
        self.assertEqual(out['dss']['products'], [{'name': '55인치 사이니지', 'detail': '4대', 'status': 'included'}])
        self.assertEqual(out['dss']['solutions'], [{'name': '원격 관리 소프트웨어', 'detail': '', 'status': 'conditional'}])

    def test_the_reading_follows_the_length(self):
        plan = SimpleNamespace(requested='real', provider=Provider())
        with patch.object(rfp, 'resolve_mode', return_value=plan):
            cond = lambda n, **k: rfp.prepare({'text': '가' * n, 'condition': 'auto', **k}, None).params['condition']  # noqa: E731
            self.assertEqual((cond(200), cond(9000)), ('single', 'chunk_carry_gap'))
            self.assertEqual(rfp.prepare({'text': '가' * 20000, 'condition': 'auto'}, None).params['max_chars'], 3000)
            with self.assertRaises(BadRequest):
                cond(200, extraction='all')


class BackgroundLlm(unittest.TestCase):
    def test_the_same_key_is_one_job(self):
        provider = Provider({'verdict': '좋음'})
        body = {'kind': 'json', 'prompt': 'x', 'feature': 'simulation', 'job_title': '미팅 종합 평가', 'job_key': f'k-{time.time()}', 'stream': False}
        with patch.object(service.llm_adapter, 'require_provider', return_value=provider):
            (status, first), (_, again) = service.submit_llm(body), service.submit_llm(body)
        self.assertEqual((status, first['id'], first['kind'], first['title']), (202, again['id'], 'llm', '미팅 종합 평가'))
        for _ in range(100):
            snap = service.get_job(first['id']).snapshot(0)
            if snap['status'] == 'done':
                break
            time.sleep(.02)
        self.assertEqual((snap['status'], snap['result']['data'], len(provider.calls)), ('done', {'verdict': '좋음'}, 1))
        self.assertNotIn('job_key', json.dumps(snap['params']))


class Feedback(unittest.TestCase):
    def test_directions_reach_the_part_and_the_right_sheet(self):
        parts = [{'id': 'p1', 'goal': '원래 목표', 'exemplar': [{'f': 'L_A', 'role': '첫째'}, {'f': 'L_A', 'role': '둘째'}]}, {'id': 'p2', 'goal': '그대로', 'exemplar': []}]
        said = {'feedback': '3쪽을 간결하게', 'directions': {'p1': {'part': '', 'layouts': [{'f': 'L_A', 'occurrence': 1, 'direction': '두 줄로 줄인다'}]}}}
        out = compose._improved(parts, said)
        self.assertEqual(out[0]['goal'], '이번에 고칠 것: 두 줄로 줄인다 · 원래 목표')
        self.assertEqual([x['role'] for x in out[0]['exemplar']], ['첫째', '두 줄로 줄인다 — 둘째'])
        self.assertEqual((out[1]['goal'], parts[0]['goal'], compose._improved(parts, None) is parts), ('그대로', '원래 목표', True))
        with self.assertRaises(BadRequest):
            compose._improved(parts, {'directions': []})


class AiImages(unittest.TestCase):
    SCOPE = {'proposal': 'p', 'part': 's', 'layout_uid': 'l', 'layout': 'L_A', 'slot': 0}

    def setUp(self):
        folder = tempfile.mkdtemp()
        self.app = FastAPI()
        self.app.include_router(ai_images.router)
        self.app.state.auth = SimpleNamespace(config=SimpleNamespace(enabled=False))
        self.app.state.account_data = AccountDataStore(os.path.join(folder, 'a.sqlite'))
        self.env = patch.dict(os.environ, {'WINMATE_AI_IMAGE_DB': os.path.join(folder, 'i.sqlite')})
        self.env.start()
        self.addCleanup(self.env.stop)
        self.web = TestClient(self.app)

    def make(self, *answers, **over):
        with patch.object(ai_images, 'provider', return_value=Provider(*answers)), patch.object(ai_images, 'rasterize', return_value=b'RIFF0000WEBPxx'):
            sent = self.web.post('/api/layout-images/recommendations', json={'scope': self.SCOPE, 'width': 640, 'height': 400, 'kind': 'space', 'subject': '호텔 로비', **over})
            for _ in range(100):
                got = self.web.get('/api/layout-images/recommendations', params=self.SCOPE).json()
                if got['status'] != 'pending':
                    break
                time.sleep(.02)
        return sent, got

    def test_drawn_stored_and_listed(self):
        self.assertEqual(self.web.get('/api/layout-images/recommendations', params=self.SCOPE).json(), {'status': 'idle', 'images': []})
        sent, got = self.make('그림: ' + SVG, prompt='파란 키오스크')
        self.assertEqual((sent.status_code, sent.json()['status'], got['status']), (202, 'pending', 'done'))
        image = got['images'][0]
        self.assertRegex(image['src'], r'^/api/account-data/blobs/ai-image-[a-f0-9]{32}$')
        self.assertEqual((image['fit'], image['generated'], image['prompt'], image['w'], image['h']), ('cover', True, '파란 키오스크', 1600, 1000))
        self.assertEqual(self.app.state.account_data.blob('local-dev', image['src'].rsplit('/', 1)[1])[0], 'image/webp')
        self.assertEqual(len(self.make(SVG)[1]['images']), 2)

    def test_a_bad_drawing_fails_without_losing_the_earlier_one(self):
        self.make(SVG)
        _, got = self.make('못 그려요', '<svg></svg>')
        self.assertEqual((got['status'], len(got['images'])), ('error', 1))
        self.assertIn('다시 시도', got['error_message'])

    def test_a_restart_does_not_leave_it_drawing_forever(self):
        store = ai_images.store_for(self.app)
        scope = ai_images.parse_scope(self.SCOPE)
        store.begin('local-dev', scope)
        self.assertFalse(store.begin('local-dev', scope))
        store.live.clear()
        self.assertEqual(self.web.get('/api/layout-images/recommendations', params=self.SCOPE).json()['status'], 'error')

    def test_unsafe_pictures_are_refused(self):
        for bad in (SVG.replace('</svg>', '<script>1</script></svg>'), SVG.replace('</svg>', '<text>글자</text></svg>'), SVG.replace('#1428A0', 'url(https://x)')):
            with self.assertRaises(ValueError):
                ai_images.read_svg(bad, 1600, 1000)

    def test_prompt_and_size(self):
        text = self.web.post('/api/layout-images/recommendations/prompt', json={'scope': self.SCOPE, 'width': 1, 'height': 1, 'subject': '회의실', 'brief': '화상 회의'}).json()['prompt']
        self.assertTrue(text.startswith('회의실') and '화상 회의' in text)
        self.assertEqual(self.web.post('/api/layout-images/recommendations', json={'scope': self.SCOPE, 'width': 0, 'height': 1}).status_code, 422)
        self.assertEqual(ai_images.canvas({'width': 4000, 'height': 100}), (1600, 533))


if __name__ == '__main__':
    unittest.main()


def test_an_svg_drawing_is_not_taken_for_a_runaway_answer():
    from app.api.llm.provider import degenerate
    shape = '<rect x="{0}" y="40" width="90" height="60" rx="8" fill="#d5dae3" stroke="#aab8f2" stroke-width="2"/>'
    svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1506">' + ''.join(shape.format(i * 100) for i in range(14)) + '</svg>'
    assert not degenerate(svg) and not degenerate('```svg\n' + svg + '\n```')
    assert degenerate('본사에서 매장 화면을 한 번에 바꾸는 운영 방식을 제안합니다. ' * 30)   # 말의 폭주는 그대로 잡는다
