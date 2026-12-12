// Provides the shared HTTP request helpers.
const baseUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await request(path, init);
  return response.status === 204 ? undefined as T : await response.json() as T;
}

export async function request(path: string, init: RequestInit = {}): Promise<Response> {
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    credentials: 'include',
    headers: { 'content-type': 'application/json', ...init.headers },
  });
  if (response.ok) return response;

  const payload = await response.json().catch(() => ({})) as { error?: { message?: string } };
  throw new Error(payload.error?.message ?? 'Something went wrong. Please try again.');
}
