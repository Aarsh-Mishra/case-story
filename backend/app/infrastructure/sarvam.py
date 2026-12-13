"""Calls Sarvam for Indian-language speech and understanding."""
import base64
import json
import os
import time
from collections.abc import Callable
from dataclasses import dataclass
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


@dataclass
class Tool:
    """Describes one read-only check that the AI may ask our code to run."""
    name: str
    description: str
    # Each argument is text, with a description for the AI.
    arguments: dict[str, str]
    run: Callable[..., dict]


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


def complete_json(instructions: str, content: str, schema: dict, tools: list[Tool] | None = None) -> dict:
    """Return an answer that follows the JSON schema, using the second model when the first is busy."""
    question = [{'role': 'system', 'content': instructions}, {'role': 'user', 'content': content}]
    for model in chat_models:
        try:
            checks = run_checks(model, question, tools) if tools else []
            result = request('/v2/chat/completions', name=model, timeout=5, json={
                'model': model,
                'messages': question + checks,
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


def run_checks(model: str, question: list[dict], tools: list[Tool]) -> list[dict]:
    """Let the AI choose checks, run them in our code, and return the results for its answer."""
    tools_by_name = {tool.name: tool for tool in tools}
    try:
        # The separate name keeps a slow check from also pausing normal answers.
        result = request('/v2/chat/completions', name=f'{model} checks', timeout=2, json={
            'model': model, 'messages': question, 'tools': [describe_tool(tool) for tool in tools],
            'tool_choice': 'auto', 'temperature': 0.1, 'max_tokens': 300,
        })
        # Each check runs at most once.
        calls = {call['function']['name']: call for call in result['choices'][0]['message'].get('tool_calls') or []}
        calls = {name: call for name, call in calls.items() if name in tools_by_name}
        if not calls:
            return []
        messages = [{'role': 'assistant', 'content': '', 'tool_calls': list(calls.values())}]
        for name, call in calls.items():
            tool = tools_by_name[name]
            given = json.loads(call['function']['arguments'])
            found = tool.run(**{key: str(given.get(key) or '')[:1200] for key in tool.arguments})
            messages.append({'role': 'tool', 'tool_call_id': call['id'], 'content': json.dumps(found, ensure_ascii=False)})
            logger.info('mitra_check_completed', check=name)
        return messages
    except (SarvamError, KeyError, IndexError, TypeError, AttributeError, ValueError):
        # The AI can still answer without the checks, and our code repeats them afterwards.
        return []


def describe_tool(tool: Tool) -> dict:
    return {'type': 'function', 'function': {
        'name': tool.name,
        'description': tool.description,
        'parameters': {
            'type': 'object',
            'properties': {key: {'type': 'string', 'description': text} for key, text in tool.arguments.items()},
            'required': list(tool.arguments),
        },
    }}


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
