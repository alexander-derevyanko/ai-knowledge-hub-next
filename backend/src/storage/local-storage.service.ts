import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { open, mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';
import { randomUUID } from 'node:crypto';
import type { Readable } from 'node:stream';

import { StorageService } from './storage.service.js';

const STORAGE_KEY_PATTERN =
  /^([a-f0-9]{2})\/([a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})$/i;

@Injectable()
export class LocalStorageService extends StorageService {
  private readonly uploadsDirectory: string;

  constructor(configService: ConfigService) {
    super();

    this.uploadsDirectory = resolve(
      process.cwd(),
      configService.get<string>('UPLOADS_DIR') ?? './storage/uploads',
    );
  }

  async save(content: Buffer): Promise<string> {
    const fileId = randomUUID();
    const storageKey = `${fileId.slice(0, 2)}/${fileId}`;

    const filePath = this.resolveStoragePath(storageKey);

    await mkdir(dirname(filePath), { recursive: true });
    await writeFile(filePath, content, { flag: 'wx' });

    return storageKey;
  }

  async read(storageKey: string): Promise<Readable> {
    const filePath = this.resolveStoragePath(storageKey);
    const fileHandle = await open(filePath, 'r');

    return fileHandle.createReadStream();
  }

  async delete(storageKey: string): Promise<void> {
    const filePath = this.resolveStoragePath(storageKey);

    await rm(filePath, { force: true });
  }

  private resolveStoragePath(storageKey: string): string {
    const match = STORAGE_KEY_PATTERN.exec(storageKey);

    if (!match || match[1] !== match[2].slice(0, 2)) {
      throw new Error('Invalid storage key');
    }

    const filePath = resolve(this.uploadsDirectory, storageKey);

    if (!filePath.startsWith(`${this.uploadsDirectory}${sep}`)) {
      throw new Error('Invalid storage path');
    }

    return filePath;
  }
}
