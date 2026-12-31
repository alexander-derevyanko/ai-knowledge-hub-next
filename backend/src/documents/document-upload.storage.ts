import { BadRequestException, Logger } from '@nestjs/common';
import type { Request } from 'express';
import type { StorageEngine } from 'multer';

import type { StorageService } from '../storage/storage.service.js';
import { validateDocumentStream } from './utils/validate-document-stream.js';
import type { DocumentFileMetadata } from './utils/validate-document-stream.js';

export type DocumentUpload = {
  storageKey: string;
  metadata: DocumentFileMetadata | BadRequestException;
  discard: () => Promise<void>;
};

export type UploadedDocument = {
  upload: DocumentUpload;
};

export class DocumentUploadStorage implements StorageEngine {
  private readonly logger = new Logger(DocumentUploadStorage.name);

  constructor(private readonly storage: StorageService) {}

  _handleFile(
    request: Request,
    file: Express.Multer.File,
    callback: (error: unknown, info?: Partial<Express.Multer.File>) => void,
  ): void {
    void this.store(request, file).then(
      (info) => callback(null, info),
      (error: unknown) => callback(error),
    );
  }

  _removeFile(
    _request: Request,
    file: Express.Multer.File & UploadedDocument,
    callback: (error: Error | null) => void,
  ): void {
    void file.upload.discard().then(
      () => callback(null),
      (error: unknown) =>
        callback(
          error instanceof Error ? error : new Error('Upload cleanup failed', { cause: error }),
        ),
    );
  }

  private async store(request: Request, file: Express.Multer.File) {
    const validation = validateDocumentStream(file.originalname);
    const controller = new AbortController();
    const abort = () => controller.abort();
    const onStreamError = (error: Error) => controller.abort(error);
    const response = request.res;

    response?.once('close', abort);
    file.stream.once('limit', abort);
    file.stream.once('error', onStreamError);

    if (response?.destroyed || (request.destroyed && !request.complete)) {
      abort();
    }

    try {
      // Keep Multer's source outside the storage pipeline. A destination
      // failure must reach Multer via the callback after storage has cleaned up.
      const save = this.storage.saveStream(validation.stream, controller.signal);
      file.stream.pipe(validation.stream);
      const storageKey = await save;
      const metadata = validation.result();

      let cleanup: Promise<void> | undefined;
      const discard = () =>
        (cleanup ??= this.storage.delete(storageKey).catch((error: unknown) => {
          this.logger.error(
            `Failed to clean up uploaded file: ${storageKey}`,
            error instanceof Error ? error.stack : undefined,
          );
          throw error;
        }));

      if (controller.signal.aborted) {
        await discard();
        controller.signal.throwIfAborted();
      }

      const info: Partial<Express.Multer.File> & UploadedDocument = {
        size: metadata instanceof BadRequestException ? undefined : metadata.sizeBytes,
        upload: { storageKey, metadata, discard },
      };

      return info;
    } finally {
      file.stream.unpipe(validation.stream);
      file.stream.off('error', onStreamError);
      file.stream.off('limit', abort);
      response?.off('close', abort);
    }
  }
}
