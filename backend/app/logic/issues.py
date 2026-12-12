"""Applies issue access, triage, assignment, and status transition rules."""
from datetime import datetime, timedelta, timezone

from ..crud import communities as community_crud
from ..crud import issues as issue_crud
from ..infrastructure.errors import ApiError
from ..models.issues import IssueStatus
from .triage import find_similar_issue
from .understanding import priorities, understand_report

hours_to_resolve = {'emergency': 1, 'urgent': 8, 'normal': 72}

allowed_transitions = {
    IssueStatus.submitted: [
        IssueStatus.acknowledged, IssueStatus.in_progress, IssueStatus.needs_info, IssueStatus.resolved,
    ],
    IssueStatus.acknowledged: [IssueStatus.in_progress, IssueStatus.needs_info, IssueStatus.resolved],
    IssueStatus.in_progress: [IssueStatus.needs_info, IssueStatus.resolved],
    IssueStatus.needs_info: [IssueStatus.acknowledged, IssueStatus.in_progress, IssueStatus.resolved],
    IssueStatus.resolved: [IssueStatus.in_progress],
}


def can_change_status(issue: dict, member: dict, status: IssueStatus) -> bool:
    """The team moves active work; only its residents or a coordinator can reopen it."""
    if member['role'] == 'coordinator':
        return True
    if issue['status'] == IssueStatus.resolved.value:
        return member['role'] == 'resident' and status == IssueStatus.in_progress
    return member['role'] == 'responder' and issue['assigned_responder_membership_id'] == member['id']


def list_community_issues(user_id: str, community_id: str, status: str | None, limit: int) -> dict:
    member = community_crud.find_membership(user_id, community_id)
    if not member:
        raise ApiError('NOT_FOUND', 404, 'Community not found.')

    issues = issue_crud.list_issues(community_id, member, status, limit)
    return {'issues': issues, 'next_cursor': None}


def due_time(priority: str) -> datetime:
    return datetime.now(timezone.utc) + timedelta(hours=hours_to_resolve[priority])


def find_resident(user_id: str, community_id: str) -> dict:
    member = community_crud.find_membership(user_id, community_id)
    if not member or member['role'] != 'resident':
        raise ApiError('FORBIDDEN', 403, 'Only a community resident can report an issue.')
    return member


def check_report(user_id: str, community_id: str, report: dict) -> dict:
    """Suggest report details and any matching issue before the resident shares."""
    member = find_resident(user_id, community_id)
    details = understand_report(report['description'])
    category = report['category'] if report['category'] not in (None, 'other') else details['category']
    report = {**report, 'category': category, 'location': report['location'] or details['location']}
    return {**details, 'similar_issue': describe_similar_issue(community_id, member, report)}


def describe_similar_issue(community_id: str, member: dict, report: dict) -> dict | None:
    """Describe a matching issue without showing who reported it or what they said."""
    issue = find_similar_issue(report, issue_crud.list_open_issues(community_id))
    if not issue:
        return None
    shown_fields = ('id', 'category', 'location', 'status', 'created_at', 'report_count')
    return {**{field: issue[field] for field in shown_fields}, 'already_following': is_issue_resident(issue, member)}


def report_issue(user_id: str, community_id: str, report: dict) -> dict:
    member = find_resident(user_id, community_id)
    details = understand_report(report['description'])
    if not details['is_clear']:
        raise ApiError('UNCLEAR_REPORT', 400, 'Please say what is wrong and where it is.')

    report = {
        **report,
        'category': report['category'] or details['category'],
        'priority': details['priority'],
        'priority_reason': details['priority_reason'],
        'due_at': due_time(details['priority']),
    }
    issue = issue_crud.create_issue(report, community_id, str(member['id']))
    return {'issue': issue}


def join_issue(user_id: str, issue_id: str, report: dict) -> dict:
    """Add a resident's matching report to an existing issue instead of creating a duplicate."""
    issue = issue_crud.find_issue(issue_id)
    member = community_crud.find_membership(user_id, str(issue['community_id'])) if issue else None
    if not member or member['role'] != 'resident':
        raise ApiError('NOT_FOUND', 404, 'Issue not found.')

    if not is_issue_resident(issue, member):
        # Check the match again so an issue ID alone never opens another resident's report.
        if issue['status'] == IssueStatus.resolved.value or not find_similar_issue(report, [issue]):
            raise ApiError('NOT_FOUND', 404, 'Issue not found.')
        issue_crud.join_issue(issue_id, str(member['id']), report['description'])
        raise_priority(issue, member, report['description'])
    return issue_crud.get_issue_detail(issue_id)


def raise_priority(issue: dict, member: dict, description: str) -> None:
    """A later report can make an issue more serious, but never less."""
    details = understand_report(description)
    if priorities.index(details['priority']) > priorities.index(issue['priority']):
        issue_crud.change_priority(
            str(issue['id']), str(member['id']), details['priority'], details['priority_reason'],
            min(issue['due_at'], due_time(details['priority'])), f"Priority raised to {details['priority']}.",
        )


def change_priority(user_id: str, issue_id: str, priority: str) -> dict:
    access = issue_access(user_id, issue_id)
    if not access or access[1]['role'] != 'coordinator':
        raise ApiError('NOT_FOUND', 404, 'Issue not found.')

    issue, member = access
    if priority != issue['priority']:
        issue_crud.change_priority(
            issue_id, str(member['id']), priority, None, due_time(priority), f'Priority changed to {priority}.',
        )
    return issue_crud.get_issue_detail(issue_id)


def is_issue_resident(issue: dict, member: dict) -> bool:
    return issue['reporter_membership_id'] == member['id'] or issue_crud.is_follower(
        str(issue['id']), str(member['id']),
    )


def issue_access(user_id: str, issue_id: str) -> tuple[dict, dict] | None:
    issue = issue_crud.find_issue(issue_id)
    if not issue:
        return None
    member = community_crud.find_membership(user_id, str(issue['community_id']))
    if not member:
        return None

    can_read = member['role'] == 'coordinator'
    can_read = can_read or (member['role'] == 'resident' and is_issue_resident(issue, member))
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
    if not can_change_status(issue, member, status):
        raise ApiError('FORBIDDEN', 403, 'You cannot make this status change.')

    current_status = IssueStatus(issue['status'])
    if status not in allowed_transitions[current_status]:
        raise ApiError('INVALID_STATUS_TRANSITION', 409, 'That status change is not available.')
    if not message and (status == IssueStatus.needs_info or current_status == IssueStatus.resolved):
        raise ApiError('MESSAGE_REQUIRED', 400, 'Add a short note so everyone knows what is needed.')
    return save_status(issue, member, status, message)


def save_status(issue: dict, member: dict, status: IssueStatus, message: str | None) -> dict:
    # Waiting for a resident or reopening an issue gives the team a fresh deadline.
    restarts_clock = issue['status'] in (IssueStatus.needs_info.value, IssueStatus.resolved.value)
    due_at = due_time(issue['priority']) if restarts_clock else issue['due_at']
    updated_issue = issue_crud.change_issue_status(
        str(issue['id']), str(member['id']), issue['status'], status.value, message, due_at,
    )
    if not updated_issue:
        raise ApiError('ISSUE_CHANGED', 409, 'Someone just updated this issue. Check the latest status and try again.')
    return updated_issue


def confirm_fixed(user_id: str, issue_id: str) -> dict:
    """Let a resident of the issue confirm that the team's repair worked."""
    access = issue_access(user_id, issue_id)
    if not access or access[1]['role'] != 'resident':
        raise ApiError('NOT_FOUND', 404, 'Issue not found.')

    issue, member = access
    if issue['status'] != IssueStatus.resolved.value:
        raise ApiError('ISSUE_CHANGED', 409, 'Someone just updated this issue. Check the latest status and try again.')
    issue_crud.confirm_fixed(issue_id, str(member['id']))
    return issue_crud.get_issue_detail(issue_id)


def add_update(user_id: str, issue_id: str, message: str) -> dict:
    access = issue_access(user_id, issue_id)
    if not access:
        raise ApiError('NOT_FOUND', 404, 'Issue not found.')

    issue, member = access
    if member['role'] == 'resident' and issue['status'] == IssueStatus.needs_info.value:
        # The resident's answer hands the issue back to the team.
        next_status = (
            IssueStatus.in_progress if issue['assigned_responder_membership_id'] else IssueStatus.acknowledged
        )
        return save_status(issue, member, next_status, message)
    return issue_crud.add_issue_update(issue_id, str(member['id']), message)
