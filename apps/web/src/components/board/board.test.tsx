import { act, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '@/lib/api';
import type { Task, User } from '@/lib/types';
import { useTaskStore } from '@/store/task-store';
import { Board } from './board';

vi.mock('@/lib/api', () => ({
  api: {
    getTasks: vi.fn(),
    getUsers: vi.fn(),
    createTask: vi.fn(),
    updateTask: vi.fn(),
    deleteTask: vi.fn(),
  },
}));

const initialState = useTaskStore.getState();

describe('Board', () => {
  beforeEach(() => {
    useTaskStore.setState(initialState, true);
    vi.mocked(api.getTasks).mockReset();
    vi.mocked(api.getUsers).mockReset();
  });

  it('shows the loading skeleton, then the global empty state', async () => {
    let resolveTasks!: (tasks: Task[]) => void;
    let resolveUsers!: (users: User[]) => void;

    vi.mocked(api.getTasks).mockReturnValue(
      new Promise<Task[]>((resolve) => {
        resolveTasks = resolve;
      }),
    );
    vi.mocked(api.getUsers).mockReturnValue(
      new Promise<User[]>((resolve) => {
        resolveUsers = resolve;
      }),
    );

    render(<Board />);

    expect(screen.getByLabelText('Chargement du tableau')).toBeInTheDocument();

    await act(async () => {
      resolveTasks([]);
      resolveUsers([]);
    });

    expect(screen.getByText('Aucune tâche pour le moment')).toBeInTheDocument();
    expect(screen.queryByLabelText('Chargement du tableau')).not.toBeInTheDocument();
  });

  it('shows a retryable error banner when the initial load fails', async () => {
    vi.mocked(api.getTasks).mockRejectedValue(new Error('API indisponible'));
    vi.mocked(api.getUsers).mockResolvedValue([]);

    render(<Board />);

    expect(await screen.findByRole('alert')).toHaveTextContent('API indisponible');
    expect(screen.getByRole('button', { name: 'Réessayer' })).toBeInTheDocument();
  });
});
