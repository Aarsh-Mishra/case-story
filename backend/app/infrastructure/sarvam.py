"""Calls Sarvam for Indian-language speech and understanding."""
import base64
import json
import os
from functools import lru_cache

import httpx
import structlog

logger = structlog.get_logger(__name__)
api_key = os.getenv('SARVAM_API_KEY', '').strip()
client = httpx.Client(base_url='https://api.sarvam.ai', headers={'api-subscription-key': api_key})

# Sarvam can speak these languages.
languages = {
    'hi-IN': 'Hindi', 'en-IN': 'English', 'bn-IN': 'Bengali', 'gu-IN': 'Gujarati', 'kn-IN': 'Kannada',
    'ml-IN': 'Malayalam', 'mr-IN': 'Marathi', 'od-IN': 'Odia', 'pa-IN': 'Punjabi', 'ta-IN': 'Tamil', 'te-IN': 'Telugu',
}


class SarvamError(Exception):
    """Means the caller should use its fallback."""


def is_available() -> bool:
    return bool(api_key)


def transcribe(audio: bytes, content_type: str) -> dict:
    """Return the spoken words, keeping English words in English, and the detected language."""
    result = request(
        '/speech-to-text', timeout=12,
        data={'model': 'saaras:v4', 'mode': 'codemix'},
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
    """Return an answer that follows the JSON schema."""
    result = request('/v2/chat/completions', timeout=5, json={
        'model': 'sarvam-105b-conversations',
        'messages': [{'role': 'system', 'content': instructions}, {'role': 'user', 'content': content}],
        'temperature': 0.1,
        'max_tokens': 700,
        'response_format': {'type': 'json_schema', 'json_schema': {'name': 'answer', 'strict': True, 'schema': schema}},
    })
    try:
        return json.loads(result['choices'][0]['message']['content'])
    except (KeyError, IndexError, TypeError, ValueError) as error:
        raise SarvamError from error


def request(path: str, **options) -> dict:
    if not is_available():
        raise SarvamError
    try:
        response = client.post(path, **options)
        response.raise_for_status()
        return response.json()
    except (httpx.HTTPError, ValueError) as error:
        # Log only the failure type because requests contain private speech and reports.
        status = error.response.status_code if isinstance(error, httpx.HTTPStatusError) else None
        logger.warning('sarvam_request_failed', path=path, error_type=type(error).__name__, status_code=status)
        raise SarvamError from error
