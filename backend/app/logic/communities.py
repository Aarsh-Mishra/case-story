"""Applies community membership and invitation rules."""
from datetime import datetime, timedelta, timezone
from hashlib import sha256
from secrets import token_urlsafe

from ..crud import communities as community_crud
from ..infrastructure.errors import ApiError


def list_communities(user_id: str) -> dict:
    return {'communities': community_crud.list_communities(user_id)}


def create_community(user_id: str, name: str, community_type: str, area: str | None) -> dict:
    return community_crud.create_community(user_id, name.strip(), community_type, area)


def create_invitation(
    user_id: str, community_id: str, role: str, specialty: str | None, expires_in_hours: int,
) -> dict:
    membership = community_crud.find_membership(user_id, community_id)
    if not membership or membership['role'] != 'coordinator':
        raise ApiError('FORBIDDEN', 403, 'Only a community coordinator can invite members.')

    if specialty and role != 'responder':
        raise ApiError('VALIDATION_ERROR', 400, 'Only a responder can have a specialty.')

    code = token_urlsafe(18)
    expires_at = datetime.now(timezone.utc) + timedelta(hours=expires_in_hours)
    code_hash = sha256(code.encode()).hexdigest()
    community_crud.save_invitation(str(membership['community_id']), code_hash, role, specialty, user_id, expires_at)
    return {'invitation_code': code, 'role': role, 'expires_at': expires_at}


def preview_invitation(code: str) -> dict:
    code_hash = sha256(code.encode()).hexdigest()
    invitation = community_crud.preview_invitation(code_hash)
    if not invitation:
        raise ApiError('INVALID_INVITATION', 400, 'This invitation is invalid, expired, or already used.')
    return invitation


def accept_invitation(user_id: str, code: str) -> dict:
    code_hash = sha256(code.encode()).hexdigest()
    result = community_crud.accept_invitation(user_id, code_hash)
    if not result:
        raise ApiError('INVALID_INVITATION', 400, 'This invitation is invalid, expired, or already used.')
    return result


def list_team_members(user_id: str, community_id: str, category: str | None = None) -> dict:
    membership = community_crud.find_membership(user_id, community_id)
    if not membership or membership['role'] != 'coordinator':
        raise ApiError('FORBIDDEN', 403, 'Only coordinators can view the team list.')

    members = suggest_responder(community_crud.list_responders(community_id), category)
    return {'members': members}


def suggest_responder(members: list[dict], category: str | None) -> list[dict]:
    """Suggest the matching specialist with the fewest open issues."""
    specialists = [member for member in members if category and member['specialty'] == category]
    suggested = min(specialists, key=lambda member: member['open_issues'], default=None)
    return [{**member, 'is_suggested': member is suggested} for member in members]
