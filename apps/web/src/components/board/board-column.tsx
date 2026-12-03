'use client';

import { STATUS_DOT_CLASSES, STATUS_LABELS } from '@/lib/constants';
import type { Task, TaskStatus, User } from '@/lib/types';
import { TaskCard } from './task-card';

interface BoardColumnProps {
  status: TaskStatus;
  tasks: Task[];
  users: User[];
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onMove: (id: string, status: TaskStatus) => void;
  onAssign: (id: string, assigneeId: string | null) => void;
}

export function BoardColumn({
  status,
  tasks,
  users,
  onEdit,
  onDelete,
  onMove,
  onAssign,
}: BoardColumnProps) {
  const headingId = `column-${status}`;

  return (
    <section
      aria-labelledby={headingId}
      className="flex min-h-[16rem] flex-col rounded-2xl bg-slate-100/70 p-3"
    >
      <header className="flex items-center justify-between px-1 pb-3">
        <h2 id={headingId} className="flex items-center gap-2 text-sm font-semibold text-slate-700">
          <span
            className={`h-2 w-2 rounded-full ${STATUS_DOT_CLASSES[status]}`}
            aria-hidden="true"
          />
          {STATUS_LABELS[status]}
        </h2>
        <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-slate-500 ring-1 ring-slate-200">
          {tasks.length}
          <span className="sr-only"> tâche{tasks.length > 1 ? 's' : ''}</span>
        </span>
      </header>

      <div className="flex flex-1 flex-col gap-3">
        {tasks.length === 0 ? (
          <p className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-slate-300 px-4 py-8 text-center text-xs text-slate-400">
            Aucune tâche dans cette colonne
          </p>
        ) : (
          tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              users={users}
              onEdit={onEdit}
              onDelete={onDelete}
              onMove={onMove}
              onAssign={onAssign}
            />
          ))
        )}
      </div>
    </section>
  );
}
