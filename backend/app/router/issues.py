"""Binds issue list, detail, assignment, and update HTTP routes."""
from fastapi import APIRouter, Depends, Query
from uuid import UUID
from ..infrastructure.auth import signed_in_user_id
from ..logic import issues as issue_logic
from ..models.issues import (
    IssueAssignmentRequest,
    IssueCheckRequest,
    IssueCheckResponse,
    IssueCreateResponse,
    IssueJoinRequest,
    IssueListResponse,
    IssueMessageRequest,
    IssuePriorityRequest,
    IssueRead,
    IssueReportRequest,
    IssueStatus,
    IssueStatusRequest,
)

router = APIRouter(tags=['issues'])


@router.get('/api/v1/communities/{community_id}/issues', response_model=IssueListResponse)
def list_issues(
    community_id: UUID,
    status: IssueStatus | None = None,
    limit: int = Query(default=50, ge=1, le=100),
    user_id: str = Depends(signed_in_user_id),
):
    return issue_logic.list_community_issues(
        user_id,
        str(community_id),
        status.value if status else None,
        limit,
    )


@router.post('/api/v1/communities/{community_id}/issues', response_model=IssueCreateResponse, status_code=201)
def report_issue(
    community_id: UUID,
    body: IssueReportRequest,
    user_id: str = Depends(signed_in_user_id),
):
    report = body.model_dump(exclude={'share_with_community_team'})
    return issue_logic.report_issue(user_id, str(community_id), report)


@router.post('/api/v1/communities/{community_id}/issues/check', response_model=IssueCheckResponse)
def check_report(
    community_id: UUID,
    body: IssueCheckRequest,
    user_id: str = Depends(signed_in_user_id),
):
    return issue_logic.check_report(user_id, str(community_id), body.model_dump())


@router.get('/api/v1/issues/{issue_id}', response_model=IssueRead)
def get_issue(issue_id: UUID, user_id: str = Depends(signed_in_user_id)):
    return issue_logic.get_issue(user_id, str(issue_id))


@router.patch('/api/v1/issues/{issue_id}/assignment', response_model=IssueRead)
def assign_responder(
    issue_id: UUID,
    body: IssueAssignmentRequest,
    user_id: str = Depends(signed_in_user_id),
):
    return issue_logic.assign_responder(
        user_id,
        str(issue_id),
        str(body.responder_membership_id) if body.responder_membership_id else None,
    )


@router.post('/api/v1/issues/{issue_id}/confirmation', response_model=IssueRead)
def confirm_fixed(issue_id: UUID, user_id: str = Depends(signed_in_user_id)):
    return issue_logic.confirm_fixed(user_id, str(issue_id))


@router.post('/api/v1/issues/{issue_id}/join', response_model=IssueRead, status_code=201)
def join_issue(
    issue_id: UUID,
    body: IssueJoinRequest,
    user_id: str = Depends(signed_in_user_id),
):
    return issue_logic.join_issue(user_id, str(issue_id), body.model_dump())


@router.patch('/api/v1/issues/{issue_id}/priority', response_model=IssueRead)
def change_priority(
    issue_id: UUID,
    body: IssuePriorityRequest,
    user_id: str = Depends(signed_in_user_id),
):
    return issue_logic.change_priority(user_id, str(issue_id), body.priority.value)


@router.patch('/api/v1/issues/{issue_id}/status', response_model=IssueRead)
def update_status(
    issue_id: UUID,
    body: IssueStatusRequest,
    user_id: str = Depends(signed_in_user_id),
):
    return issue_logic.update_status(user_id, str(issue_id), body.status, body.message)


@router.post('/api/v1/issues/{issue_id}/updates', response_model=IssueRead, status_code=201)
def add_update(
    issue_id: UUID,
    body: IssueMessageRequest,
    user_id: str = Depends(signed_in_user_id),
):
    return issue_logic.add_update(user_id, str(issue_id), body.message)
