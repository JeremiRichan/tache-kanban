import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Task, User } from '@/lib/types';
import { TaskCard } from './task-card';

const alice: User = {
  id: 'u1',
  name: 'Alice Martin',
  email: 'alice@kanban.dev',
  avatarColor: '#6366f1',
};

const task: Task = {
  id: 't1',
  title: 'Écrire les tests du store',
  description: 'Couvrir fetchTasks et le rollback optimiste.',
  status: 'TODO',
  priority: 'HIGH',
  assignee: alice,
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

function renderCard(overrides: Partial<Task> = {}) {
  const handlers = {
    onEdit: vi.fn(),
    onDelete: vi.fn(),
    onMove: vi.fn(),
    onAssign: vi.fn(),
  };

  const { unmount } = render(
    <TaskCard task={{ ...task, ...overrides }} users={[alice]} {...handlers} />,
  );

  return { ...handlers, unmount };
}

describe('TaskCard', () => {
  it('renders the title, priority badge, description and assignee initials', () => {
    renderCard();

    expect(screen.getByText('Écrire les tests du store')).toBeInTheDocument();
    expect(screen.getByText('Haute')).toBeInTheDocument();
    expect(screen.getByText(/Couvrir fetchTasks/)).toBeInTheDocument();
    expect(screen.getByTitle('Alice Martin')).toHaveTextContent('AM');
  });

  it('moves the task to the next column when the right arrow is clicked', async () => {
    const user = userEvent.setup();
    const { onMove } = renderCard();

    await user.click(screen.getByRole('button', { name: 'Déplacer vers En cours' }));

    expect(onMove).toHaveBeenCalledWith('t1', 'IN_PROGRESS');
  });

  it('only shows the arrows that make sense for the column', () => {
    const firstRender = renderCard({ status: 'TODO' });
    expect(screen.getByRole('button', { name: 'Déplacer vers En cours' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Déplacer vers Terminé' })).not.toBeInTheDocument();
    firstRender.unmount();

    renderCard({ status: 'DONE' });
    expect(screen.queryByRole('button', { name: 'Déplacer vers Terminé' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Déplacer vers En cours' })).toBeInTheDocument();
  });

  it('asks for confirmation before deleting', async () => {
    const user = userEvent.setup();
    const { onDelete } = renderCard();

    await user.click(
      screen.getByRole('button', { name: /Supprimer « Écrire les tests du store »/ }),
    );

    expect(onDelete).toHaveBeenCalledWith(expect.objectContaining({ id: 't1' }));
  });

  it('reassigns the task from the inline select', async () => {
    const user = userEvent.setup();
    const { onAssign } = renderCard();

    await user.selectOptions(
      screen.getByRole('combobox', { name: /Assigner « Écrire les tests du store »/ }),
      '',
    );

    expect(onAssign).toHaveBeenCalledWith('t1', null);
  });
});
