"""Defines validated community and invitation API shapes."""
from datetime import datetime
from typing import Literal
from uuid import UUID
from pydantic import Field
from .base import ApiModel
from .common import Role
from .issues import IssueCategory


CommunityType = Literal['apartment_society', 'housing_group', 'village_community']
InviteRole = Literal['resident', 'responder']


class CommunityCreateRequest(ApiModel):
    name: str = Field(min_length=2, max_length=100)
    type: CommunityType
    area: str | None = Field(default=None, max_length=100)


class CommunityRead(ApiModel):
    id: UUID
    name: str
    type: CommunityType
    role: Role


class CommunityListResponse(ApiModel):
    communities: list[CommunityRead]


class MembershipRead(ApiModel):
    id: UUID
    user_id: UUID
    community_id: UUID
    role: Role
    state: str
    joined_at: datetime


class CommunityCreated(ApiModel):
    id: UUID
    name: str
    type: CommunityType
    area: str | None
    creator_user_id: UUID
    created_at: datetime


class CommunityCreateResponse(ApiModel):
    community: CommunityCreated
    membership: MembershipRead


class InvitationCreateRequest(ApiModel):
    role: InviteRole
    specialty: IssueCategory | None = None
    expires_in_hours: int = Field(default=72, ge=1, le=720)


class InvitationCodeRequest(ApiModel):
    code: str = Field(min_length=10, max_length=100)


class InvitationPreviewCommunity(ApiModel):
    id: UUID
    name: str


class InvitationPreviewResponse(ApiModel):
    community: InvitationPreviewCommunity
    role: InviteRole
    expires_at: datetime


class InvitationCreated(ApiModel):
    invitation_code: str
    role: InviteRole
    expires_at: datetime


class JoinedCommunity(ApiModel):
    id: UUID
    name: str


class InvitationAcceptedResponse(ApiModel):
    membership: MembershipRead
    community: JoinedCommunity


class TeamMember(ApiModel):
    id: UUID
    role: Role
    label: str
    specialty: IssueCategory | None
    open_issues: int
    is_suggested: bool


class TeamMemberListResponse(ApiModel):
    members: list[TeamMember]
