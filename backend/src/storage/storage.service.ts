import type { Readable } from 'node:stream';

export abstract class StorageService {
  abstract save(content: Buffer): Promise<string>;

  abstract saveStream(content: Readable, signal?: AbortSignal): Promise<string>;

  abstract read(storageKey: string): Promise<Readable>;

  /**
   * Deletes a stored file.
   * Resolves successfully if the file does not exist.
   */
  abstract delete(storageKey: string): Promise<void>;
}
