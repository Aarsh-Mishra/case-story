// Contains HTTP requests for account sessions.
import { api } from './api';
import type { CommunityMembership, User } from '../models';

export interface Session {
  user: User;
  memberships: CommunityMembership[];
}

export async function getSession() {
  return api<Session>('/api/v1/auth/me');
}

export async function signIn(email: string, password: string) {
  return api<{ user: User }>('/api/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export async function signUp(email: string, password: string) {
  return api<{ user: User }>('/api/v1/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export async function signOut() {
  return api('/api/v1/auth/logout', { method: 'POST' });
}
