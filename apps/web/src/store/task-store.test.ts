import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Task, User } from '@/lib/types';
import {
  selectEditingTask,
  selectFilteredTasks,
  selectHasActiveFilters,
  useTaskStore,
} from './task-store';

const users: User[] = [
  { id: 'u1', name: 'Alice Martin', email: 'alice@kanban.dev', avatarColor: '#6366f1' },
  { id: 'u2', name: 'Bruno Diallo', email: 'bruno@kanban.dev', avatarColor: '#10b981' },
];

const tasks: Task[] = [
  {
    id: 't1',
    title: 'Écrire les tests',
    description: 'Couvrir le store',
    status: 'TODO',
    priority: 'HIGH',
    assignee: users[0],
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 't2',
    title: 'Préparer la démo',
    description: null,
    status: 'IN_PROGRESS',
    priority: 'MEDIUM',
    assignee: null,
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedAt: '2026-12-01T09:00:00.000Z',
  },
  {
    id: 't3',
    title: 'Tests end-to-end',
    description: null,
    status: 'DONE',
    priority: 'LOW',
    assignee: users[1],
    createdAt: '2026-12-01T08:00:00.000Z',
    updatedAt: '2026-12-01T08:00:00.000Z',
  },
];

const initialState = useTaskStore.getState();

function okResponse(body: unknown, status = 200) {
  return {
    ok: true,
    status,
    json: async () => body,
  } as Response;
}

function errorResponse(status: number, message: string) {
  return {
    ok: false,
    status,
    json: async () => ({ message }),
  } as Response;
}

describe('useTaskStore', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    useTaskStore.setState(initialState, true);
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  it('fetchTasks loads the tasks once and stores them', async () => {
    fetchMock.mockResolvedValue(okResponse(tasks));

    await useTaskStore.getState().fetchTasks();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/tasks'),
      expect.objectContaining({ cache: 'no-store' }),
    );
    expect(useTaskStore.getState().tasks).toHaveLength(3);
    expect(useTaskStore.getState().hasLoaded).toBe(true);
    expect(useTaskStore.getState().isLoading).toBe(false);
  });

  it('fetchInitialData loads tasks and users in parallel', async () => {
    fetchMock.mockImplementation((url: string) =>
      Promise.resolve(okResponse(url.endsWith('/users') ? users : tasks)),
    );

    await useTaskStore.getState().fetchInitialData();

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(useTaskStore.getState().tasks).toHaveLength(3);
    expect(useTaskStore.getState().users).toHaveLength(2);
    expect(useTaskStore.getState().hasLoaded).toBe(true);
  });

  it('surfaces an initial load failure and still marks the board as loaded', async () => {
    fetchMock.mockRejectedValue(new Error('Network down'));

    await useTaskStore.getState().fetchInitialData();

    expect(useTaskStore.getState().isLoading).toBe(false);
    expect(useTaskStore.getState().hasLoaded).toBe(true);
    expect(useTaskStore.getState().error).toContain('Impossible de joindre l’API');
  });

  it('addTask POSTs the payload and prepends the created task', async () => {
    const created: Task = { ...tasks[0], id: 't4', title: 'Nouvelle tâche' };
    fetchMock.mockResolvedValue(okResponse(created, 201));

    const success = await useTaskStore.getState().addTask({ title: 'Nouvelle tâche' });

    expect(success).toBe(true);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/tasks'),
      expect.objectContaining({ method: 'POST' }),
    );
    expect(useTaskStore.getState().tasks[0].id).toBe('t4');
    expect(useTaskStore.getState().isFormOpen).toBe(false);
  });

  it('updateTask PATCHes the task and replaces it in the list', async () => {
    const updatedTask: Task = { ...tasks[0], title: 'Titre corrigé', priority: 'LOW' };
    useTaskStore.setState({ tasks, isFormOpen: true, editingTaskId: 't1' });
    fetchMock.mockResolvedValue(okResponse(updatedTask));

    const success = await useTaskStore.getState().updateTask('t1', {
      title: 'Titre corrigé',
      priority: 'LOW',
    });

    expect(success).toBe(true);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/tasks/t1'),
      expect.objectContaining({ method: 'PATCH' }),
    );
    expect(useTaskStore.getState().tasks.find((task) => task.id === 't1')?.title).toBe(
      'Titre corrigé',
    );
    expect(useTaskStore.getState().isFormOpen).toBe(false);
    expect(useTaskStore.getState().editingTaskId).toBeNull();
  });

  it('derives filtered tasks from filters without duplicating the list', () => {
    useTaskStore.setState({ tasks, users });

    useTaskStore.getState().setSearch('tests');
    expect(selectFilteredTasks(useTaskStore.getState()).map((task) => task.id)).toEqual([
      't1',
      't3',
    ]);

    useTaskStore.getState().setAssigneeFilter('u1');
    expect(selectFilteredTasks(useTaskStore.getState()).map((task) => task.id)).toEqual(['t1']);

    useTaskStore.getState().setSearch('');
    useTaskStore.getState().setAssigneeFilter('unassigned');
    expect(selectFilteredTasks(useTaskStore.getState()).map((task) => task.id)).toEqual(['t2']);

    // Le tableau source n'est pas modifié : le filtrage est dérivé, pas stocké en double.
    expect(useTaskStore.getState().tasks).toHaveLength(3);
  });

  it('exposes a selector for the active filters flag', () => {
    expect(selectHasActiveFilters(useTaskStore.getState())).toBe(false);

    useTaskStore.getState().setSearch('kanban');

    expect(selectHasActiveFilters(useTaskStore.getState())).toBe(true);
  });

  it('reads the edited task from the list instead of keeping a stale copy', async () => {
    useTaskStore.setState({ tasks });
    useTaskStore.getState().openEditForm(tasks[0]);
    fetchMock.mockResolvedValue(okResponse({ ...tasks[0], status: 'DONE' }));

    await useTaskStore.getState().moveTask('t1', 'DONE');

    expect(useTaskStore.getState().editingTaskId).toBe('t1');
    expect(selectEditingTask(useTaskStore.getState())?.status).toBe('DONE');
  });

  it('moveTask is optimistic and rolls back when the API rejects the update', async () => {
    useTaskStore.setState({ tasks });
    fetchMock.mockResolvedValue(errorResponse(500, 'Le serveur est indisponible.'));

    const promise = useTaskStore.getState().moveTask('t1', 'DONE');

    // La carte a bougé avant que la requête ne se termine.
    expect(useTaskStore.getState().tasks.find((task) => task.id === 't1')?.status).toBe('DONE');

    await promise;

    expect(useTaskStore.getState().tasks.find((task) => task.id === 't1')?.status).toBe('TODO');
    expect(useTaskStore.getState().error).toBe('Le serveur est indisponible.');
  });

  it('moveTask keeps the optimistic status when the API confirms it', async () => {
    useTaskStore.setState({ tasks });
    fetchMock.mockResolvedValue(okResponse({ ...tasks[0], status: 'IN_PROGRESS' }));

    await useTaskStore.getState().moveTask('t1', 'IN_PROGRESS');

    expect(useTaskStore.getState().tasks.find((task) => task.id === 't1')?.status).toBe(
      'IN_PROGRESS',
    );
    expect(useTaskStore.getState().error).toBeNull();
  });

  it('ignores a second status change while the first request is in flight', async () => {
    useTaskStore.setState({ tasks });

    let resolveRequest!: (response: Response) => void;
    fetchMock.mockReturnValue(
      new Promise<Response>((resolve) => {
        resolveRequest = resolve;
      }),
    );

    const firstMove = useTaskStore.getState().moveTask('t1', 'IN_PROGRESS');
    const secondMove = useTaskStore.getState().moveTask('t1', 'DONE');

    // Une seule requête est partie et l'état optimiste reste sur le premier choix.
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(useTaskStore.getState().tasks.find((task) => task.id === 't1')?.status).toBe(
      'IN_PROGRESS',
    );
    expect(useTaskStore.getState().pendingTaskIds).toEqual(['t1']);

    resolveRequest(okResponse({ ...tasks[0], status: 'IN_PROGRESS' }));
    await Promise.all([firstMove, secondMove]);

    expect(useTaskStore.getState().pendingTaskIds).toEqual([]);
    expect(useTaskStore.getState().tasks.find((task) => task.id === 't1')?.status).toBe(
      'IN_PROGRESS',
    );
  });

  it('assignTask updates the assignee optimistically and rolls back on failure', async () => {
    useTaskStore.setState({ tasks, users });
    fetchMock.mockResolvedValue(errorResponse(400, 'Assigné inconnu.'));

    const promise = useTaskStore.getState().assignTask('t2', 'u2');

    expect(useTaskStore.getState().tasks.find((task) => task.id === 't2')?.assignee?.id).toBe('u2');

    await promise;

    expect(useTaskStore.getState().tasks.find((task) => task.id === 't2')?.assignee).toBeNull();
    expect(useTaskStore.getState().error).toBe('Assigné inconnu.');
  });

  it('deleteTask removes the task immediately and restores it if the API fails', async () => {
    useTaskStore.setState({ tasks });
    fetchMock.mockResolvedValue(errorResponse(500, 'Suppression impossible.'));

    const promise = useTaskStore.getState().deleteTask('t2');

    expect(useTaskStore.getState().tasks.map((task) => task.id)).toEqual(['t1', 't3']);

    await promise;

    expect(useTaskStore.getState().tasks.map((task) => task.id)).toEqual(['t1', 't2', 't3']);
    expect(useTaskStore.getState().error).toBe('Suppression impossible.');
  });

  it('surfaces API validation messages returned as an array', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({ message: ['title must be shorter', 'priority is invalid'] }),
    } as Response);

    await useTaskStore.getState().addTask({ title: '' });

    expect(useTaskStore.getState().formError).toBe('title must be shorter. priority is invalid');
  });
});
