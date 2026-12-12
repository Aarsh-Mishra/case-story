"""Binds speech and Mitra conversation HTTP routes."""
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Body, Depends, Header, Query, Response

from ..infrastructure.auth import signed_in_user_id
from ..infrastructure.rate_limit import check_rate_limit
from ..logic import conversation as conversation_logic
from ..logic import issue_conversation as issue_conversation_logic
from ..logic import voice as voice_logic
from ..models.voice import (
    ConversationTurnRequest,
    ConversationTurnResponse,
    IssueConversationRequest,
    IssueConversationResponse,
    LanguageCode,
    SpeechRequest,
    TranscriptResponse,
    VoiceStatusResponse,
)

router = APIRouter(tags=['voice'])


@router.get('/api/v1/voice/status', response_model=VoiceStatusResponse)
def voice_status(_user_id: str = Depends(signed_in_user_id)):
    return voice_logic.status()


@router.post('/api/v1/voice/transcriptions', response_model=TranscriptResponse)
def transcribe(
    audio: Annotated[bytes, Body(media_type='audio/webm')],
    content_type: Annotated[str, Header()],
    language_code: Annotated[LanguageCode | None, Query(alias='languageCode')] = None,
    user_id: str = Depends(signed_in_user_id),
):
    return voice_logic.transcribe(user_id, audio, content_type, language_code)


@router.post('/api/v1/voice/speech', response_class=Response)
def speak(body: SpeechRequest, user_id: str = Depends(signed_in_user_id)):
    return Response(voice_logic.speak(user_id, body.text, body.language_code), media_type='audio/mpeg')


@router.post('/api/v1/communities/{community_id}/conversation', response_model=ConversationTurnResponse)
def take_turn(
    community_id: UUID,
    body: ConversationTurnRequest,
    user_id: str = Depends(signed_in_user_id),
):
    check_rate_limit(user_id)
    return conversation_logic.take_turn(
        user_id, str(community_id), body.text, body.language_code, body.state.model_dump(),
    )


@router.post('/api/v1/communities/{community_id}/issue-conversation', response_model=IssueConversationResponse)
def talk_about_issues(
    community_id: UUID,
    body: IssueConversationRequest,
    user_id: str = Depends(signed_in_user_id),
):
    check_rate_limit(user_id)
    return issue_conversation_logic.take_turn(
        user_id, str(community_id), body.text, body.language_code, body.state.model_dump(),
    )
