const baseUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

export type Role = 'resident' | 'coordinator' | 'responder';
export type IssueStatus = 'submitted' | 'acknowledged' | 'in_progress' | 'needs_info' | 'resolved';
export interface Community { id: string; name: string; type: string; role: Role; }
export interface User { id: string; email: string; }
export interface IssueEvent { id: string; type: string; message: string | null; oldStatus: IssueStatus | null; newStatus: IssueStatus | null; createdAt: string; actorRole: Role | null; }
export interface Issue { id: string; communityId: string; category: string; title: string; description: string; location: string; language: string; status: IssueStatus; assignedResponderMembershipId: string | null; createdAt: string; updatedAt: string; events?: IssueEvent[]; }
export interface TeamMember { id: string; role: Role; label: string; }

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    credentials: 'include',
    headers: { 'content-type': 'application/json', ...init.headers },
  });
  if (response.status === 204) return undefined as T;
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = payload as { error?: { message?: string; code?: string } };
    throw new Error(error.error?.message ?? 'Something went wrong. Please try again.');
  }
  return payload as T;
}

export const statusLabel: Record<IssueStatus, string> = {
  submitted: 'Submitted', acknowledged: 'Acknowledged', in_progress: 'In progress', needs_info: 'Needs info', resolved: 'Resolved',
};
