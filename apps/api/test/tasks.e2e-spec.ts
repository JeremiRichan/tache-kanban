import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Kanban API (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let aliceId: string;
  let brunoId: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();

    prisma = app.get(PrismaService);
    await prisma.task.deleteMany();
    await prisma.user.deleteMany();

    const alice = await prisma.user.create({
      data: { name: 'Alice Martin', email: 'alice@e2e.dev', avatarColor: '#6366f1' },
    });
    const bruno = await prisma.user.create({
      data: { name: 'Bruno Diallo', email: 'bruno@e2e.dev', avatarColor: '#10b981' },
    });
    aliceId = alice.id;
    brunoId = bruno.id;
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/users returns the team members seeded for the test', async () => {
    const response = await request(app.getHttpServer()).get('/api/users').expect(200);

    expect(response.body).toHaveLength(2);
    expect(response.body[0]).toEqual(
      expect.objectContaining({ id: expect.any(String), name: expect.any(String) }),
    );
  });

  it('GET /api/users/:id returns a member or a readable 404', async () => {
    const response = await request(app.getHttpServer()).get(`/api/users/${aliceId}`).expect(200);

    expect(response.body).toEqual(expect.objectContaining({ id: aliceId, name: 'Alice Martin' }));
    await request(app.getHttpServer()).get('/api/users/unknown-id').expect(404);
  });

  it('GET /api/health confirms that PostgreSQL is reachable', async () => {
    const response = await request(app.getHttpServer()).get('/api/health').expect(200);

    expect(response.body).toEqual({ status: 'ok', database: 'up' });
  });

  it('POST /api/tasks creates a task with sensible defaults (201)', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/tasks')
      .send({ title: '  Écrire le README  ', description: 'Documenter les choix.' })
      .expect(201);

    expect(response.body).toMatchObject({
      title: 'Écrire le README',
      description: 'Documenter les choix.',
      status: 'TODO',
      priority: 'MEDIUM',
      assignee: null,
    });
    expect(response.body.id).toEqual(expect.any(String));
  });

  it('POST /api/tasks returns a readable 400 for invalid payloads', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/tasks')
      .send({ title: '', priority: 'URGENT' })
      .expect(400);

    expect(response.body.statusCode).toBe(400);
    expect(JSON.stringify(response.body.message)).toContain('titre');
    expect(JSON.stringify(response.body.message)).toContain('priorité');
  });

  it('POST /api/tasks rejects an unknown assignee with a 400', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/tasks')
      .send({ title: 'Orphan task', assigneeId: 'does-not-exist' })
      .expect(400);

    expect(response.body.message).toContain('Assigné inconnu');
  });

  it('POST /api/tasks rejects unknown properties (whitelist)', async () => {
    await request(app.getHttpServer())
      .post('/api/tasks')
      .send({ title: 'Strict DTO', hacker: true })
      .expect(400);
  });

  it('GET /api/tasks filters by status, assignee and title, and returns the assignee', async () => {
    const created = await request(app.getHttpServer())
      .post('/api/tasks')
      .send({
        title: 'Intégrer Zustand',
        status: 'IN_PROGRESS',
        priority: 'HIGH',
        assigneeId: aliceId,
      })
      .expect(201);

    expect(created.body.assignee).toEqual(
      expect.objectContaining({ id: aliceId, name: 'Alice Martin' }),
    );

    const byStatus = await request(app.getHttpServer())
      .get('/api/tasks?status=IN_PROGRESS')
      .expect(200);
    expect(byStatus.body.map((task: { title: string }) => task.title)).toContain(
      'Intégrer Zustand',
    );

    const byAssignee = await request(app.getHttpServer())
      .get(`/api/tasks?assigneeId=${aliceId}`)
      .expect(200);
    expect(
      byAssignee.body.every((task: { assignee: { id: string } }) => task.assignee.id === aliceId),
    ).toBe(true);

    const bySearch = await request(app.getHttpServer())
      .get('/api/tasks?search=ZUSTAND')
      .expect(200);
    expect(bySearch.body).toHaveLength(1);
    expect(bySearch.body[0].title).toBe('Intégrer Zustand');

    const unassigned = await request(app.getHttpServer())
      .get('/api/tasks?unassigned=true')
      .expect(200);
    expect(unassigned.body.every((task: { assignee: null }) => task.assignee === null)).toBe(true);
  });

  it('GET /api/tasks rejects contradictory assignee filters with a 400', async () => {
    await request(app.getHttpServer())
      .get(`/api/tasks?assigneeId=${aliceId}&unassigned=true`)
      .expect(400);
  });

  it('GET /api/tasks rejects invalid query values with a readable 400', async () => {
    await request(app.getHttpServer()).get('/api/tasks?unassigned=maybe').expect(400);
    await request(app.getHttpServer()).get('/api/tasks?status=BLOCKED').expect(400);
    await request(app.getHttpServer()).get('/api/tasks?assigneeId=').expect(400);
  });

  it('GET /api/tasks/:id returns 404 for an unknown id', async () => {
    await request(app.getHttpServer()).get('/api/tasks/unknown-id').expect(404);
  });

  it('PATCH /api/tasks/:id moves a task and reassigns it', async () => {
    const created = await request(app.getHttpServer())
      .post('/api/tasks')
      .send({ title: 'Déplacer la carte', status: 'TODO', assigneeId: aliceId })
      .expect(201);

    const moved = await request(app.getHttpServer())
      .patch(`/api/tasks/${created.body.id}`)
      .send({ status: 'DONE', assigneeId: brunoId })
      .expect(200);

    expect(moved.body.status).toBe('DONE');
    expect(moved.body.assignee.id).toBe(brunoId);

    const cleared = await request(app.getHttpServer())
      .patch(`/api/tasks/${created.body.id}`)
      .send({ assigneeId: null })
      .expect(200);

    expect(cleared.body.assignee).toBeNull();
  });

  it('PATCH /api/tasks/:id returns 404 for an unknown task', async () => {
    await request(app.getHttpServer())
      .patch('/api/tasks/unknown-id')
      .send({ status: 'DONE' })
      .expect(404);
  });

  it('PATCH /api/tasks/:id rejects an unknown assignee with a 400', async () => {
    const created = await request(app.getHttpServer())
      .post('/api/tasks')
      .send({ title: 'Tâche à réassigner' })
      .expect(201);

    await request(app.getHttpServer())
      .patch(`/api/tasks/${created.body.id}`)
      .send({ assigneeId: 'unknown-user' })
      .expect(400);
  });

  it('DELETE /api/tasks/:id returns 204 and a later GET returns 404', async () => {
    const created = await request(app.getHttpServer())
      .post('/api/tasks')
      .send({ title: 'Tâche éphémère' })
      .expect(201);

    await request(app.getHttpServer()).delete(`/api/tasks/${created.body.id}`).expect(204);
    await request(app.getHttpServer()).get(`/api/tasks/${created.body.id}`).expect(404);
    await request(app.getHttpServer()).delete(`/api/tasks/${created.body.id}`).expect(404);
  });
});
