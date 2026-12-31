import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { request as httpRequest } from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import request from 'supertest';
import { Readable, Writable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { Response } from 'superagent';

import { Prisma } from '../src/generated/prisma/client.js';
import { SESSION_COOKIE_NAME } from '../src/auth/constants/session.constants.js';
import { LocalStorageService } from '../src/storage/local-storage.service.js';
import { createTestApp } from './helpers/create-test-app.js';

const SESSION_ID = 'test-session-id';
const USER_ID = 'test-user-id';
const ORGANIZATION_ID = 'test-organization-id';
const SECOND_ORGANIZATION_ID = 'second-organization-id';
const DOCUMENT_ID = 'test-document-id';

const SESSION_DATA = {
  userId: USER_ID,
  createdAt: '2026-11-19T10:00:00.000Z',
};

const AUTHENTICATED_USER = {
  id: USER_ID,
  email: 'test@example.com',
  name: 'Test User',
  memberships: [
    {
      role: 'OWNER',
      organization: {
        id: ORGANIZATION_ID,
        name: 'Test Organization',
        slug: 'test-organization',
      },
    },
  ],
};

const PDF_CONTENT = Buffer.from('%PDF-1.7\nTest PDF content');

const CREATE_DOCUMENT_BODY = {
  title: 'NestJS Integration Testing',
  category: 'DEVELOPMENT',
};

const CREATED_DOCUMENT = {
  id: DOCUMENT_ID,
  ...CREATE_DOCUMENT_BODY,
  type: 'PDF',
  fileName: 'nestjs-testing.pdf',
  mimeType: 'application/pdf',
  sizeBytes: PDF_CONTENT.length,
  status: 'PROCESSING',
  storageKey: '12/12345678-1234-4234-8234-123456789abc',
  createdAt: new Date('2026-11-19T10:00:00.000Z'),
  updatedAt: new Date('2026-11-19T10:00:00.000Z'),
};

const SECOND_DOCUMENT = {
  ...CREATED_DOCUMENT,
  id: 'second-document-id',
  title: 'Another document',
};

const binaryParser = (
  response: Response,
  callback: (error: Error | null, body?: Buffer) => void,
) => {
  const chunks: Buffer[] = [];

  response.on('data', (chunk: Buffer | string) => {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  });

  response.on('end', () => {
    callback(null, Buffer.concat(chunks));
  });

  response.on('error', callback);
};

describe('Documents HTTP integration (e2e)', () => {
  let app: INestApplication;
  let uploads: string;

  const prismaMock = {
    user: {
      findUnique: vi.fn(),
    },
    document: {
      create: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      findFirst: vi.fn(),
      updateMany: vi.fn(),
      delete: vi.fn(),
    },
    $transaction: vi.fn((operations: Promise<unknown>[]) => Promise.all(operations)),
  };

  const redisMock = {
    get: vi.fn(),
    set: vi.fn(),
    del: vi.fn(),
    ping: vi.fn(),
  };

  const storageMock = {
    saveStream: vi.fn(),
    read: vi.fn(),
    delete: vi.fn(),
  };

  const sessionCookie = `${SESSION_COOKIE_NAME}=${SESSION_ID}`;

  beforeEach(async () => {
    vi.clearAllMocks();

    prismaMock.user.findUnique.mockResolvedValue(AUTHENTICATED_USER);

    prismaMock.document.create.mockResolvedValue(CREATED_DOCUMENT);
    prismaMock.document.findMany.mockResolvedValue([]);
    prismaMock.document.count.mockResolvedValue(0);
    prismaMock.document.findFirst.mockResolvedValue(CREATED_DOCUMENT);
    prismaMock.document.updateMany.mockResolvedValue({ count: 1 });
    prismaMock.document.delete.mockResolvedValue({
      storageKey: CREATED_DOCUMENT.storageKey,
    });

    redisMock.get.mockImplementation(async (key: string) => {
      if (key === `session:${SESSION_ID}`) {
        return JSON.stringify(SESSION_DATA);
      }

      return null;
    });

    uploads = await mkdtemp(join(tmpdir(), 'akh-documents-http-'));
    const storage = new LocalStorageService(new ConfigService({ UPLOADS_DIR: uploads }));
    storageMock.saveStream.mockImplementation(storage.saveStream.bind(storage));
    storageMock.read.mockResolvedValue(Readable.from([PDF_CONTENT]));
    storageMock.delete.mockImplementation(storage.delete.bind(storage));

    app = await createTestApp({
      prisma: prismaMock,
      redis: redisMock,
      storage: storageMock,
    });
  });

  afterEach(async () => {
    await app.close();
    await rm(uploads, { recursive: true, force: true });
  });

  describe('GET /api/documents/info', () => {
    it('should reject a request without a session cookie', async () => {
      const response = await request(app.getHttpServer()).get('/api/documents/info').expect(401);

      expect(response.body).toMatchObject({
        statusCode: 401,
        code: 'UNAUTHORIZED',
      });

      expect(redisMock.get).not.toHaveBeenCalled();
    });

    it('should reject a request with a non-existent session', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/documents/info')
        .set('Cookie', `${SESSION_COOKIE_NAME}=invalid-session`)
        .expect(401);

      expect(response.body).toMatchObject({
        statusCode: 401,
        code: 'INVALID_SESSION',
      });
    });

    it('should return module information for an authenticated user', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/documents/info')
        .set('Cookie', sessionCookie)
        .expect(200);

      expect(response.body).toEqual({
        name: 'documents',
        status: 'initialized',
      });

      expect(redisMock.get).toHaveBeenCalledWith(`session:${SESSION_ID}`);
      expect(prismaMock.user.findUnique).toHaveBeenCalled();
    });
  });

  async function storedFiles() {
    const entries = await readdir(uploads, { recursive: true, withFileTypes: true });
    return entries.filter((entry) => entry.isFile());
  }

  describe('POST /api/documents', () => {
    const attachPdf = (testRequest: request.Test) =>
      testRequest
        .field('title', CREATE_DOCUMENT_BODY.title)
        .field('category', CREATE_DOCUMENT_BODY.category)
        .attach('file', PDF_CONTENT, {
          filename: 'nestjs-testing.pdf',
          contentType: 'application/pdf',
        });

    it('should upload a file and create a document in the authenticated user organization', async () => {
      const response = await attachPdf(
        request(app.getHttpServer()).post('/api/documents').set('Cookie', sessionCookie),
      ).expect(201);

      expect(response.body).toMatchObject({
        id: CREATED_DOCUMENT.id,
        title: CREATE_DOCUMENT_BODY.title,
        category: CREATE_DOCUMENT_BODY.category,
        type: 'PDF',
        fileName: 'nestjs-testing.pdf',
        mimeType: 'application/pdf',
        sizeBytes: PDF_CONTENT.length,
        status: 'PROCESSING',
      });

      const [storedFile] = await storedFiles();
      expect(storedFile).toBeDefined();
      const storageKey = relative(uploads, join(storedFile.parentPath, storedFile.name));
      expect(await readFile(join(uploads, storageKey))).toEqual(PDF_CONTENT);

      expect(prismaMock.document.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            ...CREATE_DOCUMENT_BODY,
            type: 'PDF',
            fileName: 'nestjs-testing.pdf',
            mimeType: 'application/pdf',
            sizeBytes: PDF_CONTENT.length,
            storageKey,
            organizationId: ORGANIZATION_ID,
            uploadedById: USER_ID,
          }),
        }),
      );
    });

    it('cleans up the staged file when creating the database record fails', async () => {
      prismaMock.document.create.mockRejectedValueOnce(new Error('Database unavailable'));

      await attachPdf(
        request(app.getHttpServer()).post('/api/documents').set('Cookie', sessionCookie),
      ).expect(500);

      expect(prismaMock.document.create).toHaveBeenCalledOnce();
      expect(storageMock.delete).toHaveBeenCalledOnce();
      expect(await storedFiles()).toHaveLength(0);
    });

    it.each(['before', 'after-multer', 'during'] as const)(
      'handles disconnect %s database insertion after storage completes',
      async (boundary) => {
        let release: () => void = () => {};
        let reached: () => void = () => {};
        let insertionFinished: () => void = () => {};
        const gate = new Promise<void>((resolve) => {
          release = resolve;
        });
        const atBoundary = new Promise<void>((resolve) => {
          reached = resolve;
        });
        const inserted = new Promise<void>((resolve) => {
          insertionFinished = resolve;
        });

        let restoreValidation = () => {};

        if (boundary === 'after-multer') {
          const originalTransform = Reflect.get(
            ValidationPipe.prototype,
            'transform',
          ) as ValidationPipe['transform'];
          const validationSpy = vi
            .spyOn(ValidationPipe.prototype, 'transform')
            .mockImplementation(async function (this: ValidationPipe, value, metadata) {
              if (metadata.type === 'body') {
                reached();
                await gate;
              }

              return originalTransform.call(this, value, metadata);
            });
          restoreValidation = () => validationSpy.mockRestore();
        } else if (boundary === 'before') {
          const save = storageMock.saveStream.getMockImplementation();
          if (!save) {
            throw new Error('Missing storage implementation');
          }
          storageMock.saveStream.mockImplementationOnce(async (...args) => {
            const key = await save(...args);
            reached();
            await gate;
            return key;
          });
        } else {
          prismaMock.document.create.mockImplementationOnce(async () => {
            reached();
            await gate;
            insertionFinished();
            return CREATED_DOCUMENT;
          });
        }

        await app.listen(0, '127.0.0.1');
        const serverClosed = new Promise<void>((resolve) => {
          app
            .getHttpServer()
            .once('request', (_request: IncomingMessage, response: ServerResponse) =>
              response.once('close', resolve),
            );
        });
        const pending = httpRequest(new URL('/api/documents', await app.getUrl()), {
          method: 'POST',
          headers: {
            Cookie: sessionCookie,
            'Content-Type': 'multipart/form-data; boundary=disconnect-test',
          },
        });
        pending.on('error', () => {});
        const closed = new Promise<void>((resolve) => pending.once('close', resolve));
        pending.end(
          '--disconnect-test\r\nContent-Disposition: form-data; name="title"\r\n\r\nTitle\r\n' +
            '--disconnect-test\r\nContent-Disposition: form-data; name="category"\r\n\r\nDEVELOPMENT\r\n' +
            '--disconnect-test\r\nContent-Disposition: form-data; name="file"; filename="file.pdf"\r\n\r\n' +
            `${PDF_CONTENT.toString()}\r\n--disconnect-test--\r\n`,
        );

        try {
          await atBoundary;
          expect(await storedFiles()).toHaveLength(1);
          pending.destroy();
          await closed;
          await serverClosed;
        } finally {
          release();
          restoreValidation();
        }

        if (boundary !== 'during') {
          await vi.waitFor(async () => expect(await storedFiles()).toHaveLength(0));
          expect(prismaMock.document.create).not.toHaveBeenCalled();
        } else {
          await inserted;
          expect(await storedFiles()).toHaveLength(1);
        }
      },
    );

    it('returns a server error and skips creation if the upload directory cannot be opened', async () => {
      const blockedPath = join(uploads, 'file-in-place-of-directory');
      await writeFile(blockedPath, 'existing content');
      const storage = new LocalStorageService(new ConfigService({ UPLOADS_DIR: blockedPath }));
      storageMock.saveStream.mockImplementationOnce(storage.saveStream.bind(storage));

      await attachPdf(
        request(app.getHttpServer()).post('/api/documents').set('Cookie', sessionCookie),
      ).expect(500);

      expect(prismaMock.document.create).not.toHaveBeenCalled();
      expect(await storedFiles()).toHaveLength(1);
      expect(await readFile(blockedPath, 'utf8')).toBe('existing content');
    });

    it('returns a server error when the destination fails after accepting upload bytes', async () => {
      let written = 0;
      storageMock.saveStream.mockImplementationOnce(async (source: Readable) => {
        const partial = join(uploads, 'partial');
        try {
          await pipeline(
            source,
            new Writable({
              write(chunk: Buffer, _encoding, callback) {
                void writeFile(partial, chunk).then(() => {
                  written += chunk.length;
                  callback(new Error('Destination write failed'));
                }, callback);
              },
            }),
          );
        } finally {
          await rm(partial, { force: true });
        }
        return 'unused';
      });

      const file = Buffer.alloc(256 * 1024, 'a');
      PDF_CONTENT.copy(file);
      await request(app.getHttpServer())
        .post('/api/documents')
        .set('Cookie', sessionCookie)
        .field('title', CREATE_DOCUMENT_BODY.title)
        .field('category', CREATE_DOCUMENT_BODY.category)
        .attach('file', file, 'fixture.pdf')
        .expect(500);

      expect(written).toBeGreaterThan(0);
      expect(prismaMock.document.create).not.toHaveBeenCalled();
      expect(await storedFiles()).toHaveLength(0);
    });

    it('rejects unauthenticated uploads before opening storage', async () => {
      await attachPdf(request(app.getHttpServer()).post('/api/documents')).expect(401);

      expect(storageMock.saveStream).not.toHaveBeenCalled();
      expect(prismaMock.document.create).not.toHaveBeenCalled();
    });

    it('cleans up a staged upload for a foreign organization', async () => {
      await attachPdf(
        request(app.getHttpServer())
          .post('/api/documents')
          .set('Cookie', sessionCookie)
          .set('x-organization-id', SECOND_ORGANIZATION_ID),
      ).expect(403);

      expect(prismaMock.document.create).not.toHaveBeenCalled();
      expect(await storedFiles()).toHaveLength(0);
    });

    it('accepts a valid file at the multipart size limit', async () => {
      const file = Buffer.alloc(20 * 1024 * 1024);
      PDF_CONTENT.copy(file);

      await request(app.getHttpServer())
        .post('/api/documents')
        .set('Cookie', sessionCookie)
        .attach('file', file, 'limit.pdf')
        .field('title', CREATE_DOCUMENT_BODY.title)
        .field('category', CREATE_DOCUMENT_BODY.category)
        .expect(201);

      expect(prismaMock.document.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ sizeBytes: file.length }) }),
      );
      expect(await storedFiles()).toHaveLength(1);
    });

    it('keeps DTO validation ahead of file content validation when the file arrives first', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/documents')
        .set('Cookie', sessionCookie)
        .attach('file', Buffer.from('invalid PDF'), 'invalid.pdf')
        .field('category', CREATE_DOCUMENT_BODY.category)
        .expect(400);

      expect(response.body).toMatchObject({ code: 'VALIDATION_ERROR' });
      expect(prismaMock.document.create).not.toHaveBeenCalled();
      expect(await storedFiles()).toHaveLength(0);
    });

    it('cleans up a file when a later multipart part exceeds the file count limit', async () => {
      await attachPdf(
        request(app.getHttpServer()).post('/api/documents').set('Cookie', sessionCookie),
      )
        .attach('file', PDF_CONTENT, 'extra.pdf')
        .expect(400);

      expect(prismaMock.document.create).not.toHaveBeenCalled();
      expect(await storedFiles()).toHaveLength(0);
    });

    it('rejects a truncated multipart body and cleans up the file', async () => {
      await request(app.getHttpServer())
        .post('/api/documents')
        .set('Cookie', sessionCookie)
        .set('Content-Type', 'multipart/form-data; boundary=upload-boundary')
        .send(
          '--upload-boundary\r\nContent-Disposition: form-data; name="file"; filename="partial.pdf"\r\n\r\n' +
            PDF_CONTENT.toString(),
        )
        .expect(400);

      expect(prismaMock.document.create).not.toHaveBeenCalled();
      await vi.waitFor(async () => expect(await storedFiles()).toHaveLength(0));
    });

    it('should reject a request without a file', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/documents')
        .set('Cookie', sessionCookie)
        .field('title', CREATE_DOCUMENT_BODY.title)
        .field('category', CREATE_DOCUMENT_BODY.category)
        .expect(400);

      expect(response.body).toMatchObject({
        statusCode: 400,
        code: 'FILE_REQUIRED',
      });

      expect(await storedFiles()).toHaveLength(0);
      expect(prismaMock.document.create).not.toHaveBeenCalled();
    });

    it('should reject an unsupported file extension', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/documents')
        .set('Cookie', sessionCookie)
        .field('title', CREATE_DOCUMENT_BODY.title)
        .field('category', CREATE_DOCUMENT_BODY.category)
        .attach('file', Buffer.from('executable content'), {
          filename: 'malware.exe',
          contentType: 'application/octet-stream',
        })
        .expect(400);

      expect(response.body).toMatchObject({
        statusCode: 400,
        code: 'UNSUPPORTED_FILE_TYPE',
      });

      expect(await storedFiles()).toHaveLength(0);
      expect(prismaMock.document.create).not.toHaveBeenCalled();
    });

    it('should reject a PDF file with an invalid content signature', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/documents')
        .set('Cookie', sessionCookie)
        .field('title', CREATE_DOCUMENT_BODY.title)
        .field('category', CREATE_DOCUMENT_BODY.category)
        .attach('file', Buffer.from('not a PDF file'), {
          filename: 'invalid.pdf',
          contentType: 'application/pdf',
        })
        .expect(400);

      expect(response.body).toMatchObject({
        statusCode: 400,
        code: 'INVALID_FILE_CONTENT',
      });

      expect(await storedFiles()).toHaveLength(0);
      expect(prismaMock.document.create).not.toHaveBeenCalled();
    });

    it('should reject a file larger than 20 MB', async () => {
      const oversizedFile = Buffer.alloc(20 * 1024 * 1024 + 1);

      const response = await request(app.getHttpServer())
        .post('/api/documents')
        .set('Cookie', sessionCookie)
        .field('title', CREATE_DOCUMENT_BODY.title)
        .field('category', CREATE_DOCUMENT_BODY.category)
        .attach('file', oversizedFile, {
          filename: 'large.pdf',
          contentType: 'application/pdf',
        })
        .expect(413);

      expect(response.body).toMatchObject({
        statusCode: 413,
        code: 'FILE_TOO_LARGE',
      });

      expect(await storedFiles()).toHaveLength(0);
      expect(prismaMock.document.create).not.toHaveBeenCalled();
    });

    it('should reject a request without organization selection when the user has multiple organizations', async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        ...AUTHENTICATED_USER,
        memberships: [
          ...AUTHENTICATED_USER.memberships,
          {
            role: 'MEMBER',
            organization: {
              id: SECOND_ORGANIZATION_ID,
              name: 'Second Organization',
              slug: 'second-organization',
            },
          },
        ],
      });

      await attachPdf(
        request(app.getHttpServer()).post('/api/documents').set('Cookie', sessionCookie),
      ).expect(400);

      expect(await storedFiles()).toHaveLength(0);
      expect(prismaMock.document.create).not.toHaveBeenCalled();
    });

    it('should create a document in the explicitly selected organization', async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        ...AUTHENTICATED_USER,
        memberships: [
          ...AUTHENTICATED_USER.memberships,
          {
            role: 'MEMBER',
            organization: {
              id: SECOND_ORGANIZATION_ID,
              name: 'Second Organization',
              slug: 'second-organization',
            },
          },
        ],
      });

      await attachPdf(
        request(app.getHttpServer())
          .post('/api/documents')
          .set('Cookie', sessionCookie)
          .set('x-organization-id', SECOND_ORGANIZATION_ID),
      ).expect(201);

      expect(prismaMock.document.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            organizationId: SECOND_ORGANIZATION_ID,
            uploadedById: USER_ID,
          }),
        }),
      );
    });

    it('should reject organizationId provided as an additional multipart field', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/documents')
        .set('Cookie', sessionCookie)
        .field('title', CREATE_DOCUMENT_BODY.title)
        .field('category', CREATE_DOCUMENT_BODY.category)
        .field('organizationId', SECOND_ORGANIZATION_ID)
        .attach('file', PDF_CONTENT, {
          filename: 'nestjs-testing.pdf',
          contentType: 'application/pdf',
        })
        .expect(400);

      expect(response.body).toMatchObject({
        statusCode: 400,
        code: 'VALIDATION_ERROR',
      });

      expect(response.body.details).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            field: 'organizationId',
          }),
        ]),
      );

      expect(await storedFiles()).toHaveLength(0);
      expect(prismaMock.document.create).not.toHaveBeenCalled();
    });

    it('should reject uploadedById provided as an additional multipart field', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/documents')
        .set('Cookie', sessionCookie)
        .field('title', CREATE_DOCUMENT_BODY.title)
        .field('category', CREATE_DOCUMENT_BODY.category)
        .field('uploadedById', 'another-user-id')
        .attach('file', PDF_CONTENT, {
          filename: 'nestjs-testing.pdf',
          contentType: 'application/pdf',
        })
        .expect(400);

      expect(response.body).toMatchObject({
        statusCode: 400,
        code: 'VALIDATION_ERROR',
      });

      expect(response.body.details).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            field: 'uploadedById',
          }),
        ]),
      );

      expect(await storedFiles()).toHaveLength(0);
      expect(prismaMock.document.create).not.toHaveBeenCalled();
    });
  });

  describe('GET /api/documents', () => {
    it('should reject organizationId provided in query parameters', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/documents')
        .query({ organizationId: SECOND_ORGANIZATION_ID })
        .set('Cookie', sessionCookie)
        .expect(400);

      expect(response.body).toMatchObject({
        statusCode: 400,
        code: 'VALIDATION_ERROR',
      });

      expect(response.body.details).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            field: 'organizationId',
          }),
        ]),
      );
    });

    it('should return documents belonging to the authenticated organization', async () => {
      prismaMock.document.findMany.mockResolvedValue([CREATED_DOCUMENT, SECOND_DOCUMENT]);
      prismaMock.document.count.mockResolvedValue(2);

      const response = await request(app.getHttpServer())
        .get('/api/documents')
        .set('Cookie', sessionCookie)
        .expect(200);

      expect(response.body).toMatchObject({
        data: [{ id: DOCUMENT_ID }, { id: SECOND_DOCUMENT.id }],
        meta: {
          total: 2,
          page: 1,
          limit: 10,
          totalPages: 1,
        },
      });

      expect(prismaMock.document.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            organizationId: ORGANIZATION_ID,
          },
        }),
      );

      expect(prismaMock.document.count).toHaveBeenCalledWith({
        where: {
          organizationId: ORGANIZATION_ID,
        },
      });

      expect(prismaMock.$transaction).toHaveBeenCalledTimes(1);
    });

    it('should search documents by title and file name case-insensitively', async () => {
      await request(app.getHttpServer())
        .get('/api/documents')
        .query({ search: 'NESTJS' })
        .set('Cookie', sessionCookie)
        .expect(200);

      const expectedWhere = {
        organizationId: ORGANIZATION_ID,
        OR: [
          {
            title: {
              contains: 'NESTJS',
              mode: 'insensitive',
            },
          },
          {
            fileName: {
              contains: 'NESTJS',
              mode: 'insensitive',
            },
          },
        ],
      };

      expect(prismaMock.document.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expectedWhere,
        }),
      );

      expect(prismaMock.document.count).toHaveBeenCalledWith({
        where: expectedWhere,
      });
    });

    it('should combine search with category and status filters', async () => {
      await request(app.getHttpServer())
        .get('/api/documents')
        .query({
          search: 'nestjs',
          category: 'DEVELOPMENT',
          status: 'READY',
        })
        .set('Cookie', sessionCookie)
        .expect(200);

      const expectedWhere = {
        organizationId: ORGANIZATION_ID,
        category: 'DEVELOPMENT',
        status: 'READY',
        OR: [
          {
            title: {
              contains: 'nestjs',
              mode: 'insensitive',
            },
          },
          {
            fileName: {
              contains: 'nestjs',
              mode: 'insensitive',
            },
          },
        ],
      };

      expect(prismaMock.document.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expectedWhere,
        }),
      );

      expect(prismaMock.document.count).toHaveBeenCalledWith({
        where: expectedWhere,
      });
    });

    it('should ignore an empty search query after trimming whitespace', async () => {
      await request(app.getHttpServer())
        .get('/api/documents')
        .query({ search: '   ' })
        .set('Cookie', sessionCookie)
        .expect(200);

      const expectedWhere = {
        organizationId: ORGANIZATION_ID,
      };

      expect(prismaMock.document.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expectedWhere,
        }),
      );

      expect(prismaMock.document.count).toHaveBeenCalledWith({
        where: expectedWhere,
      });
    });

    it('should reject a search query longer than 200 characters', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/documents')
        .query({ search: 'a'.repeat(201) })
        .set('Cookie', sessionCookie)
        .expect(400);

      expect(response.body).toMatchObject({
        statusCode: 400,
        code: 'VALIDATION_ERROR',
      });

      expect(prismaMock.document.findMany).not.toHaveBeenCalled();
      expect(prismaMock.document.count).not.toHaveBeenCalled();
    });
  });

  describe('GET /api/documents/:id', () => {
    it('should return a document belonging to the authenticated organization', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/documents/${DOCUMENT_ID}`)
        .set('Cookie', sessionCookie)
        .expect(200);

      expect(response.body).toMatchObject({
        id: DOCUMENT_ID,
        title: CREATED_DOCUMENT.title,
      });

      expect(prismaMock.document.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            id: DOCUMENT_ID,
            organizationId: ORGANIZATION_ID,
          },
        }),
      );
    });

    it('should return DOCUMENT_NOT_FOUND when the document does not belong to the authenticated organization', async () => {
      prismaMock.document.findFirst.mockResolvedValue(null);

      const response = await request(app.getHttpServer())
        .get(`/api/documents/${DOCUMENT_ID}`)
        .set('Cookie', sessionCookie)
        .expect(404);

      expect(response.body).toMatchObject({
        statusCode: 404,
        code: 'DOCUMENT_NOT_FOUND',
        message: 'Document not found',
      });

      expect(prismaMock.document.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            id: DOCUMENT_ID,
            organizationId: ORGANIZATION_ID,
          },
        }),
      );
    });

    it('should reject access to an organization the user does not belong to', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/documents/${DOCUMENT_ID}`)
        .set('Cookie', sessionCookie)
        .set('x-organization-id', SECOND_ORGANIZATION_ID)
        .expect(403);

      expect(response.body).toMatchObject({
        statusCode: 403,
        code: 'FORBIDDEN',
      });

      expect(prismaMock.document.findFirst).not.toHaveBeenCalled();
    });
  });

  describe('PATCH /api/documents/:id', () => {
    it('should update a document belonging to the authenticated organization', async () => {
      const updatedDocument = {
        ...CREATED_DOCUMENT,
        title: 'Updated document title',
      };

      prismaMock.document.findFirst.mockResolvedValue(updatedDocument);

      const response = await request(app.getHttpServer())
        .patch(`/api/documents/${DOCUMENT_ID}`)
        .set('Cookie', sessionCookie)
        .send({ title: 'Updated document title' })
        .expect(200);

      expect(response.body).toMatchObject({
        id: DOCUMENT_ID,
        title: 'Updated document title',
      });

      expect(prismaMock.document.updateMany).toHaveBeenCalledWith({
        where: {
          id: DOCUMENT_ID,
          organizationId: ORGANIZATION_ID,
        },
        data: {
          title: 'Updated document title',
        },
      });
    });

    it('should return DOCUMENT_NOT_FOUND when updating a document outside the authenticated organization', async () => {
      prismaMock.document.updateMany.mockResolvedValue({ count: 0 });

      const response = await request(app.getHttpServer())
        .patch(`/api/documents/${DOCUMENT_ID}`)
        .set('Cookie', sessionCookie)
        .send({ title: 'Updated document title' })
        .expect(404);

      expect(response.body).toMatchObject({
        statusCode: 404,
        code: 'DOCUMENT_NOT_FOUND',
        message: 'Document not found',
      });

      expect(prismaMock.document.updateMany).toHaveBeenCalledWith({
        where: {
          id: DOCUMENT_ID,
          organizationId: ORGANIZATION_ID,
        },
        data: {
          title: 'Updated document title',
        },
      });

      expect(prismaMock.document.findFirst).not.toHaveBeenCalled();
    });
  });

  describe('DELETE /api/documents/:id', () => {
    it('should delete a document and its stored file within the authenticated organization', async () => {
      const response = await request(app.getHttpServer())
        .delete(`/api/documents/${DOCUMENT_ID}`)
        .set('Cookie', sessionCookie)
        .expect(204);

      expect(response.text).toBe('');

      expect(prismaMock.document.delete).toHaveBeenCalledExactlyOnceWith({
        where: {
          id: DOCUMENT_ID,
          organizationId: ORGANIZATION_ID,
        },
        select: {
          storageKey: true,
        },
      });

      expect(storageMock.delete).toHaveBeenCalledExactlyOnceWith(CREATED_DOCUMENT.storageKey);
    });

    it('should delete a legacy document without accessing storage', async () => {
      prismaMock.document.delete.mockResolvedValueOnce({
        storageKey: null,
      });

      await request(app.getHttpServer())
        .delete(`/api/documents/${DOCUMENT_ID}`)
        .set('Cookie', sessionCookie)
        .expect(204);

      expect(prismaMock.document.delete).toHaveBeenCalledOnce();
      expect(storageMock.delete).not.toHaveBeenCalled();
    });

    it('should reject a request without a session cookie', async () => {
      const response = await request(app.getHttpServer())
        .delete(`/api/documents/${DOCUMENT_ID}`)
        .expect(401);

      expect(response.body).toMatchObject({
        statusCode: 401,
        code: 'UNAUTHORIZED',
      });

      expect(prismaMock.document.delete).not.toHaveBeenCalled();
      expect(storageMock.delete).not.toHaveBeenCalled();
    });

    it('should reject deletion within an organization the user does not belong to', async () => {
      const response = await request(app.getHttpServer())
        .delete(`/api/documents/${DOCUMENT_ID}`)
        .set('Cookie', sessionCookie)
        .set('x-organization-id', SECOND_ORGANIZATION_ID)
        .expect(403);

      expect(response.body).toMatchObject({
        statusCode: 403,
        code: 'FORBIDDEN',
      });

      expect(prismaMock.document.delete).not.toHaveBeenCalled();
      expect(storageMock.delete).not.toHaveBeenCalled();
    });

    it('should return DOCUMENT_NOT_FOUND when the document does not exist in the authenticated organization', async () => {
      prismaMock.document.delete.mockRejectedValueOnce(
        new Prisma.PrismaClientKnownRequestError('Record not found', {
          code: 'P2025',
          clientVersion: '7.10.1',
        }),
      );

      const response = await request(app.getHttpServer())
        .delete(`/api/documents/${DOCUMENT_ID}`)
        .set('Cookie', sessionCookie)
        .expect(404);

      expect(response.body).toMatchObject({
        statusCode: 404,
        code: 'DOCUMENT_NOT_FOUND',
        message: 'Document not found',
      });

      expect(prismaMock.document.delete).toHaveBeenCalledExactlyOnceWith({
        where: {
          id: DOCUMENT_ID,
          organizationId: ORGANIZATION_ID,
        },
        select: {
          storageKey: true,
        },
      });

      expect(storageMock.delete).not.toHaveBeenCalled();
    });

    it('should return an internal server error when database deletion fails', async () => {
      prismaMock.document.delete.mockRejectedValueOnce(new Error('Database unavailable'));

      const response = await request(app.getHttpServer())
        .delete(`/api/documents/${DOCUMENT_ID}`)
        .set('Cookie', sessionCookie)
        .expect(500);

      expect(response.body).toMatchObject({
        statusCode: 500,
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Internal server error',
      });

      expect(storageMock.delete).not.toHaveBeenCalled();
    });

    it('should return DOCUMENT_FILE_CLEANUP_FAILED when storage deletion fails', async () => {
      storageMock.delete.mockRejectedValueOnce(new Error('Storage unavailable'));

      const response = await request(app.getHttpServer())
        .delete(`/api/documents/${DOCUMENT_ID}`)
        .set('Cookie', sessionCookie)
        .expect(500);

      expect(response.body).toMatchObject({
        statusCode: 500,
        code: 'DOCUMENT_FILE_CLEANUP_FAILED',
        message: 'Document record was deleted, but file cleanup failed',
      });

      expect(prismaMock.document.delete).toHaveBeenCalledOnce();

      expect(storageMock.delete).toHaveBeenCalledExactlyOnceWith(CREATED_DOCUMENT.storageKey);
    });

    it('should return DOCUMENT_NOT_FOUND when deleting an already deleted document', async () => {
      prismaMock.document.delete
        .mockResolvedValueOnce({
          storageKey: CREATED_DOCUMENT.storageKey,
        })
        .mockRejectedValueOnce(
          new Prisma.PrismaClientKnownRequestError('Record not found', {
            code: 'P2025',
            clientVersion: '7.10.1',
          }),
        );

      await request(app.getHttpServer())
        .delete(`/api/documents/${DOCUMENT_ID}`)
        .set('Cookie', sessionCookie)
        .expect(204);

      const response = await request(app.getHttpServer())
        .delete(`/api/documents/${DOCUMENT_ID}`)
        .set('Cookie', sessionCookie)
        .expect(404);

      expect(response.body).toMatchObject({
        statusCode: 404,
        code: 'DOCUMENT_NOT_FOUND',
      });

      expect(prismaMock.document.delete).toHaveBeenCalledTimes(2);

      expect(storageMock.delete).toHaveBeenCalledExactlyOnceWith(CREATED_DOCUMENT.storageKey);
    });
  });

  describe('GET /api/documents/:id/file', () => {
    it('should stream a file belonging to the authenticated organization', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/documents/${DOCUMENT_ID}/file`)
        .set('Cookie', sessionCookie)
        .buffer(true)
        .parse(binaryParser)
        .expect(200);

      expect(response.headers['content-type']).toContain('application/pdf');
      expect(response.headers['content-disposition']).toContain('attachment');
      expect(response.headers['content-disposition']).toContain('nestjs-testing.pdf');
      expect(response.headers['cache-control']).toBe('private, no-store');
      expect(response.headers['x-content-type-options']).toBe('nosniff');

      expect(response.body).toEqual(PDF_CONTENT);

      expect(prismaMock.document.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            id: DOCUMENT_ID,
            organizationId: ORGANIZATION_ID,
          },
          select: {
            fileName: true,
            mimeType: true,
            sizeBytes: true,
            storageKey: true,
          },
        }),
      );

      expect(storageMock.read).toHaveBeenCalledWith(CREATED_DOCUMENT.storageKey);
    });

    it('should reject a request without a session cookie', async () => {
      await request(app.getHttpServer()).get(`/api/documents/${DOCUMENT_ID}/file`).expect(401);

      expect(prismaMock.document.findFirst).not.toHaveBeenCalled();
      expect(storageMock.read).not.toHaveBeenCalled();
    });

    it('should return DOCUMENT_NOT_FOUND for a document outside the authenticated organization', async () => {
      prismaMock.document.findFirst.mockResolvedValue(null);

      const response = await request(app.getHttpServer())
        .get(`/api/documents/${DOCUMENT_ID}/file`)
        .set('Cookie', sessionCookie)
        .expect(404);

      expect(response.body).toMatchObject({
        code: 'DOCUMENT_NOT_FOUND',
        message: 'Document not found',
      });

      expect(storageMock.read).not.toHaveBeenCalled();
    });

    it('should return DOCUMENT_FILE_NOT_FOUND when the document has no storage key', async () => {
      prismaMock.document.findFirst.mockResolvedValue({
        ...CREATED_DOCUMENT,
        storageKey: null,
      });

      const response = await request(app.getHttpServer())
        .get(`/api/documents/${DOCUMENT_ID}/file`)
        .set('Cookie', sessionCookie)
        .expect(404);

      expect(response.body).toMatchObject({
        code: 'DOCUMENT_FILE_NOT_FOUND',
        message: 'Document file not found',
      });

      expect(storageMock.read).not.toHaveBeenCalled();
    });

    it('should return DOCUMENT_FILE_NOT_FOUND when the physical file is missing', async () => {
      storageMock.read.mockRejectedValue(
        Object.assign(new Error('File not found'), { code: 'ENOENT' }),
      );

      const response = await request(app.getHttpServer())
        .get(`/api/documents/${DOCUMENT_ID}/file`)
        .set('Cookie', sessionCookie)
        .expect(404);

      expect(response.body).toMatchObject({
        code: 'DOCUMENT_FILE_NOT_FOUND',
        message: 'Document file not found',
      });
    });
  });
});
