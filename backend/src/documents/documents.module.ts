import { Module } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';

import { AuthModule } from '../auth/auth.module.js';
import { PrismaModule } from '../database/prisma.module.js';
import { StorageModule } from '../storage/storage.module.js';
import { StorageService } from '../storage/storage.service.js';
import { DocumentUploadCleanupInterceptor } from './document-upload-cleanup.interceptor.js';
import { DocumentUploadStorage } from './document-upload.storage.js';
import { DocumentsController } from './documents.controller.js';
import { DocumentsService } from './documents.service.js';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    StorageModule,
    MulterModule.registerAsync({
      imports: [StorageModule],
      inject: [StorageService],
      useFactory: (storage: StorageService) => ({ storage: new DocumentUploadStorage(storage) }),
    }),
  ],
  controllers: [DocumentsController],
  providers: [DocumentsService, DocumentUploadCleanupInterceptor],
})
export class DocumentsModule {}
