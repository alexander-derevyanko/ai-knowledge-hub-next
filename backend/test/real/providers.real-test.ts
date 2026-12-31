import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import request from 'supertest';

import { AppModule } from '../../src/app.module.js';
import { configureApp } from '../../src/configure-app.js';

const FILE_CONTENT = Buffer.from('%PDF-1.4\nsynthetic fixture\n%%EOF');

describe('Real providers', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('registers, authenticates, and stores and retrieves a synthetic document', async () => {
    const registration = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'Synthetic User',
        email: 'synthetic@example.test',
        password: 'SyntheticPassword123!',
        organizationName: 'Synthetic Organization',
      })
      .expect(201);
    const cookies = registration.headers['set-cookie'];
    const cookie = (Array.isArray(cookies) ? cookies[0] : cookies).split(';')[0];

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
});
