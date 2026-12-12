// Provides the shared HTTP request helpers.
const baseUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

// Means the request did not reach the server or its answer did not arrive in time.
export class ConnectionError extends Error {
  constructor(readonly timedOut: boolean) {
    super('The connection is slow or lost. Please try again.');
  }
}

const longestWaitMs = 20_000;
// Gives a phone time to change networks.
const retryAfterMs = 700;

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await request(path, init);
  return response.status === 204 ? undefined as T : await response.json() as T;
}

// Repeats a lost request once. Use it only for requests that save nothing.
export async function repeatIfLost<T>(send: () => Promise<T>): Promise<T> {
  try {
    return await send();
  } catch (cause) {
    if (!(cause instanceof ConnectionError) || cause.timedOut) throw cause;
    await new Promise((resolve) => setTimeout(resolve, retryAfterMs));
    return send();
  }
}

export async function request(path: string, init: RequestInit = {}): Promise<Response> {
  const response = await fetch(`${baseUrl}${path}`, {
    signal: AbortSignal.timeout(longestWaitMs),
    ...init,
    credentials: 'include',
    headers: { 'content-type': 'application/json', ...init.headers },
  }).catch((cause: unknown) => {
    throw new ConnectionError(cause instanceof DOMException && cause.name === 'TimeoutError');
  });
  if (response.ok) return response;

  const payload = await response.json().catch(() => ({})) as { error?: { message?: string } };
  throw new Error(payload.error?.message ?? 'Something went wrong. Please try again.');
}
