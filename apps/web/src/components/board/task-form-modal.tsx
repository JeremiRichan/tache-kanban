'use client';

import { useEffect, useState, type FormEvent } from 'react';
import {
  DEFAULT_TASK_PRIORITY,
  DEFAULT_TASK_STATUS,
  PRIORITY_LABELS,
  STATUS_LABELS,
  TASK_DESCRIPTION_MAX_LENGTH,
  TASK_TITLE_MAX_LENGTH,
} from '@/lib/constants';
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  type CreateTaskInput,
  type Task,
  type TaskPriority,
  type TaskStatus,
  type User,
} from '@/lib/types';
import { Modal } from '../ui/modal';

interface TaskFormModalProps {
  open: boolean;
  task: Task | null;
  users: User[];
  isSaving: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (input: CreateTaskInput) => Promise<boolean>;
}

interface FormErrors {
  title?: string;
  description?: string;
}

const fieldClass =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-50';

export function TaskFormModal({
  open,
  task,
  users,
  isSaving,
  error,
  onClose,
  onSubmit,
}: TaskFormModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>(DEFAULT_TASK_PRIORITY);
  const [status, setStatus] = useState<TaskStatus>(DEFAULT_TASK_STATUS);
  const [assigneeId, setAssigneeId] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});

  // Réinitialise le formulaire à chaque ouverture (création ou modification).
  useEffect(() => {
    if (!open) {
      return;
    }

    setTitle(task?.title ?? '');
    setDescription(task?.description ?? '');
    setPriority(task?.priority ?? DEFAULT_TASK_PRIORITY);
    setStatus(task?.status ?? DEFAULT_TASK_STATUS);
    setAssigneeId(task?.assignee?.id ?? '');
    setErrors({});
  }, [open, task]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedTitle = title.trim();
    const trimmedDescription = description.trim();
    const nextErrors: FormErrors = {};

    if (!trimmedTitle) {
      nextErrors.title = 'Le titre est obligatoire.';
    } else if (trimmedTitle.length > TASK_TITLE_MAX_LENGTH) {
      nextErrors.title = `Le titre ne doit pas dépasser ${TASK_TITLE_MAX_LENGTH} caractères.`;
    }

    if (trimmedDescription.length > TASK_DESCRIPTION_MAX_LENGTH) {
      nextErrors.description = `La description ne doit pas dépasser ${TASK_DESCRIPTION_MAX_LENGTH} caractères.`;
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    await onSubmit({
      title: trimmedTitle,
      description: trimmedDescription || null,
      priority,
      status,
      assigneeId: assigneeId || null,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={task ? 'Modifier la tâche' : 'Nouvelle tâche'}
      titleId="task-form-title"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor="task-title" className="mb-1 block text-sm font-medium text-slate-700">
            Titre <span className="text-rose-500">*</span>
          </label>
          <input
            id="task-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Ex. Préparer la démo"
            maxLength={TASK_TITLE_MAX_LENGTH}
            autoFocus
            disabled={isSaving}
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? 'task-title-error' : undefined}
            className={fieldClass}
          />
          {errors.title && (
            <p id="task-title-error" role="alert" className="mt-1 text-xs text-rose-600">
              {errors.title}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="task-description"
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            Description
          </label>
          <textarea
            id="task-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Quelques détails utiles pour l’équipe…"
            rows={3}
            maxLength={TASK_DESCRIPTION_MAX_LENGTH}
            disabled={isSaving}
            aria-invalid={Boolean(errors.description)}
            aria-describedby={errors.description ? 'task-description-error' : undefined}
            className={`${fieldClass} resize-none`}
          />
          {errors.description && (
            <p id="task-description-error" role="alert" className="mt-1 text-xs text-rose-600">
              {errors.description}
            </p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="task-priority"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              Priorité
            </label>
            <select
              id="task-priority"
              value={priority}
              onChange={(event) => setPriority(event.target.value as TaskPriority)}
              disabled={isSaving}
              className={fieldClass}
            >
              {TASK_PRIORITIES.map((value) => (
                <option key={value} value={value}>
                  {PRIORITY_LABELS[value]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="task-status" className="mb-1 block text-sm font-medium text-slate-700">
              Colonne
            </label>
            <select
              id="task-status"
              value={status}
              onChange={(event) => setStatus(event.target.value as TaskStatus)}
              disabled={isSaving}
              className={fieldClass}
            >
              {TASK_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {STATUS_LABELS[value]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="task-assignee" className="mb-1 block text-sm font-medium text-slate-700">
            Assigné à
          </label>
          <select
            id="task-assignee"
            value={assigneeId}
            onChange={(event) => setAssigneeId(event.target.value)}
            disabled={isSaving}
            className={fieldClass}
          >
            <option value="">Personne</option>
            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name}
              </option>
            ))}
          </select>
        </div>

        {error && (
          <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSaving ? 'Enregistrement…' : task ? 'Enregistrer' : 'Créer la tâche'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
