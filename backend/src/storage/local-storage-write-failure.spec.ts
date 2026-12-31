import { ConfigService } from '@nestjs/config';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PassThrough } from 'node:stream';
import { afterEach, describe, expect, it, vi } from 'vitest';

const failure = new Error('Destination write failed');

vi.mock('node:fs/promises', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:fs/promises')>();

  return {
    ...actual,
    open: async (...args: Parameters<typeof actual.open>) => {
      const handle = await actual.open(...args);
      const createWriteStream = handle.createWriteStream.bind(handle);

      handle.createWriteStream = (...options) => {
        const stream = createWriteStream(...options);
        const write = stream._write.bind(stream);
        let writes = 0;

        stream._write = (chunk, encoding, callback) => {
          writes += 1;
          if (writes === 2) {
            callback(failure);
            return;
          }

          write(chunk, encoding, callback);
        };

        return stream;
      };

      return handle;
    },
  };
});

import { LocalStorageService } from './local-storage.service.js';

describe('LocalStorageService destination failure', () => {
  let uploadsDirectory: string | undefined;

  afterEach(async () => {
    if (uploadsDirectory) {
      await rm(uploadsDirectory, { recursive: true, force: true });
    }
  });

  it('deletes the actual partial file when a later destination write fails', async () => {
    uploadsDirectory = await mkdtemp(join(tmpdir(), 'akh-storage-write-failure-'));
    const directory = uploadsDirectory;
    const service = new LocalStorageService(new ConfigService({ UPLOADS_DIR: directory }));
    const source = new PassThrough();
    const result = service.saveStream(source).catch((error: unknown) => error);
    const firstChunk = Buffer.from('first chunk');
    source.write(firstChunk);

    try {
      await vi.waitFor(async () => {
        const entries = await readdir(directory, { recursive: true, withFileTypes: true });
        const file = entries.find((entry) => entry.isFile());
        expect(file).toBeDefined();
        if (file) {
          expect(await readFile(join(file.parentPath, file.name))).toEqual(firstChunk);
        }
      });

      source.end('second chunk');
      expect(await result).toBe(failure);
      const entries = await readdir(directory, { recursive: true, withFileTypes: true });
      expect(entries.some((entry) => entry.isFile())).toBe(false);
    } finally {
      source.destroy();
      await result;
    }
  });
});
