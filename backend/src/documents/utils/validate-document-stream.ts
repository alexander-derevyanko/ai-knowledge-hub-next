import { BadRequestException } from '@nestjs/common';
import { basename, extname } from 'node:path';
import { Transform } from 'node:stream';

import { DocumentType } from '../../generated/prisma/client.js';

type FileType = { type: DocumentType; mimeType: string; signature?: Buffer };

export type DocumentFileMetadata = {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  type: DocumentType;
};

const FILE_TYPES: Readonly<Partial<Record<string, FileType>>> = {
  '.pdf': {
    type: DocumentType.PDF,
    mimeType: 'application/pdf',
    signature: Buffer.from('%PDF-'),
  },
  '.docx': {
    type: DocumentType.DOCX,
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    signature: Buffer.from([0x50, 0x4b, 0x03, 0x04]),
  },
  '.txt': {
    type: DocumentType.TXT,
    mimeType: 'text/plain',
  },
  '.md': {
    type: DocumentType.MD,
    mimeType: 'text/markdown',
  },
};

export function validateDocumentStream(originalName: string) {
  const fileName = basename(originalName.replace(/\\/g, '/'));
  const fileType = FILE_TYPES[extname(fileName).toLowerCase()];
  const signature = fileType?.signature;
  const decoder = fileType && !signature ? new TextDecoder('utf-8', { fatal: true }) : undefined;
  let sizeBytes = 0;
  let invalid = false;

  const stream = new Transform({
    transform(chunk: Buffer, _encoding, callback) {
      if (!invalid && signature && sizeBytes < signature.length) {
        const prefix = signature.subarray(sizeBytes, sizeBytes + chunk.length);
        invalid = !prefix.equals(chunk.subarray(0, prefix.length));
      }

      if (!invalid && decoder) {
        try {
          decoder.decode(chunk, { stream: true });
          invalid = chunk.includes(0);
        } catch {
          invalid = true;
        }
      }

      sizeBytes += chunk.length;

      // Drain rejected content so Multer can still enforce multipart limits and
      // Nest can validate the full DTO before reporting a content error.
      callback(null, fileType && !invalid ? chunk : undefined);
    },
    flush(callback) {
      if (!invalid && decoder) {
        try {
          decoder.decode();
        } catch {
          invalid = true;
        }
      }

      callback();
    },
  });

  function result(): DocumentFileMetadata | BadRequestException {
    if (!fileType) {
      return new BadRequestException({
        code: 'UNSUPPORTED_FILE_TYPE',
        message: 'The uploaded file type is not supported',
      });
    }

    if (invalid || (signature && sizeBytes < signature.length)) {
      return new BadRequestException({
        code: 'INVALID_FILE_CONTENT',
        message: 'The uploaded file content does not match its extension',
      });
    }

    return { fileName, mimeType: fileType.mimeType, sizeBytes, type: fileType.type };
  }

  return { stream, result };
}
