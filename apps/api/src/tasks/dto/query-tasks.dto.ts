import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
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
  @IsNotEmpty({ message: 'assigneeId ne peut pas être vide' })
  assigneeId?: string;

  @ApiPropertyOptional({
    type: Boolean,
    description: 'Ne retourne que les tâches non assignées. Incompatible avec assigneeId.',
  })
  @IsOptional()
  // Ne convertit que les valeurs explicitement valides ; une valeur arbitraire
  // reste une chaîne et est rejetée par @IsBoolean (400 lisible).
  @Transform(({ value }) => {
    if (value === true || value === 'true') {
      return true;
    }

    if (value === false || value === 'false') {
      return false;
    }

    return value;
  })
  @IsBoolean({ message: 'unassigned doit valoir true ou false' })
  unassigned?: boolean;

  @ApiPropertyOptional({
    description: 'Recherche par titre (insensible à la casse).',
  })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'la recherche doit être une chaîne de caractères' })
  @MaxLength(TASK_TITLE_MAX_LENGTH, {
    message: `la recherche ne doit pas dépasser ${TASK_TITLE_MAX_LENGTH} caractères`,
  })
  search?: string;
}
