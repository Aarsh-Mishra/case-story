// Contains HTTP requests for issue lists, details, and updates.
import { api } from './api';
import type { Issue, IssueStatus, ReportDraft } from '../models';

export async function listIssues(communityId: string) {
  const result = await api<{ issues: Issue[] }>(`/api/v1/communities/${communityId}/issues`);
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
