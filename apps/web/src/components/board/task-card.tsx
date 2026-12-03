'use client';

import { STATUS_LABELS } from '@/lib/constants';
import { TASK_STATUSES, type Task, type TaskStatus, type User } from '@/lib/types';
import { Avatar } from '../ui/avatar';
import { PriorityBadge } from '../ui/priority-badge';
import { ArrowLeftIcon, ArrowRightIcon, PencilIcon, TrashIcon } from '../ui/icons';

interface TaskCardProps {
  task: Task;
  users: User[];
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onMove: (id: string, status: TaskStatus) => void;
  onAssign: (id: string, assigneeId: string | null) => void;
}

const iconButtonClass =
  'flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400';

export function TaskCard({ task, users, onEdit, onDelete, onMove, onAssign }: TaskCardProps) {
  const statusIndex = TASK_STATUSES.indexOf(task.status);
  const previousStatus: TaskStatus | undefined = TASK_STATUSES[statusIndex - 1];
  const nextStatus: TaskStatus | undefined = TASK_STATUSES[statusIndex + 1];

  return (
    <article className="group rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={() => onEdit(task)}
          className="text-left text-sm font-semibold text-slate-800 transition hover:text-indigo-600"
          aria-label={`Ouvrir « ${task.title} »`}
        >
          {task.title}
        </button>
        <PriorityBadge priority={task.priority} />
      </div>

      {task.description && (
        <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-slate-500">{task.description}</p>
      )}

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
        <div className="flex min-w-0 items-center gap-1.5">
          {task.assignee ? (
            <Avatar user={task.assignee} />
          ) : (
            <span
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-dashed border-slate-300 text-[10px] text-slate-400"
              aria-hidden="true"
            >
              ?
            </span>
          )}

          <select
            value={task.assignee?.id ?? ''}
            onChange={(event) => onAssign(task.id, event.target.value || null)}
            aria-label={`Assigner « ${task.title} »`}
            className="max-w-[7.5rem] truncate rounded-md bg-transparent py-1 text-xs text-slate-600 outline-none transition hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-indigo-400"
          >
            <option value="">Non assigné</option>
            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          {previousStatus && (
            <button
              type="button"
              onClick={() => onMove(task.id, previousStatus)}
              aria-label={`Déplacer vers ${STATUS_LABELS[previousStatus]}`}
              className={iconButtonClass}
            >
              <ArrowLeftIcon className="h-4 w-4" />
            </button>
          )}

          {nextStatus && (
            <button
              type="button"
              onClick={() => onMove(task.id, nextStatus)}
              aria-label={`Déplacer vers ${STATUS_LABELS[nextStatus]}`}
              className={iconButtonClass}
            >
              <ArrowRightIcon className="h-4 w-4" />
            </button>
          )}

          <button
            type="button"
            onClick={() => onEdit(task)}
            aria-label={`Modifier « ${task.title} »`}
            className={iconButtonClass}
          >
            <PencilIcon className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => onDelete(task)}
            aria-label={`Supprimer « ${task.title} »`}
            className="flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
          >
            <TrashIcon className="h-4 w-4" />
          </button>
        </div>
      </div>
    </article>
  );
}
