import type { TaskPriority, TaskStatus } from './types';

export const STATUS_LABELS: Record<TaskStatus, string> = {
  TODO: 'À faire',
  IN_PROGRESS: 'En cours',
  DONE: 'Terminé',
};

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  LOW: 'Basse',
  MEDIUM: 'Moyenne',
  HIGH: 'Haute',
};

/** Classes Tailwind centralisées pour garder les cartes et le formulaire cohérents. */
export const PRIORITY_BADGE_CLASSES: Record<TaskPriority, string> = {
  LOW: 'bg-slate-100 text-slate-600 ring-slate-200',
  MEDIUM: 'bg-amber-50 text-amber-700 ring-amber-200',
  HIGH: 'bg-rose-50 text-rose-700 ring-rose-200',
};

export const STATUS_DOT_CLASSES: Record<TaskStatus, string> = {
  TODO: 'bg-slate-400',
  IN_PROGRESS: 'bg-amber-500',
  DONE: 'bg-emerald-500',
};

/** Reflète les valeurs par défaut et les limites de l'API (voir task.constants.ts). */
export const DEFAULT_TASK_STATUS: TaskStatus = 'TODO';
export const DEFAULT_TASK_PRIORITY: TaskPriority = 'MEDIUM';
export const TASK_TITLE_MAX_LENGTH = 120;
export const TASK_DESCRIPTION_MAX_LENGTH = 1000;

export const ALL_ASSIGNEES = 'all';
export const UNASSIGNED = 'unassigned';
