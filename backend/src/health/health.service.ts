import { Injectable, ServiceUnavailableException } from '@nestjs/common';

import { PrismaService } from '../database/prisma.service.js';
import { RedisService } from '../redis/redis.service.js';

const READINESS_TIMEOUT_MS = 2000;

interface DependencyCheck {
  listeners: Set<(healthy: boolean) => void>;
}

@Injectable()
export class HealthService {
  private databaseCheck?: DependencyCheck;
  private redisCheck?: DependencyCheck;

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  check(): { status: string; service: string } {
    return {
      status: 'ok',
      service: 'ai-knowledge-hub-api',
    };
  }

  private startCheck(operation: () => Promise<unknown>, clear: () => void): DependencyCheck {
    const check: DependencyCheck = { listeners: new Set() };
    const finish = (healthy: boolean) => {
      clear();
      for (const listener of check.listeners) {
        listener(healthy);
      }
      check.listeners.clear();
    };
    void Promise.resolve()
      .then(operation)
      .then(
        () => finish(true),
        () => finish(false),
      );
    return check;
  }

  ready(): Promise<{ status: string }> {
    this.databaseCheck ??= this.startCheck(
      () => this.prisma.$queryRaw`SELECT 1`,
      () => {
        this.databaseCheck = undefined;
      },
    );
    this.redisCheck ??= this.startCheck(
      async () => {
        if ((await this.redis.ping()) !== 'PONG') {
          throw new Error('Unexpected Redis response');
        }
      },
      () => {
        this.redisCheck = undefined;
      },
    );
    const checks = [this.databaseCheck, this.redisCheck];

    return new Promise((resolve, reject) => {
      let remaining = checks.length;
      const finish = (healthy: boolean) => {
        clearTimeout(timer);
        for (const check of checks) {
          check.listeners.delete(onResult);
        }
        if (healthy) {
          resolve({ status: 'ok' });
        } else {
          reject(new ServiceUnavailableException('Service unavailable'));
        }
      };
      const onResult = (healthy: boolean) => {
        if (!healthy) {
          finish(false);
        } else if (--remaining === 0) {
          finish(true);
        }
      };
      const timer = setTimeout(() => finish(false), READINESS_TIMEOUT_MS);
      for (const check of checks) {
        check.listeners.add(onResult);
      }
    });
  }
}
