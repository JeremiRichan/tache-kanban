import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TaskPriority, TaskStatus } from '../domain/task.enums';
import { UserEntity } from '../../users/entities/user.entity';

export class TaskEntity {
  @ApiProperty({ example: 'clx1a2b3c4d5e6f7g8h9i0j' })
  id: string;

  @ApiProperty({ example: 'Documenter l’API avec Swagger' })
  title: string;

  @ApiPropertyOptional({ nullable: true, example: 'Exposer /docs et décrire les DTO.' })
  description: string | null;

  @ApiProperty({ enum: TaskStatus, example: TaskStatus.TODO })
  status: TaskStatus;

  @ApiProperty({ enum: TaskPriority, example: TaskPriority.MEDIUM })
  priority: TaskPriority;

  @ApiPropertyOptional({ nullable: true, type: () => UserEntity })
  assignee: UserEntity | null;

  @ApiProperty({ example: '2026-12-01T10:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2026-12-01T10:00:00.000Z' })
  updatedAt: Date;
}
