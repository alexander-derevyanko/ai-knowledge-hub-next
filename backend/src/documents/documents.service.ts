import {
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type { Readable } from 'node:stream';

import { StorageService } from '../storage/storage.service.js';
import { getDocumentFileMetadata } from './utils/get-document-file-metadata.js';
import { PrismaService } from '../database/prisma.service.js';
import { Prisma, type DocumentCategory, type DocumentStatus } from '../generated/prisma/client.js';

type DocumentsModuleInfo = {
  name: string;
  status: 'initialized';
};

export type DocumentSortField = 'createdAt' | 'updatedAt' | 'title';

export type SortOrder = 'asc' | 'desc';

export type FindAllDocumentsInput = {
  page?: number;
  limit?: number;
  search?: string;
  category?: DocumentCategory;
  status?: DocumentStatus;
  sortBy?: DocumentSortField;
  sortOrder?: SortOrder;
};

export type CreateDocumentInput = {
  title: string;
  category: DocumentCategory;
  file: Express.Multer.File;
  organizationId: string;
  uploadedById: string;
};

export type UpdateDocumentInput = {
  title?: string;
};

export type DocumentFile = {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  stream: Readable;
};

function isFileNotFoundError(error: unknown): boolean {
  return error instanceof Error && 'code' in error && error.code === 'ENOENT';
}

@Injectable()
export class DocumentsService {
  private readonly logger = new Logger(DocumentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storageService: StorageService,
  ) {}

  getModuleInfo(): DocumentsModuleInfo {
    return {
      name: 'documents',
      status: 'initialized',
    };
  }

  async findAll(organizationId: string, input: FindAllDocumentsInput) {
    const page = input.page ?? 1;
    const limit = input.limit ?? 10;

    const skip = (page - 1) * limit;

    const search = input.search?.trim();

    const where: Prisma.DocumentWhereInput = {
      organizationId,
      ...(input.category && { category: input.category }),
      ...(input.status && { status: input.status }),
      ...(search && {
        OR: [
          {
            title: {
              contains: search,
              mode: 'insensitive',
            },
          },
          {
            fileName: {
              contains: search,
              mode: 'insensitive',
            },
          },
        ],
      }),
    };

    const sortBy = input.sortBy ?? 'createdAt';
    const sortOrder = input.sortOrder ?? 'desc';

    const orderBy: Prisma.DocumentOrderByWithRelationInput[] = [
      { [sortBy]: sortOrder },
      { id: sortOrder },
    ];

    const [documents, total] = await this.prisma.$transaction([
      this.prisma.document.findMany({
        where,
        select: {
          id: true,
          title: true,
          category: true,
          status: true,
          type: true,
          fileName: true,
          mimeType: true,
          sizeBytes: true,
          createdAt: true,
          updatedAt: true,
        },
        skip,
        take: limit,
        orderBy,
      }),
      this.prisma.document.count({ where }),
    ]);

    return {
      data: documents,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string, organizationId: string) {
    const document = await this.prisma.document.findFirst({
      where: { id, organizationId },
      select: {
        id: true,
        title: true,
        category: true,
        status: true,
        type: true,
        fileName: true,
        mimeType: true,
        sizeBytes: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!document) {
      throw new NotFoundException({
        code: 'DOCUMENT_NOT_FOUND',
        message: 'Document not found',
      });
    }

    return document;
  }

  async getFile(id: string, organizationId: string): Promise<DocumentFile> {
    const document = await this.prisma.document.findFirst({
      where: { id, organizationId },
      select: {
        fileName: true,
        mimeType: true,
        sizeBytes: true,
        storageKey: true,
      },
    });

    if (!document) {
      throw new NotFoundException({
        code: 'DOCUMENT_NOT_FOUND',
        message: 'Document not found',
      });
    }

    if (!document.storageKey) {
      throw new NotFoundException({
        code: 'DOCUMENT_FILE_NOT_FOUND',
        message: 'Document file not found',
      });
    }

    try {
      const stream = await this.storageService.read(document.storageKey);

      return {
        fileName: document.fileName,
        mimeType: document.mimeType,
        sizeBytes: document.sizeBytes,
        stream,
      };
    } catch (error) {
      if (isFileNotFoundError(error)) {
        throw new NotFoundException({
          code: 'DOCUMENT_FILE_NOT_FOUND',
          message: 'Document file not found',
        });
      }

      throw error;
    }
  }

  async createDocument(input: CreateDocumentInput) {
    const fileMetadata = getDocumentFileMetadata(input.file);

    const storageKey = await this.storageService.save(input.file.buffer);

    try {
      return await this.prisma.document.create({
        data: {
          title: input.title,
          category: input.category,
          type: fileMetadata.type,
          fileName: fileMetadata.fileName,
          mimeType: fileMetadata.mimeType,
          sizeBytes: fileMetadata.sizeBytes,
          storageKey,
          organizationId: input.organizationId,
          uploadedById: input.uploadedById,
        },
        select: {
          id: true,
          title: true,
          category: true,
          type: true,
          status: true,
          fileName: true,
          mimeType: true,
          sizeBytes: true,
          createdAt: true,
          updatedAt: true,
        },
      });
    } catch (error) {
      try {
        await this.storageService.delete(storageKey);
      } catch (cleanupError) {
        this.logger.error(
          `Failed to clean up uploaded file: ${storageKey}`,
          cleanupError instanceof Error ? cleanupError.stack : undefined,
        );
      }

      throw error;
    }
  }

  async updateDocument(id: string, organizationId: string, input: UpdateDocumentInput) {
    const result = await this.prisma.document.updateMany({
      where: {
        id,
        organizationId,
      },
      data: {
        title: input.title,
      },
    });

    if (result.count === 0) {
      throw new NotFoundException({
        code: 'DOCUMENT_NOT_FOUND',
        message: 'Document not found',
      });
    }

    return this.prisma.document.findFirst({
      where: {
        id,
        organizationId,
      },
      select: {
        id: true,
        title: true,
        category: true,
        type: true,
        status: true,
        fileName: true,
        mimeType: true,
        sizeBytes: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async deleteDocument(id: string, organizationId: string): Promise<void> {
    let document: { storageKey: string | null };

    try {
      document = await this.prisma.document.delete({
        where: {
          id,
          organizationId,
        },
        select: {
          storageKey: true,
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new NotFoundException({
          code: 'DOCUMENT_NOT_FOUND',
          message: 'Document not found',
        });
      }

      throw error;
    }

    if (!document.storageKey) {
      return;
    }

    try {
      await this.storageService.delete(document.storageKey);
    } catch (error) {
      // TODO(Week 7): Persist failed cleanup tasks and retry them
      // using a reliable background job mechanism.
      this.logger.error(
        `Failed to delete stored file for document ${id}: ${document.storageKey}`,
        error instanceof Error ? error.stack : undefined,
      );

      throw new InternalServerErrorException({
        code: 'DOCUMENT_FILE_CLEANUP_FAILED',
        message: 'Document record was deleted, but file cleanup failed',
      });
    }
  }
}
