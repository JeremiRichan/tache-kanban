import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { TASK_TITLE_MAX_LENGTH } from '../domain/task.constants';
import { TaskStatus } from '../domain/task.enums';

export class QueryTasksDto {
  @ApiPropertyOptional({ enum: TaskStatus, description: 'Filtre les tâches par colonne.' })
  @IsOptional()
  @IsEnum(TaskStatus, { message: 'le statut doit être un statut de tâche valide' })
  status?: TaskStatus;

  @ApiPropertyOptional({ description: 'Filtre les tâches assignées à cet utilisateur.' })
  @IsOptional()
  @IsString({ message: 'assigneeId doit être une chaîne de caractères' })
  assigneeId?: string;

  @ApiPropertyOptional({
    type: Boolean,
    description: 'Ne retourne que les tâches non assignées. Incompatible avec assigneeId.',
  })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean({ message: 'unassigned doit être un booléen' })
  unassigned?: boolean;

  @ApiPropertyOptional({
    description: 'Recherche par titre (casse ignorée sur les caractères ASCII).',
  })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'la recherche doit être une chaîne de caractères' })
  @MaxLength(TASK_TITLE_MAX_LENGTH, {
    message: `la recherche ne doit pas dépasser ${TASK_TITLE_MAX_LENGTH} caractères`,
  })
  search?: string;
}
