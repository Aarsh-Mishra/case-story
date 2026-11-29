from datetime import date, datetime
from enum import Enum
from typing import Literal
from uuid import UUID
from pydantic import Field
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


class IssueReportRequest(ApiModel):
    category: IssueCategory
    title: str = Field(min_length=4, max_length=120)
    description: str = Field(min_length=4, max_length=1200)
    location: str = Field(min_length=2, max_length=180)
    started_on: date | None = None
    language: Literal['Hindi', 'Hinglish', 'English']
    share_with_community_team: Literal[True]


class IssueStatusRequest(ApiModel):
    status: IssueStatus
    message: str | None = Field(default=None, max_length=500)


class IssueAssignmentRequest(ApiModel):
    responder_membership_id: UUID | None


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
    created_at: datetime
    updated_at: datetime
    resolved_at: datetime | None
    events: list[IssueEventRead] | None = None


class IssueListResponse(ApiModel):
    issues: list[IssueRead]
    next_cursor: str | None = None


class IssueCreateResponse(ApiModel):
    issue: IssueRead
