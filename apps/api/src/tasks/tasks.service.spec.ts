import { Test } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { TaskPriority, TaskStatus } from './domain/task.enums';
import { TasksService } from './tasks.service';

type PrismaMock = {
  task: {
    findMany: jest.Mock;
    findUnique: jest.Mock;
    create: jest.Mock;
    update: jest.Mock;
    delete: jest.Mock;
  };
  user: { findUnique: jest.Mock };
};

const buildPrismaMock = (): PrismaMock => ({
  task: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  user: { findUnique: jest.fn() },
});

describe('TasksService', () => {
  let service: TasksService;
  let prisma: PrismaMock;

  beforeEach(async () => {
    prisma = buildPrismaMock();
    const moduleRef = await Test.createTestingModule({
      providers: [TasksService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = moduleRef.get(TasksService);
  });

  describe('create', () => {
    it('applies TODO status, MEDIUM priority and no assignee by default', async () => {
      prisma.task.create.mockResolvedValue({ id: 'task-1' });

      await service.create({ title: 'Write tests' });

      expect(prisma.task.create).toHaveBeenCalledWith({
        data: {
          title: 'Write tests',
          description: null,
          status: TaskStatus.TODO,
          priority: TaskPriority.MEDIUM,
          assigneeId: null,
        },
        include: expect.any(Object),
      });
    });

    it('rejects a task assigned to an unknown user with a 400', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.create({ title: 'Ghost task', assigneeId: 'missing' })).rejects.toThrow(
        BadRequestException,
      );
      expect(prisma.task.create).not.toHaveBeenCalled();
    });

    it('keeps the requested status, priority and assignee when valid', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 'user-1' });
      prisma.task.create.mockResolvedValue({ id: 'task-2' });

      await service.create({
        title: 'Ship it',
        status: TaskStatus.IN_PROGRESS,
        priority: TaskPriority.HIGH,
        assigneeId: 'user-1',
      });

      expect(prisma.task.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            status: TaskStatus.IN_PROGRESS,
            priority: TaskPriority.HIGH,
            assigneeId: 'user-1',
          }),
        }),
      );
    });
  });

  describe('findAll', () => {
    it('combines status, assignee and title filters in a single query', async () => {
      prisma.task.findMany.mockResolvedValue([]);

      await service.findAll({
        status: TaskStatus.TODO,
        assigneeId: 'user-1',
        search: 'api',
      });

      expect(prisma.task.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            status: TaskStatus.TODO,
            assigneeId: 'user-1',
            title: { contains: 'api', mode: 'insensitive' },
          },
        }),
      );
    });

    it('maps the unassigned filter to a null assigneeId', async () => {
      prisma.task.findMany.mockResolvedValue([]);

      await service.findAll({ unassigned: true });

      expect(prisma.task.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { assigneeId: null } }),
      );
    });

    it('refuses contradictory assigneeId + unassigned filters', async () => {
      await expect(service.findAll({ assigneeId: 'user-1', unassigned: true })).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('update', () => {
    it('throws a 404 when the task does not exist', async () => {
      prisma.task.findUnique.mockResolvedValue(null);

      await expect(service.update('missing', { title: 'Nope' })).rejects.toThrow(NotFoundException);
      expect(prisma.task.update).not.toHaveBeenCalled();
    });

    it('allows unassigning a task by sending assigneeId: null', async () => {
      prisma.task.findUnique.mockResolvedValue({ id: 'task-1' });
      prisma.task.update.mockResolvedValue({ id: 'task-1' });

      await service.update('task-1', { assigneeId: null });

      expect(prisma.user.findUnique).not.toHaveBeenCalled();
      expect(prisma.task.update).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 'task-1' }, data: { assigneeId: null } }),
      );
    });

    it('moves a task between columns via the status field', async () => {
      prisma.task.findUnique.mockResolvedValue({ id: 'task-1' });
      prisma.task.update.mockResolvedValue({ id: 'task-1' });

      await service.update('task-1', { status: TaskStatus.DONE });

      expect(prisma.task.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ status: TaskStatus.DONE }) }),
      );
    });

    it('maps a concurrent deletion (P2025) to a 404', async () => {
      prisma.task.findUnique.mockResolvedValue({ id: 'task-1' });
      prisma.task.update.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError('Record not found', {
          code: 'P2025',
          clientVersion: '6.19.3',
        }),
      );

      await expect(service.update('task-1', { title: 'Concurrent' })).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('remove', () => {
    it('throws a 404 instead of deleting an unknown task', async () => {
      prisma.task.findUnique.mockResolvedValue(null);

      await expect(service.remove('missing')).rejects.toThrow(NotFoundException);
      expect(prisma.task.delete).not.toHaveBeenCalled();
    });

    it('deletes an existing task', async () => {
      prisma.task.findUnique.mockResolvedValue({ id: 'task-1' });
      prisma.task.delete.mockResolvedValue({ id: 'task-1' });

      await service.remove('task-1');

      expect(prisma.task.delete).toHaveBeenCalledWith({ where: { id: 'task-1' } });
    });

    it('maps a concurrent deletion (P2025) to a 404', async () => {
      prisma.task.findUnique.mockResolvedValue({ id: 'task-1' });
      prisma.task.delete.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError('Record not found', {
          code: 'P2025',
          clientVersion: '6.19.3',
        }),
      );

      await expect(service.remove('task-1')).rejects.toThrow(NotFoundException);
    });
  });
});
