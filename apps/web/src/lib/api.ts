import type { CreateTaskInput, Task, UpdateTaskInput, User } from './types';

const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api').replace(/\/$/, '');

/** Garde l'interface réactive si l'API est injoignable ou trop lente. */
const REQUEST_TIMEOUT_MS = 15_000;

class ApiError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

function extractMessage(body: unknown, fallback: string): string {
  if (body && typeof body === 'object' && 'message' in body) {
    const { message } = body as { message: unknown };

    if (Array.isArray(message)) {
      return message.join('. ');
    }

    if (typeof message === 'string' && message.length > 0) {
      return message;
    }
  }

  return fallback;
}

function createTimeoutSignal(): AbortSignal | undefined {
  // AbortSignal.timeout existe dans les navigateurs modernes, pas dans tous les environnements de test.
  if (typeof AbortSignal === 'undefined' || typeof AbortSignal.timeout !== 'function') {
    return undefined;
  }

  return AbortSignal.timeout(REQUEST_TIMEOUT_MS);
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);

  if (init.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let response: Response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers,
      cache: 'no-store',
      signal: init.signal ?? createTimeoutSignal(),
    });
  } catch {
    throw new ApiError('Impossible de joindre l’API. Vérifiez qu’elle est démarrée.');
  }

  if (!response.ok) {
    let body: unknown = null;

    try {
      body = await response.json();
    } catch {
      // Corps d'erreur non JSON (proxy, crash...) : le message de repli est utilisé.
    }

    throw new ApiError(
      extractMessage(body, `La requête a échoué (HTTP ${response.status}).`),
      response.status,
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export const api = {
  getTasks: () => request<Task[]>('/tasks'),
  getUsers: () => request<User[]>('/users'),
  createTask: (input: CreateTaskInput) =>
    request<Task>('/tasks', { method: 'POST', body: JSON.stringify(input) }),
  updateTask: (id: string, input: UpdateTaskInput) =>
    request<Task>(`/tasks/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),
  deleteTask: (id: string) =>
    request<void>(`/tasks/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};
