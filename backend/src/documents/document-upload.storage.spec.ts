import type { Request } from 'express';
import { Readable, Writable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { describe, expect, it } from 'vitest';

import type { StorageService } from '../storage/storage.service.js';
import { DocumentUploadStorage } from './document-upload.storage.js';

describe('DocumentUploadStorage', () => {
  it('applies backpressure while the destination is stalled', async () => {
    const totalBytes = 8 * 1024 * 1024;
    const chunk = Buffer.alloc(16 * 1024, 'a');
    let produced = 0;
    let releaseWrite: () => void = () => {};
    let startedWrite: () => void = () => {};
    const stalled = new Promise<void>((resolve) => {
      startedWrite = resolve;
    });
    const source = new Readable({
      read() {
        if (produced === totalBytes) {
          this.push(null);
          return;
        }
        produced += chunk.length;
        this.push(chunk);
      },
    });
    const storage = {
      async saveStream(content: Readable) {
        let first = true;
        await pipeline(
          content,
          new Writable({
            write(_chunk, _encoding, callback) {
              if (first) {
                first = false;
                releaseWrite = () => callback();
                startedWrite();
                return;
              }
              callback();
            },
          }),
        );
        return 'key';
      },
    } as unknown as StorageService;
    const engine = new DocumentUploadStorage(storage);
    const file = { originalname: 'test.txt', stream: source } as Express.Multer.File;
    const complete = new Promise<void>((resolve, reject) => {
      engine._handleFile({} as Request, file, (error) => (error ? reject(error) : resolve()));
    });

    await stalled;
    await new Promise<void>((resolve) => setImmediate(resolve));
    expect(produced).toBeLessThan(1024 * 1024);
    releaseWrite();
    await complete;
    expect(produced).toBe(totalBytes);
  });
});
