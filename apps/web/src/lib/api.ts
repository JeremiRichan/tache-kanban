import type { CreateTaskInput, Task, UpdateTaskInput, User } from './types';

const DEFAULT_API_URL = 'http://localhost:3001/api';

/**
 * Accepte l'URL avec ou sans `/api` et sans se soucier du slash final :
 * `https://kanban-api.onrender.com` et `https://kanban-api.onrender.com/api/`
 * donnent la même base. Une variable mal recopiée ne casse donc pas la démo.
 */
export function resolveApiUrl(rawUrl: string | undefined): string {
  const baseUrl = (rawUrl?.trim() || DEFAULT_API_URL).replace(/\/+$/, '');

  return baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;
}

const API_URL = resolveApiUrl(process.env.NEXT_PUBLIC_API_URL);

/**
 * Garde l'interface réactive si l'API ne répond jamais. Le délai est large car
 * un hébergement gratuit (Render) met l'API en veille : le premier appel la
 * réveille et peut prendre jusqu'à une minute. Une API arrêtée échoue, elle,
 * immédiatement (connexion refusée), sans attendre ce délai.
 */
const REQUEST_TIMEOUT_MS = 60_000;

class ApiError extends Error {
  constructor(message: string) {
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

    throw new ApiError(extractMessage(body, `La requête a échoué (HTTP ${response.status}).`));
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
