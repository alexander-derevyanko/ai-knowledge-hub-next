import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConfigService } from '@nestjs/config';
import { mkdtemp, readFile, readdir, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { PassThrough, type Readable } from 'node:stream';

import { LocalStorageService } from './local-storage.service.js';

async function readStream(stream: Readable): Promise<Buffer> {
  const chunks: Buffer[] = [];

  for await (const chunk of stream) {
    chunks.push(Buffer.from(chunk));
  }

  return Buffer.concat(chunks);
}

describe('LocalStorageService', () => {
  let service: LocalStorageService;
  let uploadsDirectory: string;

  beforeEach(async () => {
    uploadsDirectory = await mkdtemp(join(tmpdir(), 'akh-storage-'));

    const configService = {
      get: vi.fn().mockReturnValue(uploadsDirectory),
    } as unknown as ConfigService;

    service = new LocalStorageService(configService);
  });

  afterEach(async () => {
    await rm(uploadsDirectory, { recursive: true, force: true });
  });

  describe('save', () => {
    it('should save content and return a valid storage key', async () => {
      const content = Buffer.from('test document');

      const storageKey = await service.save(content);

      expect(storageKey).toMatch(/^[a-f0-9]{2}\/[a-f0-9-]{36}$/i);

      const savedContent = await readFile(resolve(uploadsDirectory, storageKey));

      expect(savedContent).toEqual(content);
    });
  });

  describe('saveStream', () => {
    it.each(['source error', 'cancellation'])(
      'removes a partial file after %s',
      async (failure) => {
        const source = new PassThrough();
        const controller = new AbortController();
        const saved = service.saveStream(source, controller.signal);
        // Register a rejection handler before inducing the failure.
        const result = saved.catch((error: unknown) => error);
        const bytes = Buffer.from('partial document');
        source.write(bytes);

        try {
          await vi.waitFor(async () => {
            const entries = await readdir(uploadsDirectory, {
              recursive: true,
              withFileTypes: true,
            });
            const file = entries.find((entry) => entry.isFile());
            expect(file).toBeDefined();
            if (!file) {
              return;
            }
            expect((await stat(join(file.parentPath, file.name))).size).toBe(bytes.length);
          });

          const error = new Error('Source failed');
          if (failure === 'source error') {
            source.destroy(error);
            expect(await result).toBe(error);
          } else {
            controller.abort();
            expect(await result).toMatchObject({ name: 'AbortError' });
          }
          const entries = await readdir(uploadsDirectory, { recursive: true, withFileTypes: true });
          expect(entries.some((entry) => entry.isFile())).toBe(false);
        } finally {
          source.destroy();
          await result;
        }
      },
    );
  });

  describe('read', () => {
    it('should return a readable stream with saved content', async () => {
      const content = Buffer.from('test document');
      const storageKey = await service.save(content);

      const stream = await service.read(storageKey);
      const result = await readStream(stream);

      expect(result).toEqual(content);
    });

    it('should reject an invalid storage key', async () => {
      await expect(() => service.read('../../outside.txt')).rejects.toThrow('Invalid storage key');
    });
  });

  describe('delete', () => {
    it('should delete the stored file', async () => {
      const content = Buffer.from('test document');
      const storageKey = await service.save(content);

      await service.delete(storageKey);

      await expect(readFile(resolve(uploadsDirectory, storageKey))).rejects.toMatchObject({
        code: 'ENOENT',
      });
    });

    it('should resolve successfully when the file has already been deleted', async () => {
      const storageKey = await service.save(Buffer.from('test document'));

      await service.delete(storageKey);

      await expect(service.delete(storageKey)).resolves.toBeUndefined();

      await expect(readFile(resolve(uploadsDirectory, storageKey))).rejects.toMatchObject({
        code: 'ENOENT',
      });
    });

    it('should reject an invalid storage key', async () => {
      await expect(service.delete('../../outside.txt')).rejects.toThrow('Invalid storage key');
    });
  });
});
