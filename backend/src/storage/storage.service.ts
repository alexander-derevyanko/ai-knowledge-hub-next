import type { Readable } from 'node:stream';

export abstract class StorageService {
  abstract save(content: Buffer): Promise<string>;

  abstract read(storageKey: string): Promise<Readable>;

  abstract delete(storageKey: string): Promise<void>;
}
