"""Defines validated issue, event, and timeline API shapes."""
from datetime import date, datetime
from enum import Enum
from typing import Literal
from uuid import UUID
from pydantic import Field, field_validator
from .base import ApiModel
from .common import Role


class IssueCategory(str, Enum):
    water_supply = 'water_supply'
    cleaning_waste = 'cleaning_waste'
    electrical_lighting = 'electrical_lighting'
    lift_maintenance = 'lift_maintenance'
    general_repair = 'general_repair'
    other = 'other'


class IssueStatus(str, Enum):
    submitted = 'submitted'
    acknowledged = 'acknowledged'
    in_progress = 'in_progress'
    needs_info = 'needs_info'
    resolved = 'resolved'


class IssuePriority(str, Enum):
    normal = 'normal'
    urgent = 'urgent'
    emergency = 'emergency'


class IssueCheckRequest(ApiModel):
    description: str = Field(min_length=1, max_length=1200)
    category: IssueCategory | None = None
    location: str | None = Field(default=None, max_length=180)


class SimilarIssue(ApiModel):
    """Describes another report without showing who sent it or what they said."""
    id: UUID
    category: IssueCategory
    location: str | None
    status: IssueStatus
    created_at: datetime
    report_count: int
    already_following: bool


class IssueCheckResponse(ApiModel):
    is_clear: bool
    category: IssueCategory
    priority: IssuePriority
    priority_reason: str | None
    location: str | None
    started_on: date | None
    similar_issue: SimilarIssue | None


class IssueJoinRequest(ApiModel):
    description: str = Field(min_length=4, max_length=1200)
    category: IssueCategory | None = None
    location: str | None = Field(default=None, max_length=180)
    share_with_community_team: Literal[True]


ReportLanguage = Literal[
    'Hindi', 'Hinglish', 'English', 'Bengali', 'Gujarati', 'Kannada', 'Malayalam', 'Marathi', 'Odia', 'Punjabi',
    'Tamil', 'Telugu',
]


class IssueReportRequest(ApiModel):
    category: IssueCategory | None = None
    title: str | None = Field(default=None, min_length=4, max_length=120)
    description: str = Field(min_length=4, max_length=1200)
    location: str | None = Field(default=None, min_length=2, max_length=180)
    started_on: date | None = None
    language: ReportLanguage
    share_with_community_team: Literal[True]


class IssueStatusRequest(ApiModel):
    status: IssueStatus
    message: str | None = Field(default=None, max_length=500)


class IssueAssignmentRequest(ApiModel):
    responder_membership_id: UUID | None


class IssuePriorityRequest(ApiModel):
    priority: IssuePriority


class IssueMessageRequest(ApiModel):
    message: str = Field(min_length=1, max_length=500)


class IssueEventRead(ApiModel):
    id: UUID
    type: str
    message: str | None
    old_status: IssueStatus | None
    new_status: IssueStatus | None
    created_at: datetime
    actor_role: Role | None


class IssueRead(ApiModel):
    id: UUID
    community_id: UUID
    reporter_membership_id: UUID
    assigned_responder_membership_id: UUID | None
    category: IssueCategory
    title: str
    description: str
    location: str
    started_on: date | None
    language: str
    status: IssueStatus
    priority: IssuePriority
    priority_reason: str | None
    due_at: datetime
    is_overdue: bool
    report_count: int
    created_at: datetime
    updated_at: datetime
    resolved_at: datetime | None
    confirmed_at: datetime | None
    events: list[IssueEventRead] | None = None

    @field_validator('title', 'location', mode='before')
    @classmethod
    def keep_empty_strings_in_api_response(cls, value):
        return '' if value is None else value


class IssueListResponse(ApiModel):
    issues: list[IssueRead]
    next_cursor: str | None = None


class IssueCreateResponse(ApiModel):
    issue: IssueRead
