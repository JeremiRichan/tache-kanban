import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { QueryTasksDto } from './dto/query-tasks.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { DEFAULT_TASK_PRIORITY, DEFAULT_TASK_STATUS } from './domain/task.constants';

/** Forme renvoyée aux clients : une tâche embarque toujours un sous-ensemble sûr de son assigné. */
const taskInclude = {
  assignee: {
    select: { id: true, name: true, email: true, avatarColor: true },
  },
} satisfies Prisma.TaskInclude;

type TaskWithAssignee = Prisma.TaskGetPayload<{ include: typeof taskInclude }>;

@Injectable()
export class TasksService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: QueryTasksDto): Promise<TaskWithAssignee[]> {
    if (query.unassigned && query.assigneeId) {
      throw new BadRequestException('assigneeId et unassigned ne peuvent pas être combinés');
    }

    const where: Prisma.TaskWhereInput = {};

    if (query.status) {
      where.status = query.status;
    }

    if (query.assigneeId) {
      where.assigneeId = query.assigneeId;
    }

    if (query.unassigned) {
      where.assigneeId = null;
    }

    if (query.search) {
      // PostgreSQL est sensible à la casse par défaut : on conserve la
      // recherche insensible à la casse attendue par l'interface.
      where.title = { contains: query.search, mode: 'insensitive' };
    }

    return this.prisma.task.findMany({
      where,
      include: taskInclude,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string): Promise<TaskWithAssignee> {
    const task = await this.prisma.task.findUnique({ where: { id }, include: taskInclude });

    if (!task) {
      throw new NotFoundException(`Tâche "${id}" introuvable`);
    }

    return task;
  }

  async create(dto: CreateTaskDto): Promise<TaskWithAssignee> {
    await this.assertAssigneeExists(dto.assigneeId);

    return this.prisma.task.create({
      data: {
        title: dto.title,
        description: dto.description ?? null,
        status: dto.status ?? DEFAULT_TASK_STATUS,
        priority: dto.priority ?? DEFAULT_TASK_PRIORITY,
        assigneeId: dto.assigneeId ?? null,
      },
      include: taskInclude,
    });
  }

  async update(id: string, dto: UpdateTaskDto): Promise<TaskWithAssignee> {
    await this.assertTaskExists(id);

    // `undefined` signifie « ne pas modifier » ; `null` désassigne explicitement la tâche.
    if (dto.assigneeId !== undefined) {
      await this.assertAssigneeExists(dto.assigneeId);
    }

    return this.prisma.task
      .update({
        where: { id },
        data: {
          title: dto.title,
          description: dto.description,
          status: dto.status,
          priority: dto.priority,
          assigneeId: dto.assigneeId,
        },
        include: taskInclude,
      })
      .catch((error: unknown) => {
        // La tâche peut avoir été supprimée entre la vérification et l'écriture.
        if (this.isRecordNotFound(error)) {
          throw new NotFoundException(`Tâche "${id}" introuvable`);
        }

        throw error;
      });
  }

  async remove(id: string): Promise<void> {
    await this.assertTaskExists(id);

    await this.prisma.task.delete({ where: { id } }).catch((error: unknown) => {
      if (this.isRecordNotFound(error)) {
        throw new NotFoundException(`Tâche "${id}" introuvable`);
      }

      throw error;
    });
  }

  private async assertTaskExists(id: string): Promise<void> {
    const task = await this.prisma.task.findUnique({ where: { id }, select: { id: true } });

    if (!task) {
      throw new NotFoundException(`Tâche "${id}" introuvable`);
    }
  }

  private isRecordNotFound(error: unknown): boolean {
    return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025';
  }

  private async assertAssigneeExists(assigneeId?: string | null): Promise<void> {
    if (!assigneeId) {
      return;
    }

    const user = await this.prisma.user.findUnique({
      where: { id: assigneeId },
      select: { id: true },
    });

    if (!user) {
      throw new BadRequestException(`Assigné inconnu : "${assigneeId}"`);
    }
  }
}
