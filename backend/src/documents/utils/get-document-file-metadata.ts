import { BadRequestException } from '@nestjs/common';
import { basename, extname } from 'node:path';

import { DocumentType } from '../../generated/prisma/client.js';

type DocumentFileMetadata = {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  type: DocumentType;
};

const FILE_TYPES: Record<string, { type: DocumentType; mimeType: string }> = {
  '.pdf': {
    type: DocumentType.PDF,
    mimeType: 'application/pdf',
  },
  '.docx': {
    type: DocumentType.DOCX,
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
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

function isPdf(buffer: Buffer): boolean {
  return buffer.subarray(0, 5).toString() === '%PDF-';
}

function isZip(buffer: Buffer): boolean {
  return (
    buffer.length >= 4 &&
    buffer[0] === 0x50 &&
    buffer[1] === 0x4b &&
    buffer[2] === 0x03 &&
    buffer[3] === 0x04
  );
}

function isUtf8Text(buffer: Buffer): boolean {
  if (buffer.includes(0)) {
    return false;
  }

  try {
    new TextDecoder('utf-8', { fatal: true }).decode(buffer);

    return true;
  } catch {
    return false;
  }
}

export function getDocumentFileMetadata(file: Express.Multer.File): DocumentFileMetadata {
  // Normalize path separators before extracting the user-visible filename.
  const fileName = basename(file.originalname.replace(/\\/g, '/'));
  const extension = extname(fileName).toLowerCase();
  const fileType = FILE_TYPES[extension];

  if (!fileType) {
    throw new BadRequestException({
      code: 'UNSUPPORTED_FILE_TYPE',
      message: 'The uploaded file type is not supported',
    });
  }

  const isValid =
    extension === '.pdf'
      ? isPdf(file.buffer)
      : extension === '.docx'
        ? isZip(file.buffer)
        : isUtf8Text(file.buffer);

  if (!isValid) {
    throw new BadRequestException({
      code: 'INVALID_FILE_CONTENT',
      message: 'The uploaded file content does not match its extension',
    });
  }

  return {
    fileName,
    mimeType: fileType.mimeType,
    sizeBytes: file.size,
    type: fileType.type,
  };
}
