import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { readFile, readdir, stat } from 'node:fs/promises';
import { request as httpRequest } from 'node:http';
import { join } from 'node:path';
import request from 'supertest';

import { AppModule } from '../../src/app.module.js';
import { configureApp } from '../../src/configure-app.js';
import { PrismaService } from '../../src/database/prisma.service.js';

const FILE_CONTENT = Buffer.from('%PDF-1.4\nsynthetic fixture\n%%EOF');

describe('Real providers', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    configureApp(app);
    await app.listen(0, '127.0.0.1');
  });

  afterAll(async () => {
    await app?.close();
  });

  async function register(email: string) {
    const registration = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'Synthetic User',
        email,
        password: 'SyntheticPassword123!',
        organizationName: 'Synthetic Organization',
      })
      .expect(201);
    const cookies = registration.headers['set-cookie'];
    return (Array.isArray(cookies) ? cookies[0] : cookies).split(';')[0];
  }

  async function storedFiles() {
    const uploads = process.env.UPLOADS_DIR;
    if (!uploads) {
      throw new Error('Missing isolated upload directory');
    }
    const files = await readdir(uploads, { recursive: true, withFileTypes: true });
    return files.filter((entry) => entry.isFile());
  }

  it('registers, authenticates, and stores and retrieves a synthetic document', async () => {
    const cookie = await register('synthetic@example.test');
    await request(app.getHttpServer()).get('/api/auth/me').set('Cookie', cookie).expect(200);
    const upload = await request(app.getHttpServer())
      .post('/api/documents')
      .set('Cookie', cookie)
      .field('title', 'Synthetic document')
      .field('category', 'DEVELOPMENT')
      .attach('file', FILE_CONTENT, { filename: 'fixture.pdf', contentType: 'application/pdf' })
      .expect(201);
    const uploads = process.env.UPLOADS_DIR;
    if (!uploads) {
      throw new Error('Missing isolated upload directory');
    }
    const files = await readdir(uploads, { recursive: true, withFileTypes: true });
    const storedFiles = files.filter((entry) => entry.isFile());
    expect(storedFiles).toHaveLength(1);
    const storedPath = join(storedFiles[0].parentPath, storedFiles[0].name);
    expect(await readFile(storedPath)).toEqual(FILE_CONTENT);
    const download = await request(app.getHttpServer())
      .get(`/api/documents/${upload.body.id}/file`)
      .set('Cookie', cookie)
      .expect(200);
    expect(download.body).toEqual(FILE_CONTENT);
    await request(app.getHttpServer())
      .delete(`/api/documents/${upload.body.id}`)
      .set('Cookie', cookie)
      .expect(204);
    await expect(readFile(storedPath)).rejects.toMatchObject({ code: 'ENOENT' });
    await request(app.getHttpServer()).post('/api/auth/logout').set('Cookie', cookie).expect(200);
    await request(app.getHttpServer()).get('/api/auth/me').set('Cookie', cookie).expect(401);
  });

  it('cleans up the staged upload when PostgreSQL rejects the insert', async () => {
    const cookie = await register('rejected-write@example.test');
    const prisma = app.get(PrismaService);
    const documentCount = await prisma.document.count();

    await request(app.getHttpServer())
      .post('/api/documents')
      .set('Cookie', cookie)
      // The DTO accepts this string, while PostgreSQL text rejects NUL.
      .field('title', 'Rejected\u0000title')
      .field('category', 'DEVELOPMENT')
      .attach('file', FILE_CONTENT, 'fixture.pdf')
      .expect(500);

    expect(await prisma.document.count()).toBe(documentCount);
    expect(await storedFiles()).toHaveLength(0);
  });

  it('removes an in-progress upload after the client disconnects', async () => {
    const cookie = await register('disconnect@example.test');
    const title = 'Interrupted synthetic upload';
    const prisma = app.get(PrismaService);
    const pending = httpRequest(new URL('/api/documents', await app.getUrl()), {
      method: 'POST',
      headers: {
        Cookie: cookie,
        'Content-Type': 'multipart/form-data; boundary=stream-test',
      },
    });
    const closed = new Promise<void>((resolve) => pending.once('close', resolve));
    pending.on('error', () => {
      // Destroying the unfinished request can emit a socket error.
    });

    try {
      pending.write(
        `--stream-test\r\nContent-Disposition: form-data; name="title"\r\n\r\n${title}\r\n` +
          '--stream-test\r\nContent-Disposition: form-data; name="category"\r\n\r\nDEVELOPMENT\r\n' +
          '--stream-test\r\nContent-Disposition: form-data; name="file"; filename="partial.txt"\r\n\r\n',
      );
      pending.write(Buffer.alloc(128 * 1024, 'a'));

      // Observe bytes on disk before sending the final boundary or ending the request.
      await vi.waitFor(async () => {
        const stored = await storedFiles();
        expect(stored).toHaveLength(1);
        const [file] = stored;
        expect((await stat(join(file.parentPath, file.name))).size).toBeGreaterThan(0);
      });
      expect(await prisma.document.count({ where: { title } })).toBe(0);
    } finally {
      pending.destroy();
      await closed;
    }

    await vi.waitFor(async () => expect(await storedFiles()).toHaveLength(0));
    expect(await prisma.document.count({ where: { title } })).toBe(0);
  });
});
