// Contains HTTP requests for communities and invitations.
import { api } from './api';
import type { InvitationPreview, IssueCategory, TeamMember } from '../models';

export async function createCommunity(name: string, type: string) {
  return api('/api/v1/communities', {
    method: 'POST',
    body: JSON.stringify({ name, type }),
  });
}

export async function acceptInvitation(code: string) {
  return api('/api/v1/invitations/accept', {
    method: 'POST',
    body: JSON.stringify({ code }),
  });
}

export async function previewInvitation(code: string) {
  const result = await api<{ community: { name: string }; role: InvitationPreview['role'] }>('/api/v1/invitations/preview', {
    method: 'POST',
    body: JSON.stringify({ code }),
  });
  return { communityName: result.community.name, role: result.role };
}

export async function listTeamMembers(communityId: string, category?: IssueCategory) {
  const query = category ? `?category=${category}` : '';
  const result = await api<{ members: TeamMember[] }>(`/api/v1/communities/${communityId}/members${query}`);
  return result.members;
}

export async function createInvitation(communityId: string, role: 'resident' | 'responder', specialty: IssueCategory | null) {
  return api<{ invitationCode: string }>(`/api/v1/communities/${communityId}/invitations`, {
    method: 'POST',
    body: JSON.stringify({ role, specialty, expiresInHours: 72 }),
  });
}
