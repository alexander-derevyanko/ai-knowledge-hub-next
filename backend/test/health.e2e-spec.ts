import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';

import { createTestApp } from './helpers/create-test-app.js';

const prisma = { $queryRaw: vi.fn().mockResolvedValue([{ value: 1 }]) };
const redis = { ping: vi.fn().mockResolvedValue('PONG') };

describe('health HTTP endpoints', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp({ prisma, redis });
  });
  afterAll(async () => {
    await app.close();
  });

  it('preserves liveness and reports readiness', async () => {
    await request(app.getHttpServer())
      .get('/api/health')
      .expect(200)
      .expect({ status: 'ok', service: 'ai-knowledge-hub-api' });
    await request(app.getHttpServer())
      .get('/api/health/ready')
      .expect(200)
      .expect({ status: 'ok' });
  });

  it('returns a generic 503 and recovers', async () => {
    redis.ping.mockRejectedValueOnce(new Error('private details'));
    const response = await request(app.getHttpServer()).get('/api/health/ready').expect(503);
    expect(response.body.message).toBe('Service unavailable');
    expect(JSON.stringify(response.body)).not.toContain('private details');
    await request(app.getHttpServer()).get('/api/health').expect(200);
    await request(app.getHttpServer()).get('/api/health/ready').expect(200);
  });

  it('times out concurrent requests without starting additional stuck checks, then recovers', async () => {
    let release!: (value: string) => void;
    redis.ping.mockClear().mockImplementationOnce(
      () =>
        new Promise<string>((resolve) => {
          release = resolve;
        }),
    );
    await Promise.all([
      request(app.getHttpServer()).get('/api/health/ready').expect(503),
      request(app.getHttpServer()).get('/api/health/ready').expect(503),
    ]);
    expect(redis.ping).toHaveBeenCalledTimes(1);
    release('PONG');
    await new Promise((resolve) => setImmediate(resolve));
    await request(app.getHttpServer()).get('/api/health/ready').expect(200);
  }, 10000);
});
