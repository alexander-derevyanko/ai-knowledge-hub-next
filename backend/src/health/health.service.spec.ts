import { afterEach, describe, expect, it, vi } from 'vitest';

import type { PrismaService } from '../database/prisma.service.js';
import type { RedisService } from '../redis/redis.service.js';
import { HealthService } from './health.service.js';

function setup() {
  const prisma = { $queryRaw: vi.fn().mockResolvedValue([{ '?column?': 1 }]) };
  const redis = { ping: vi.fn().mockResolvedValue('PONG') };
  const service = new HealthService(
    prisma as unknown as PrismaService,
    redis as unknown as RedisService,
  );
  return { service, prisma, redis };
}

afterEach(() => vi.useRealTimers());

describe('HealthService', () => {
  it('preserves liveness and reports readiness', async () => {
    const { service } = setup();
    expect(service.check()).toEqual({ status: 'ok', service: 'ai-knowledge-hub-api' });
    await expect(service.ready()).resolves.toEqual({ status: 'ok' });
  });

  it.each(['database', 'redis'])(
    'reports failure and recovers after %s recovers',
    async (dependency) => {
      const { service, prisma, redis } = setup();
      const operation = dependency === 'database' ? prisma.$queryRaw : redis.ping;
      operation.mockRejectedValueOnce(new Error('private details'));
      await expect(service.ready()).rejects.toThrow('Service unavailable');
      await expect(service.ready()).resolves.toEqual({ status: 'ok' });
    },
  );

  it('bounds latency and reuses stuck operations until they settle', async () => {
    vi.useFakeTimers();
    const { service, prisma, redis } = setup();
    let release!: () => void;
    let releaseRedis!: (value: string) => void;
    prisma.$queryRaw.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          release = resolve;
        }),
    );
    redis.ping.mockImplementationOnce(
      () =>
        new Promise<string>((resolve) => {
          releaseRedis = resolve;
        }),
    );
    const first = service.ready();
    const second = service.ready();
    const outcomes = Promise.allSettled([first, second]);
    await vi.advanceTimersByTimeAsync(2000);
    expect((await outcomes).map((result) => result.status)).toEqual(['rejected', 'rejected']);
    const third = service.ready();
    const thirdOutcome = Promise.allSettled([third]);
    await vi.advanceTimersByTimeAsync(2000);
    expect((await thirdOutcome)[0].status).toBe('rejected');
    expect(prisma.$queryRaw).toHaveBeenCalledTimes(1);
    expect(redis.ping).toHaveBeenCalledTimes(1);
    release();
    releaseRedis('PONG');
    await vi.runAllTimersAsync();
    await expect(service.ready()).resolves.toEqual({ status: 'ok' });
  });

  it('removes probe listeners after every timeout while operations remain stalled', async () => {
    vi.useFakeTimers();
    const { service, prisma, redis } = setup();
    const databaseOperation = new Promise<never>(() => {});
    const redisOperation = new Promise<never>(() => {});
    const databaseThen = vi.spyOn(databaseOperation, 'then');
    const redisThen = vi.spyOn(redisOperation, 'then');
    prisma.$queryRaw.mockReturnValue(databaseOperation);
    redis.ping.mockReturnValue(redisOperation);
    const checks = service as unknown as {
      databaseCheck: { listeners: Set<unknown> };
      redisCheck: { listeners: Set<unknown> };
    };

    let initialDatabaseHandlers = 0;
    let initialRedisHandlers = 0;
    for (let i = 0; i < 25; i++) {
      const outcome = service.ready().catch(() => undefined);
      expect(checks.databaseCheck.listeners.size).toBe(1);
      expect(checks.redisCheck.listeners.size).toBe(1);
      await vi.advanceTimersByTimeAsync(2000);
      await outcome;
      if (i === 0) {
        initialDatabaseHandlers = databaseThen.mock.calls.length;
        initialRedisHandlers = redisThen.mock.calls.length;
      }
      expect(databaseThen).toHaveBeenCalledTimes(initialDatabaseHandlers);
      expect(redisThen).toHaveBeenCalledTimes(initialRedisHandlers);
      expect(checks.databaseCheck.listeners.size).toBe(0);
      expect(checks.redisCheck.listeners.size).toBe(0);
    }
    expect(prisma.$queryRaw).toHaveBeenCalledTimes(1);
    expect(redis.ping).toHaveBeenCalledTimes(1);
    expect(initialDatabaseHandlers).toBeGreaterThan(0);
    expect(initialRedisHandlers).toBeGreaterThan(0);
  });
});
