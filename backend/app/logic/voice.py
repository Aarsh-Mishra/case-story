"""Applies limits and fallbacks to speech requests."""
from ..infrastructure import sarvam
from ..infrastructure.errors import ApiError
from ..infrastructure.rate_limit import check_rate_limit

max_audio_bytes = 5_000_000


def status() -> dict:
    return {'is_available': sarvam.is_available()}


def transcribe(user_id: str, audio: bytes, content_type: str, language_code: str | None) -> dict:
    check_rate_limit(user_id)
    if not audio or len(audio) > max_audio_bytes or not content_type.startswith('audio/'):
        raise ApiError('INVALID_AUDIO', 400, 'Please record a shorter message and try again.')
    try:
        # Browsers add codec details that the speech service does not accept.
        result = sarvam.transcribe(audio, content_type.split(';')[0], language_code)
    except sarvam.SarvamError as error:
        raise unavailable() from error
    if result['language_code'] not in sarvam.languages:
        result['language_code'] = None
    return result


def speak(user_id: str, text: str, language_code: str) -> bytes:
    check_rate_limit(user_id)
    try:
        return sarvam.speak(text, language_code)
    except sarvam.SarvamError as error:
        raise unavailable() from error


def unavailable() -> ApiError:
    return ApiError('VOICE_UNAVAILABLE', 503, 'Mitra’s voice service is unavailable right now.')
