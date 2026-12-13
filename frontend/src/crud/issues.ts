// Contains HTTP requests for issue lists, details, and updates.
import { api } from './api';
import type { Issue, IssuePriority, IssueStatus, ReportCheck, ReportDraft } from '../models';

export async function listIssues(communityId: string) {
  const result = await api<{ issues: Issue[] }>(`/api/v1/communities/${communityId}/issues?limit=100`);
  return result.issues;
}

export async function createIssue(communityId: string, draft: ReportDraft) {
  return api<{ issue: Issue }>(`/api/v1/communities/${communityId}/issues`, {
    method: 'POST',
    body: JSON.stringify({
      ...draft,
      title: draft.title.trim() || null,
      location: draft.location.trim() || null,
      startedOn: draft.startedOn || null,
      shareWithCommunityTeam: true,
    }),
  });
}

export async function checkReport(communityId: string, draft: ReportDraft) {
  return api<ReportCheck>(`/api/v1/communities/${communityId}/issues/check`, {
    method: 'POST',
    body: JSON.stringify(matchDetails(draft)),
  });
}

export async function joinIssue(issueId: string, draft: ReportDraft) {
  return api<Issue>(`/api/v1/issues/${issueId}/join`, {
    method: 'POST',
    body: JSON.stringify({ ...matchDetails(draft), shareWithCommunityTeam: true }),
  });
}

function matchDetails({ description, category, location }: ReportDraft) {
  return { description, category, location: location.trim() || null };
}

export async function changeIssuePriority(issueId: string, priority: IssuePriority) {
  return api<Issue>(`/api/v1/issues/${issueId}/priority`, {
    method: 'PATCH',
    body: JSON.stringify({ priority }),
  });
}

export async function getIssue(issueId: string) {
  return api<Issue>(`/api/v1/issues/${issueId}`);
}

export async function assignIssue(issueId: string, responderMembershipId: string | null) {
  return api<Issue>(`/api/v1/issues/${issueId}/assignment`, {
    method: 'PATCH',
    body: JSON.stringify({ responderMembershipId }),
  });
}

export async function updateIssueStatus(issueId: string, status: IssueStatus, message: string) {
  return api<Issue>(`/api/v1/issues/${issueId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status, message }),
  });
}

export async function addIssueUpdate(issueId: string, message: string) {
  return api<Issue>(`/api/v1/issues/${issueId}/updates`, {
    method: 'POST',
    body: JSON.stringify({ message }),
  });
}

export async function confirmIssueFixed(issueId: string) {
  return api<Issue>(`/api/v1/issues/${issueId}/confirmation`, { method: 'POST' });
}
