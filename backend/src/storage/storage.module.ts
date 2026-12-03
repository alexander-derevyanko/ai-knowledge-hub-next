import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { LocalStorageService } from './local-storage.service.js';
import { StorageService } from './storage.service.js';

@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: StorageService,
      useClass: LocalStorageService,
    },
  ],
  exports: [StorageService],
})
export class StorageModule {}
