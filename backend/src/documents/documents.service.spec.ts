import { InternalServerErrorException, Logger, NotFoundException } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { PrismaService } from '../database/prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';
import type { StorageService } from '../storage/storage.service.js';

import { DocumentsService } from './documents.service.js';

const DOCUMENT_ID = 'document-1';
const ORGANIZATION_ID = 'organization-1';
const STORAGE_KEY = 'ab/ab123456-1234-4234-8234-123456789abc';

const DELETE_DOCUMENT_QUERY = {
  where: {
    id: DOCUMENT_ID,
    organizationId: ORGANIZATION_ID,
  },
  select: {
    storageKey: true,
  },
};

describe('DocumentsService', () => {
  const prismaMock = {
    document: {
      delete: vi.fn(),
    },
  };

  const storageMock = {
    delete: vi.fn(),
  };

  let service: DocumentsService;

  beforeEach(() => {
    vi.resetAllMocks();

    prismaMock.document.delete.mockResolvedValue({
      storageKey: STORAGE_KEY,
    });

    storageMock.delete.mockResolvedValue(undefined);

    service = new DocumentsService(
      prismaMock as unknown as PrismaService,
      storageMock as unknown as StorageService,
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('deleteDocument', () => {
    it('should delete the document and its stored file', async () => {
      await expect(service.deleteDocument(DOCUMENT_ID, ORGANIZATION_ID)).resolves.toBeUndefined();

      expect(prismaMock.document.delete).toHaveBeenCalledExactlyOnceWith(DELETE_DOCUMENT_QUERY);

      expect(storageMock.delete).toHaveBeenCalledExactlyOnceWith(STORAGE_KEY);
    });

    it('should delete the database record before deleting the stored file', async () => {
      await service.deleteDocument(DOCUMENT_ID, ORGANIZATION_ID);

      expect(prismaMock.document.delete).toHaveBeenCalledBefore(storageMock.delete);
    });

    it('should not delete the stored file before the database operation completes', async () => {
      let resolveDelete!: (document: { storageKey: string }) => void;

      prismaMock.document.delete.mockReturnValueOnce(
        new Promise<{ storageKey: string }>((resolve) => {
          resolveDelete = resolve;
        }),
      );

      const deletion = service.deleteDocument(DOCUMENT_ID, ORGANIZATION_ID);

      expect(prismaMock.document.delete).toHaveBeenCalledOnce();
      expect(storageMock.delete).not.toHaveBeenCalled();

      resolveDelete({
        storageKey: STORAGE_KEY,
      });

      await deletion;

      expect(storageMock.delete).toHaveBeenCalledExactlyOnceWith(STORAGE_KEY);
    });

    it('should delete a legacy document without accessing storage', async () => {
      prismaMock.document.delete.mockResolvedValueOnce({
        storageKey: null,
      });

      await expect(service.deleteDocument(DOCUMENT_ID, ORGANIZATION_ID)).resolves.toBeUndefined();

      expect(prismaMock.document.delete).toHaveBeenCalledExactlyOnceWith(DELETE_DOCUMENT_QUERY);

      expect(storageMock.delete).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when the document does not exist in the organization', async () => {
      const error = new Prisma.PrismaClientKnownRequestError('Record not found', {
        code: 'P2025',
        clientVersion: '7.10.1',
      });

      prismaMock.document.delete.mockRejectedValueOnce(error);

      const deletion = service.deleteDocument(DOCUMENT_ID, ORGANIZATION_ID);

      await expect(deletion).rejects.toBeInstanceOf(NotFoundException);

      await expect(deletion).rejects.toMatchObject({
        response: {
          code: 'DOCUMENT_NOT_FOUND',
          message: 'Document not found',
        },
      });

      expect(prismaMock.document.delete).toHaveBeenCalledExactlyOnceWith(DELETE_DOCUMENT_QUERY);

      expect(storageMock.delete).not.toHaveBeenCalled();
    });

    it('should propagate a database error without accessing storage', async () => {
      const error = new Error('Database unavailable');

      prismaMock.document.delete.mockRejectedValueOnce(error);

      await expect(service.deleteDocument(DOCUMENT_ID, ORGANIZATION_ID)).rejects.toBe(error);

      expect(storageMock.delete).not.toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException when file cleanup fails', async () => {
      vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});

      storageMock.delete.mockRejectedValueOnce(new Error('Storage unavailable'));

      const deletion = service.deleteDocument(DOCUMENT_ID, ORGANIZATION_ID);

      await expect(deletion).rejects.toBeInstanceOf(InternalServerErrorException);

      await expect(deletion).rejects.toMatchObject({
        response: {
          code: 'DOCUMENT_FILE_CLEANUP_FAILED',
          message: 'Document record was deleted, but file cleanup failed',
        },
      });

      expect(prismaMock.document.delete).toHaveBeenCalledOnce();

      expect(storageMock.delete).toHaveBeenCalledExactlyOnceWith(STORAGE_KEY);
    });

    it('should log the document id and storage key when file cleanup fails', async () => {
      const error = new Error('Storage unavailable');

      const loggerSpy = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});

      storageMock.delete.mockRejectedValueOnce(error);

      await expect(service.deleteDocument(DOCUMENT_ID, ORGANIZATION_ID)).rejects.toBeInstanceOf(
        InternalServerErrorException,
      );

      expect(loggerSpy).toHaveBeenCalledExactlyOnceWith(
        `Failed to delete stored file for document ${DOCUMENT_ID}: ${STORAGE_KEY}`,
        error.stack,
      );
    });
  });
});
