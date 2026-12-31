import { Injectable } from '@nestjs/common';
import type { CallHandler, ExecutionContext, NestInterceptor } from '@nestjs/common';
import type { Request } from 'express';
import { catchError } from 'rxjs';

import type { UploadedDocument } from './document-upload.storage.js';

@Injectable()
export class DocumentUploadCleanupInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler) {
    const request = context.switchToHttp().getRequest<Request & { file?: UploadedDocument }>();

    return next.handle().pipe(
      catchError(async (error: unknown) => {
        // Multer handles parser failures. A completed file can still need
        // cleanup when DTO validation, organization resolution or creation fails.
        await request.file?.upload.discard().catch(() => {
          // The storage engine logs the cleanup failure.
        });

        throw error;
      }),
    );
  }
}
