"""Applies issue access, assignment, and status transition rules."""
from ..crud import communities as community_crud
from ..crud import issues as issue_crud
from ..infrastructure.errors import ApiError
from ..models.issues import IssueStatus

allowed_transitions = {
    IssueStatus.submitted: [IssueStatus.acknowledged, IssueStatus.in_progress, IssueStatus.needs_info],
    IssueStatus.acknowledged: [IssueStatus.in_progress, IssueStatus.needs_info, IssueStatus.resolved],
    IssueStatus.in_progress: [IssueStatus.needs_info, IssueStatus.resolved],
    IssueStatus.needs_info: [IssueStatus.acknowledged, IssueStatus.in_progress],
    IssueStatus.resolved: [],
}


def list_community_issues(user_id: str, community_id: str, status: str | None, limit: int) -> dict:
    member = community_crud.find_membership(user_id, community_id)
    if not member:
        raise ApiError('NOT_FOUND', 404, 'Community not found.')

    issues = issue_crud.list_issues(community_id, member, status, limit)
    return {'issues': issues, 'next_cursor': None}


def report_issue(user_id: str, community_id: str, report: dict) -> dict:
    member = community_crud.find_membership(user_id, community_id)
    if not member or member['role'] != 'resident':
        raise ApiError('FORBIDDEN', 403, 'Only a community resident can report an issue.')

    issue = issue_crud.create_issue(report, community_id, str(member['id']))
    return {'issue': issue}


def issue_access(user_id: str, issue_id: str) -> tuple[dict, dict] | None:
    issue = issue_crud.find_issue(issue_id)
    if not issue:
        return None
    member = community_crud.find_membership(user_id, str(issue['community_id']))
    if not member:
        return None

    can_read = member['role'] == 'coordinator'
    can_read = can_read or issue['reporter_membership_id'] == member['id']
    can_read = can_read or (
        member['role'] == 'responder'
        and issue['assigned_responder_membership_id'] == member['id']
    )
    return (issue, member) if can_read else None


def get_issue(user_id: str, issue_id: str) -> dict:
    if not issue_access(user_id, issue_id):
        raise ApiError('NOT_FOUND', 404, 'Issue not found.')
    issue = issue_crud.get_issue_detail(issue_id)
    if not issue:
        raise ApiError('NOT_FOUND', 404, 'Issue not found.')
    return issue


def assign_responder(user_id: str, issue_id: str, responder_id: str | None) -> dict:
    access = issue_access(user_id, issue_id)
    if not access or access[1]['role'] != 'coordinator':
        raise ApiError('NOT_FOUND', 404, 'Issue not found.')

    issue, member = access
    if responder_id and not issue_crud.responder_is_active(str(issue['community_id']), responder_id):
        raise ApiError('VALIDATION_ERROR', 400, 'Choose a responder from this community.')
    return issue_crud.assign_issue(issue_id, str(member['id']), responder_id)


def update_status(user_id: str, issue_id: str, status: IssueStatus, message: str | None) -> dict:
    access = issue_access(user_id, issue_id)
    if not access:
        raise ApiError('NOT_FOUND', 404, 'Issue not found.')

    issue, member = access
    can_update = member['role'] == 'coordinator' or (
        member['role'] == 'responder'
        and issue['assigned_responder_membership_id'] == member['id']
    )
    if not can_update:
        raise ApiError('NOT_FOUND', 404, 'Issue not found.')

    current_status = IssueStatus(issue['status'])
    if status not in allowed_transitions[current_status]:
        raise ApiError('INVALID_STATUS_TRANSITION', 409, 'That status change is not available.')
    return issue_crud.change_issue_status(issue_id, str(member['id']), current_status.value, status.value, message)


def add_update(user_id: str, issue_id: str, message: str) -> dict:
    access = issue_access(user_id, issue_id)
    if not access:
        raise ApiError('NOT_FOUND', 404, 'Issue not found.')
    return issue_crud.add_issue_update(issue_id, str(access[1]['id']), message)
