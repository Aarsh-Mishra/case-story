"""Tests how the voice service behaves when it is busy or unavailable."""
import json
import unittest
from unittest.mock import patch

import httpx

from app.infrastructure import sarvam
from app.logic import understanding
from app.logic.mitra_tools import check_priority


def respond(status: int, body: dict | None = None) -> httpx.Response:
    return httpx.Response(status, json=body or {}, request=httpx.Request('POST', 'https://api.sarvam.ai'))


class SarvamTests(unittest.TestCase):
    def setUp(self):
        for item in (patch.object(sarvam, 'api_key', 'test-key'), patch.dict(sarvam.paused_until, clear=True)):
            item.start()
            self.addCleanup(item.stop)
        post = patch.object(sarvam.client, 'post')
        self.post = post.start()
        self.addCleanup(post.stop)

    def test_uses_the_second_model_when_the_first_is_busy(self):
        answer = respond(200, {'choices': [{'message': {'content': json.dumps({'ok': True})}}]})
        self.post.side_effect = [respond(429), answer]

        self.assertEqual(sarvam.complete_json('', '', {}), {'ok': True})
        self.assertEqual(self.post.call_args.kwargs['json']['model'], sarvam.chat_models[1])

    def test_runs_the_checks_the_ai_asks_for(self):
        call = {'id': '1', 'function': {'name': 'check_priority', 'arguments': '{"description": "lift mein koi phasa hai"}'}}
        unknown = {'id': '2', 'function': {'name': 'close_issue', 'arguments': '{}'}}
        self.post.side_effect = [
            respond(200, {'choices': [{'message': {'content': None, 'tool_calls': [call, unknown]}}]}),
            respond(200, {'choices': [{'message': {'content': json.dumps({'ok': True})}}]}),
        ]
        tools = [sarvam.Tool('check_priority', '', {'description': ''}, check_priority)]

        self.assertEqual(sarvam.complete_json('', '', {}, tools), {'ok': True})
        results = [item for item in self.post.call_args.kwargs['json']['messages'] if item['role'] == 'tool']
        self.assertEqual([item['tool_call_id'] for item in results], ['1'])
        self.assertEqual(json.loads(results[0]['content'])['priority'], 'emergency')

    def test_answers_without_the_checks_when_they_fail(self):
        answer = respond(200, {'choices': [{'message': {'content': json.dumps({'ok': True})}}]})
        bad_call = {'id': '1', 'function': {'name': 'check_priority', 'arguments': 'not json'}}
        tools = [sarvam.Tool('check_priority', '', {'description': ''}, check_priority)]
        for failure in (httpx.ReadTimeout('slow'), respond(200, {'choices': [{'message': {'tool_calls': [bad_call]}}]})):
            sarvam.paused_until.clear()
            self.post.side_effect = [failure, answer]
            self.assertEqual(sarvam.complete_json('', '', {}, tools), {'ok': True})

    def test_does_not_wait_again_for_a_service_that_just_failed(self):
        self.post.side_effect = httpx.ReadTimeout('slow')
        for _ in range(3):
            with self.assertRaises(sarvam.SarvamError):
                sarvam.transcribe(b'audio', 'audio/webm')
        self.assertEqual(self.post.call_count, 1)

    def test_translates_mitras_words_without_touching_the_values(self):
        with patch.object(understanding, 'translate', side_effect=lambda text, _: f'[{text}]'):
            reply = understanding.translate_reply(
                '{place}{note}Is it fixed? {message} Send {count} now.', 'Tamil',
                place='', note='சரி.', message='ஆமா.', count=2,
            )
        self.assertEqual(reply, 'சரி. [Is it fixed?] ஆமா. [Send 2 now.]')

    def test_rejects_a_translation_that_adds_a_promise(self):
        understanding.request_translation.cache_clear()
        self.addCleanup(understanding.request_translation.cache_clear)
        promise = {'translation': 'Pressure कम है। Team जल्दी आएगी।'}
        with patch.object(sarvam, 'complete_json', return_value=promise):
            self.assertEqual(understanding.translate('Pressure is low', 'Hindi'), 'Pressure is low')
        with patch.object(sarvam, 'complete_json', side_effect=[promise, {'translation': 'Pressure कम है।'}]):
            self.assertEqual(understanding.translate('Pressure is low', 'Hindi'), 'Pressure कम है।')

    def test_english_never_becomes_hinglish(self):
        understanding.request_translation.cache_clear()
        hinglish = {'translation': 'Parking light lagatar flicker kar rahi hai.'}
        with patch.object(sarvam, 'complete_json', return_value=hinglish) as ask_ai:
            self.assertEqual(understanding.translate('Water leak in D Block', 'English'), 'Water leak in D Block')
            ask_ai.assert_not_called()
            title = 'Parking light keeps flickering'
            self.assertEqual(understanding.translate(title, 'English'), title)

    def test_one_bad_recording_does_not_pause_the_service(self):
        self.post.side_effect = [respond(400), respond(200, {'transcript': ' paani ', 'language_code': 'hi-IN'})]
        with self.assertRaises(sarvam.SarvamError):
            sarvam.transcribe(b'noise', 'audio/webm')
        self.assertEqual(sarvam.transcribe(b'audio', 'audio/webm')['text'], 'paani')


if __name__ == '__main__':
    unittest.main()
