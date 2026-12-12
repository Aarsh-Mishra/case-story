"""Binds community membership and invitation HTTP routes."""
from fastapi import APIRouter, Depends
from uuid import UUID
from ..infrastructure.auth import signed_in_user_id
from ..logic import communities as community_logic
from ..models.issues import IssueCategory
from ..models.communities import (
    CommunityCreateRequest,
    CommunityCreateResponse,
    CommunityListResponse,
    InvitationAcceptedResponse,
    InvitationCodeRequest,
    InvitationCreateRequest,
    InvitationCreated,
    InvitationPreviewResponse,
    TeamMemberListResponse,
)

router = APIRouter(tags=['communities'])


@router.get('/api/v1/communities', response_model=CommunityListResponse)
def list_communities(user_id: str = Depends(signed_in_user_id)):
    return community_logic.list_communities(user_id)


@router.post('/api/v1/communities', response_model=CommunityCreateResponse, status_code=201)
def create_community(body: CommunityCreateRequest, user_id: str = Depends(signed_in_user_id)):
    return community_logic.create_community(user_id, body.name, body.type, body.area)


@router.post('/api/v1/communities/{community_id}/invitations', response_model=InvitationCreated, status_code=201)
def create_invitation(
    community_id: UUID,
    body: InvitationCreateRequest,
    user_id: str = Depends(signed_in_user_id),
):
    return community_logic.create_invitation(user_id, str(community_id), body.role, body.specialty, body.expires_in_hours)


@router.post('/api/v1/invitations/accept', response_model=InvitationAcceptedResponse, status_code=201)
def accept_invitation(body: InvitationCodeRequest, user_id: str = Depends(signed_in_user_id)):
    return community_logic.accept_invitation(user_id, body.code)


@router.post('/api/v1/invitations/preview', response_model=InvitationPreviewResponse)
def preview_invitation(body: InvitationCodeRequest, _user_id: str = Depends(signed_in_user_id)):
    return community_logic.preview_invitation(body.code)


@router.get('/api/v1/communities/{community_id}/members', response_model=TeamMemberListResponse)
def list_team_members(
    community_id: UUID,
    category: IssueCategory | None = None,
    user_id: str = Depends(signed_in_user_id),
):
    return community_logic.list_team_members(user_id, str(community_id), category)
