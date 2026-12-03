/**
 * Enums du domaine, réexportés depuis Prisma : le schéma PostgreSQL est la
 * source unique de vérité et les DTO réutilisent ces valeurs telles quelles.
 */
import { TaskPriority, TaskStatus } from '@prisma/client';

export { TaskPriority, TaskStatus };

export const TASK_STATUSES = Object.values(TaskStatus);
export const TASK_PRIORITIES = Object.values(TaskPriority);
