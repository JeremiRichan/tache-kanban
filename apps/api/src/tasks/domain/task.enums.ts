/**
 * Enums du domaine, partagés entre les DTO et la couche de persistance.
 * SQLite ne possède pas de type enum natif : ces valeurs sont stockées sous
 * forme de chaînes et contrôlées par class-validator aux frontières de l'API.
 */
export enum TaskStatus {
  TODO = 'TODO',
  IN_PROGRESS = 'IN_PROGRESS',
  DONE = 'DONE',
}

export enum TaskPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
}

export const TASK_STATUSES = Object.values(TaskStatus);
export const TASK_PRIORITIES = Object.values(TaskPriority);
