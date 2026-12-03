import { PartialType } from '@nestjs/swagger';
import { CreateTaskDto } from './create-task.dto';

/** Tous les champs sont optionnels ; `assigneeId: null` désassigne explicitement la tâche. */
export class UpdateTaskDto extends PartialType(CreateTaskDto) {}
