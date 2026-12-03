import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { User } from '@/lib/types';
import { TaskFormModal } from './task-form-modal';

const users: User[] = [
  { id: 'u1', name: 'Alice Martin', email: 'alice@kanban.dev', avatarColor: '#6366f1' },
  { id: 'u2', name: 'Bruno Diallo', email: 'bruno@kanban.dev', avatarColor: '#10b981' },
];

function renderModal(onSubmit = vi.fn().mockResolvedValue(true)) {
  render(
    <TaskFormModal
      open
      task={null}
      users={users}
      isSaving={false}
      error={null}
      onClose={vi.fn()}
      onSubmit={onSubmit}
    />,
  );

  return onSubmit;
}

describe('TaskFormModal', () => {
  it('blocks submission and shows a validation error when the title is empty', async () => {
    const user = userEvent.setup();
    const onSubmit = renderModal();

    await user.click(screen.getByRole('button', { name: 'Créer la tâche' }));

    expect(screen.getByText('Le titre est obligatoire.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits a trimmed payload with the selected priority, column and assignee', async () => {
    const user = userEvent.setup();
    const onSubmit = renderModal();

    await user.type(screen.getByLabelText(/Titre/), '  Préparer la démo  ');
    await user.selectOptions(screen.getByLabelText('Priorité'), 'HIGH');
    await user.selectOptions(screen.getByLabelText('Colonne'), 'IN_PROGRESS');
    await user.selectOptions(screen.getByLabelText('Assigné à'), 'u2');
    await user.click(screen.getByRole('button', { name: 'Créer la tâche' }));

    expect(onSubmit).toHaveBeenCalledWith({
      title: 'Préparer la démo',
      description: null,
      priority: 'HIGH',
      status: 'IN_PROGRESS',
      assigneeId: 'u2',
    });
  });

  it('shows the API error above the actions when saving fails', () => {
    render(
      <TaskFormModal
        open
        task={null}
        users={users}
        isSaving={false}
        error="Le serveur est indisponible."
        onClose={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Le serveur est indisponible.');
  });
});
