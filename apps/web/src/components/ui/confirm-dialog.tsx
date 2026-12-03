'use client';

import type { Task } from '@/lib/types';
import { Modal } from './modal';

interface ConfirmDialogProps {
  task: Task | null;
  onCancel: () => void;
  onConfirm: (id: string) => void;
}

export function ConfirmDialog({ task, onCancel, onConfirm }: ConfirmDialogProps) {
  return (
    <Modal
      open={task !== null}
      onClose={onCancel}
      title="Supprimer la tâche ?"
      titleId="delete-task-title"
      panelClassName="max-w-md"
    >
      <p className="text-sm text-slate-600">
        La tâche <span className="font-medium text-slate-900">« {task?.title} »</span> sera
        définitivement supprimée. Cette action est irréversible.
      </p>

      <div className="mt-6 flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
        >
          Annuler
        </button>
        <button
          type="button"
          onClick={() => task && onConfirm(task.id)}
          className="rounded-lg bg-rose-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700"
        >
          Supprimer
        </button>
      </div>
    </Modal>
  );
}
