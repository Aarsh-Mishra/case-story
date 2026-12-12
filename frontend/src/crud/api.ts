// Provides the shared HTTP request helpers.
const baseUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

// Means the request did not reach the server or its answer did not arrive in time.
export class ConnectionError extends Error {}

const longestWaitMs = 20_000;

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await request(path, init);
  return response.status === 204 ? undefined as T : await response.json() as T;
}

export async function request(path: string, init: RequestInit = {}): Promise<Response> {
  const response = await fetch(`${baseUrl}${path}`, {
    signal: AbortSignal.timeout(longestWaitMs),
    ...init,
    credentials: 'include',
    headers: { 'content-type': 'application/json', ...init.headers },
  }).catch(() => {
    throw new ConnectionError('The connection is slow or lost. Please try again.');
  });
  if (response.ok) return response;

  const payload = await response.json().catch(() => ({})) as { error?: { message?: string } };
  throw new Error(payload.error?.message ?? 'Something went wrong. Please try again.');
}
