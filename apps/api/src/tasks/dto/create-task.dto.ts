import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, IsNotEmpty, IsOptional, IsString, Length, MaxLength } from 'class-validator';
import {
  DEFAULT_TASK_PRIORITY,
  DEFAULT_TASK_STATUS,
  TASK_DESCRIPTION_MAX_LENGTH,
  TASK_TITLE_MAX_LENGTH,
} from '../domain/task.constants';
import { TASK_PRIORITIES, TASK_STATUSES, TaskPriority, TaskStatus } from '../domain/task.enums';

export class CreateTaskDto {
  @ApiProperty({
    example: 'Mettre en place le monorepo',
    minLength: 1,
    maxLength: TASK_TITLE_MAX_LENGTH,
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'le titre doit être une chaîne de caractères' })
  @Length(1, TASK_TITLE_MAX_LENGTH, {
    message: `le titre doit contenir entre 1 et ${TASK_TITLE_MAX_LENGTH} caractères`,
  })
  title: string;

  @ApiPropertyOptional({
    example: 'Créer la structure apps/api et apps/web.',
    maxLength: TASK_DESCRIPTION_MAX_LENGTH,
    nullable: true,
  })
  @IsOptional()
  @IsString({ message: 'la description doit être une chaîne de caractères' })
  @MaxLength(TASK_DESCRIPTION_MAX_LENGTH, {
    message: `la description ne doit pas dépasser ${TASK_DESCRIPTION_MAX_LENGTH} caractères`,
  })
  description?: string | null;

  @ApiPropertyOptional({ enum: TaskStatus, default: DEFAULT_TASK_STATUS })
  @IsOptional()
  @IsEnum(TaskStatus, {
    message: `le statut doit être l'une des valeurs : ${TASK_STATUSES.join(', ')}`,
  })
  status?: TaskStatus;

  @ApiPropertyOptional({ enum: TaskPriority, default: DEFAULT_TASK_PRIORITY })
  @IsOptional()
  @IsEnum(TaskPriority, {
    message: `la priorité doit être l'une des valeurs : ${TASK_PRIORITIES.join(', ')}`,
  })
  priority?: TaskPriority;

  @ApiPropertyOptional({
    example: 'clx1a2b3c4d5e6f7g8h9i0j',
    nullable: true,
    description: 'Identifiant de l’utilisateur assigné, ou null si personne.',
  })
  @IsOptional()
  @IsString({ message: 'assigneeId doit être une chaîne de caractères ou null' })
  @IsNotEmpty({ message: 'assigneeId ne peut pas être vide' })
  assigneeId?: string | null;
}
