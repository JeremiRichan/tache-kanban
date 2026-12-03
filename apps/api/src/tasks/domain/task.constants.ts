import { TaskPriority, TaskStatus } from './task.enums';

/**
 * Source unique de vérité pour les valeurs par défaut et les limites métier.
 * Modifier une valeur ici la propage aux DTO, au service et à Swagger.
 */
export const DEFAULT_TASK_STATUS = TaskStatus.TODO;
export const DEFAULT_TASK_PRIORITY = TaskPriority.MEDIUM;

export const TASK_TITLE_MAX_LENGTH = 120;
export const TASK_DESCRIPTION_MAX_LENGTH = 1000;
