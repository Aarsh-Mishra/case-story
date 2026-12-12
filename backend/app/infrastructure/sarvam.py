"""Calls Sarvam for Indian-language speech and understanding."""
import base64
import json
import os
import time
from functools import lru_cache

import httpx
import structlog

logger = structlog.get_logger(__name__)
api_key = os.getenv('SARVAM_API_KEY', '').strip()
client = httpx.Client(base_url='https://api.sarvam.ai', headers={'api-subscription-key': api_key})
# The account limit applies to each model separately, so the second one also covers busy moments.
chat_models = ['sarvam-105b-conversations', 'gemma4']
pause_seconds = 20
busy_seconds = 2
paused_until: dict[str, float] = {}

# Sarvam can speak these languages.
languages = {
    'hi-IN': 'Hindi', 'en-IN': 'English', 'bn-IN': 'Bengali', 'gu-IN': 'Gujarati', 'kn-IN': 'Kannada',
    'ml-IN': 'Malayalam', 'mr-IN': 'Marathi', 'od-IN': 'Odia', 'pa-IN': 'Punjabi', 'ta-IN': 'Tamil', 'te-IN': 'Telugu',
}


class SarvamError(Exception):
    """Means the caller should use its fallback."""


def is_available() -> bool:
    return bool(api_key)


def transcribe(audio: bytes, content_type: str, language_code: str | None = None) -> dict:
    """Return the spoken words, keeping English words in English, and the language, detected when not given."""
    language = {'language_code': language_code} if language_code else {}
    result = request(
        '/speech-to-text', timeout=12,
        data={'model': 'saaras:v4', 'mode': 'codemix', **language},
        files={'file': ('speech', audio, content_type)},
    )
    return {'text': (result.get('transcript') or '').strip(), 'language_code': result.get('language_code')}


@lru_cache(maxsize=128)
def speak(text: str, language_code: str) -> bytes:
    """Return MP3 speech. Repeated prompts, such as the greeting, play without another request."""
    speaker = 'simran_en_customer' if language_code == 'en-IN' else 'kavya_hi_conversational'
    result = request('/text-to-speech', timeout=10, json={
        'text': text, 'language_code': language_code, 'model': 'bulbul:v4-flash',
        'speaker': speaker, 'output_audio_codec': 'mp3',
    })
    try:
        return base64.b64decode(result['audios'][0])
    except (KeyError, IndexError, ValueError) as error:
        raise SarvamError from error


def complete_json(instructions: str, content: str, schema: dict) -> dict:
    """Return an answer that follows the JSON schema, using the second model when the first is busy."""
    for model in chat_models:
        try:
            result = request('/v2/chat/completions', name=model, timeout=5, json={
                'model': model,
                'messages': [{'role': 'system', 'content': instructions}, {'role': 'user', 'content': content}],
                'temperature': 0.1,
                'max_tokens': 700,
                'response_format': {
                    'type': 'json_schema', 'json_schema': {'name': 'answer', 'strict': True, 'schema': schema},
                },
            })
            return json.loads(result['choices'][0]['message']['content'])
        except (SarvamError, KeyError, IndexError, TypeError, ValueError):
            continue
    raise SarvamError


def request(path: str, name: str = '', **options) -> dict:
    # After a failure, use the fallback for a short time so people do not wait for each call to fail.
    service = name or path
    if not is_available() or time.monotonic() < paused_until.get(service, 0):
        raise SarvamError
    try:
        response = client.post(path, **options)
        response.raise_for_status()
        return response.json()
    except (httpx.HTTPError, ValueError) as error:
        # Log only the failure type because requests contain private speech and reports.
        status = error.response.status_code if isinstance(error, httpx.HTTPStatusError) else None
        logger.warning('sarvam_request_failed', service=service, error_type=type(error).__name__, status_code=status)
        # A 400 or 422 means this one request was wrong, not that the service is down.
        if status not in (400, 422):
            paused_until[service] = time.monotonic() + (busy_seconds if status == 429 else pause_seconds)
        raise SarvamError from error
