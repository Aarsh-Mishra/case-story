"""Binds issue list, detail, assignment, and update HTTP routes."""
from fastapi import APIRouter, Depends, Query
from uuid import UUID
from ..infrastructure.auth import signed_in_user_id
from ..logic import issues as issue_logic
from ..models.issues import (
    IssueAssignmentRequest,
    IssueCreateResponse,
    IssueListResponse,
    IssueMessageRequest,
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
