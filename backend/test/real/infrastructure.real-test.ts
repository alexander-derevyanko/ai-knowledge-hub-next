import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import { readFile, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { createClient } from 'redis';
import request from 'supertest';
import { AppModule } from '../../src/app.module.js';
import { configureApp } from '../../src/configure-app.js';
import { SESSION_TTL_SECONDS } from '../../src/auth/constants/session.constants.js';
import { PrismaService } from '../../src/database/prisma.service.js';
import { StorageService } from '../../src/storage/storage.service.js';

const PASSWORD = 'SyntheticPassword123!';
const CONTENT = Buffer.from('%PDF-1.4\nindependent test fixture\n%%EOF');

describe('Real infrastructure integration', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let storage: StorageService;
  const documentIds: string[] = [];
  const storageKeys: string[] = [];
  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    storage = app.get(StorageService);
  });
  afterEach(async () => {
    for (const key of storageKeys) {
      await storage.delete(key);
    }
    storageKeys.length = 0;
    await prisma.document.deleteMany({ where: { id: { in: documentIds } } });
    documentIds.length = 0;
  });
  afterAll(async () => {
    await app?.close();
  });

  async function register() {
    const email = `${randomUUID()}@example.test`;
    const response = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'Integration User',
        email,
        password: PASSWORD,
        organizationName: 'Integration Organization',
      })
      .expect(201);
    const cookies = response.headers['set-cookie'];
    const cookie = (Array.isArray(cookies) ? cookies[0] : cookies).split(';')[0] as string;
    return {
      email,
      id: response.body.id as string,
      cookie,
      organizationId: response.body.memberships[0].organization.id as string,
    };
  }
  async function upload(
    cookie: string,
    title: string,
    category = 'DEVELOPMENT',
    filename = 'fixture.pdf',
  ) {
    const response = await request(app.getHttpServer())
      .post('/api/documents')
      .set('Cookie', cookie)
      .field('title', title)
      .field('category', category)
      .attach('file', CONTENT, { filename, contentType: 'application/pdf' })
      .expect(201);
    const id = response.body.id as string;
    documentIds.push(id);
    const document = await prisma.document.findUniqueOrThrow({ where: { id } });
    if (!document.storageKey) {
      throw new Error('Missing storage key');
    }
    storageKeys.push(document.storageKey);
    return id;
  }
  it('isolates documents and leaves foreign records and files unchanged', async () => {
    const owner = await register();
    const other = await register();
    const ownId = await upload(other.cookie, 'Own document');
    const foreignId = await upload(owner.cookie, 'Foreign document');
    const before = await prisma.document.findUniqueOrThrow({ where: { id: foreignId } });
    if (!before.storageKey || !process.env.UPLOADS_DIR) {
      throw new Error('Missing isolated file path');
    }
    const path = join(process.env.UPLOADS_DIR, before.storageKey);
    expect(await readFile(path)).toEqual(CONTENT);
    const list = await request(app.getHttpServer())
      .get('/api/documents')
      .set('Cookie', other.cookie)
      .expect(200);
    expect(list.body.data.map((item: { id: string }) => item.id)).toEqual([ownId]);
    expect(list.body.meta.total).toBe(1);
    await request(app.getHttpServer())
      .get(`/api/documents/${foreignId}`)
      .set('Cookie', other.cookie)
      .expect(404);
    await request(app.getHttpServer())
      .patch(`/api/documents/${foreignId}`)
      .set('Cookie', other.cookie)
      .send({ title: 'Forbidden change' })
      .expect(404);
    await request(app.getHttpServer())
      .get(`/api/documents/${foreignId}/file`)
      .set('Cookie', other.cookie)
      .expect(404);
    await request(app.getHttpServer())
      .delete(`/api/documents/${foreignId}`)
      .set('Cookie', other.cookie)
      .expect(404);
    await request(app.getHttpServer())
      .get('/api/documents')
      .set('Cookie', other.cookie)
      .set('x-organization-id', owner.organizationId)
      .expect(403);
    expect(await prisma.document.findUniqueOrThrow({ where: { id: foreignId } })).toEqual(before);
    expect(await readFile(path)).toEqual(CONTENT);
    const download = await request(app.getHttpServer())
      .get(`/api/documents/${foreignId}/file`)
      .set('Cookie', owner.cookie)
      .expect(200);
    expect(download.body).toEqual(CONTENT);
  });
  it('uses PostgreSQL search, combined filters, counts and stable ordering across pages', async () => {
    const owner = await register();
    const other = await register();
    const firstUpload = await upload(owner.cookie, 'Needle tie');
    const secondUpload = await upload(owner.cookie, 'Needle tie');
    const first = '00000000-0000-4000-8000-000000000001';
    const second = '00000000-0000-4000-8000-000000000002';
    await prisma.document.update({ where: { id: firstUpload }, data: { id: first } });
    documentIds.push(first);
    await prisma.document.update({ where: { id: secondUpload }, data: { id: second } });
    documentIds.push(second);
    const excludedCategory = await upload(owner.cookie, 'Needle excluded category', 'AI');
    const excludedStatus = await upload(owner.cookie, 'Needle excluded status');
    const filenameMatch = await upload(
      owner.cookie,
      'Other title',
      'DEVELOPMENT',
      'needle-file.pdf',
    );
    const foreign = await upload(other.cookie, 'Needle foreign');
    const noMatch = await upload(owner.cookie, 'Unrelated document');
    await prisma.document.updateMany({
      where: { id: { in: [first, second, filenameMatch, excludedCategory, foreign, noMatch] } },
      data: { status: 'READY' },
    });
    await prisma.document.update({ where: { id: excludedStatus }, data: { status: 'FAILED' } });
    const query = {
      search: 'nEeDlE',
      category: 'DEVELOPMENT',
      status: 'READY',
      sortBy: 'title',
      sortOrder: 'asc',
      limit: 1,
    };
    const expected = [first, second].sort().concat(filenameMatch);
    for (let page = 1; page <= 3; page++) {
      const response = await request(app.getHttpServer())
        .get('/api/documents')
        .set('Cookie', owner.cookie)
        .query({ ...query, page })
        .expect(200);
      expect(response.body.data.map((item: { id: string }) => item.id)).toEqual([
        expected[page - 1],
      ]);
      expect(response.body.meta).toEqual({ total: 3, page, limit: 1, totalPages: 3 });
    }
    const descending = await request(app.getHttpServer())
      .get('/api/documents')
      .set('Cookie', owner.cookie)
      .query({ ...query, sortOrder: 'desc', limit: 3 })
      .expect(200);
    expect(descending.body.data.map((item: { id: string }) => item.id)).toEqual([
      filenameMatch,
      second,
      first,
    ]);
  });
  it('enforces normalized registration email uniqueness in PostgreSQL', async () => {
    const user = await register();
    const response = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'Duplicate User',
        email: user.email.toUpperCase(),
        password: PASSWORD,
        organizationName: 'Duplicate Organization',
      })
      .expect(409);
    expect(response.body.code).toBe('EMAIL_ALREADY_EXISTS');
    await expect(
      prisma.user.create({
        data: { email: user.email, name: 'Duplicate', passwordHash: 'fixture' },
      }),
    ).rejects.toMatchObject({ code: 'P2002' });
    expect(await prisma.user.count({ where: { email: user.email } })).toBe(1);
  });
  it('stores independent login sessions with a real Redis TTL and isolates logout', async () => {
    const user = await register();
    const login = async () => {
      const response = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: user.email, password: PASSWORD })
        .expect(201);
      const cookies = response.headers['set-cookie'];
      return (Array.isArray(cookies) ? cookies[0] : cookies).split(';')[0] as string;
    };
    const first = await login();
    const second = await login();
    expect(first).not.toBe(second);
    const redis = createClient({ url: process.env.REDIS_URL });
    await redis.connect();
    try {
      const firstKey = `session:${first.slice(first.indexOf('=') + 1)}`;
      const secondKey = `session:${second.slice(second.indexOf('=') + 1)}`;
      for (const [cookie, key] of [
        [first, firstKey],
        [second, secondKey],
      ]) {
        const authenticated = await request(app.getHttpServer())
          .get('/api/auth/me')
          .set('Cookie', cookie)
          .expect(200);
        expect(authenticated.body.id).toBe(user.id);
        const ttl = await redis.ttl(key);
        expect(ttl).toBeGreaterThan(SESSION_TTL_SECONDS - 30);
        expect(ttl).toBeLessThanOrEqual(SESSION_TTL_SECONDS);
      }
      expect(await redis.get(secondKey)).not.toBeNull();
      await request(app.getHttpServer()).post('/api/auth/logout').set('Cookie', first).expect(200);
      expect(await redis.get(firstKey)).toBeNull();
      expect(await redis.get(secondKey)).not.toBeNull();
      await request(app.getHttpServer()).get('/api/auth/me').set('Cookie', first).expect(401);
      await request(app.getHttpServer()).get('/api/auth/me').set('Cookie', second).expect(200);
    } finally {
      await redis.quit();
    }
  });
  it('returns file not found without changing persisted metadata when a physical file is missing', async () => {
    const owner = await register();
    const id = await upload(owner.cookie, 'Missing file');
    const before = await prisma.document.findUniqueOrThrow({ where: { id } });
    if (!before.storageKey || !process.env.UPLOADS_DIR) {
      throw new Error('Missing isolated file path');
    }
    await unlink(join(process.env.UPLOADS_DIR, before.storageKey));
    const response = await request(app.getHttpServer())
      .get(`/api/documents/${id}/file`)
      .set('Cookie', owner.cookie)
      .expect(404);
    expect(response.body.code).toBe('DOCUMENT_FILE_NOT_FOUND');
    expect(await prisma.document.findUniqueOrThrow({ where: { id } })).toEqual(before);
    await request(app.getHttpServer())
      .get(`/api/documents/${id}`)
      .set('Cookie', owner.cookie)
      .expect(200);
  });
});
