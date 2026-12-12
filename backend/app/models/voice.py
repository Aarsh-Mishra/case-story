"""Defines validated speech and Mitra conversation API shapes."""
from datetime import date
from typing import Literal
from uuid import UUID

from pydantic import Field

from .base import ApiModel
from .issues import IssueCategory, IssuePriority, ReportLanguage, SimilarIssue

LanguageCode = Literal[
    'hi-IN', 'en-IN', 'bn-IN', 'gu-IN', 'kn-IN', 'ml-IN', 'mr-IN', 'od-IN', 'pa-IN', 'ta-IN', 'te-IN',
]


class VoiceStatusResponse(ApiModel):
    is_available: bool


class TranscriptResponse(ApiModel):
    text: str
    language_code: LanguageCode | None


class SpeechRequest(ApiModel):
    text: str = Field(min_length=1, max_length=900)
    language_code: LanguageCode


class ConversationDraft(ApiModel):
    category: IssueCategory = IssueCategory.other
    title: str = Field(default='', max_length=120)
    description: str = Field(default='', max_length=1200)
    location: str = Field(default='', max_length=180)
    started_on: date | Literal[''] = ''
    language: ReportLanguage = 'Hindi'


class ConversationState(ApiModel):
    """Travels with each turn, so the server stores nothing before the resident shares."""
    draft: ConversationDraft
    expects: Literal['problem', 'location', 'same_issue', 'confirmation'] = 'problem'
    priority: IssuePriority = IssuePriority.normal
    priority_reason: str | None = Field(default=None, max_length=200)
    location_skipped: bool = False
    declined_issue_id: UUID | None = None


class ConversationTurnRequest(ApiModel):
    text: str = Field(max_length=1200)
    language_code: LanguageCode
    state: ConversationState


class ConversationTurnResponse(ApiModel):
    reply: str
    language_code: LanguageCode
    action: Literal['listen', 'share', 'join', 'cancel']
    state: ConversationState
    similar_issue: SimilarIssue | None


class IssueConversationState(ApiModel):
    issue_id: UUID | None = None
    finished_issue_ids: list[UUID] = Field(default=[], max_length=100)
    expects: Literal['update', 'fixed', 'reason', 'reply', 'confirmation'] = 'update'
    status: Literal['in_progress', 'needs_info', 'resolved'] | None = None
    message: str = Field(default='', max_length=500)


class IssueConversationRequest(ApiModel):
    text: str = Field(max_length=1200)
    language_code: LanguageCode
    state: IssueConversationState


class SpokenUpdate(ApiModel):
    """Describes what the browser should save after the speaker confirms."""
    issue_id: UUID
    status: Literal['in_progress', 'needs_info', 'resolved', 'confirmed'] | None
    message: str


class IssueConversationResponse(ApiModel):
    reply: str
    language_code: LanguageCode
    action: Literal['listen', 'save', 'stop']
    state: IssueConversationState
    update: SpokenUpdate | None
