import { BadRequestException } from '@nestjs/common';
import { Readable, Writable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { describe, expect, it } from 'vitest';

import { validateDocumentStream } from './validate-document-stream.js';

async function validate(name: string, chunks: Buffer[]) {
  const content = validateDocumentStream(name);
  const written: Buffer[] = [];
  await pipeline(
    Readable.from(chunks),
    content.stream,
    new Writable({
      write(chunk: Buffer, _encoding, callback) {
        written.push(chunk);
        callback();
      },
    }),
  );
  return { result: content.result(), written: Buffer.concat(written) };
}

describe('streaming document validation', () => {
  it.each([
    { name: 'file.PDF', bytes: Buffer.from('%PDF-1.7'), type: 'PDF', mime: 'application/pdf' },
    {
      name: 'file.docx',
      bytes: Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x00]),
      type: 'DOCX',
      mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    },
    { name: 'file.md', bytes: Buffer.from('€🙂'), type: 'MD', mime: 'text/markdown' },
    { name: 'file.txt', bytes: Buffer.alloc(0), type: 'TXT', mime: 'text/plain' },
  ])(
    'validates $name one byte at a time and preserves its bytes',
    async ({ name, bytes, type, mime }) => {
      const { result, written } = await validate(
        `some\\folder/${name}`,
        Array.from(bytes, (byte) => Buffer.from([byte])),
      );

      expect(result).toEqual({ fileName: name, type, mimeType: mime, sizeBytes: bytes.length });
      expect(written).toEqual(bytes);
    },
  );

  it.each([
    ['short.pdf', [Buffer.from('%PD')]],
    ['bad.docx', [Buffer.from([0x50, 0x4b]), Buffer.from([0x03, 0x05])]],
    ['incomplete.md', [Buffer.from('valid'), Buffer.from([0xe2]), Buffer.from([0x82])]],
    ['invalid.txt', [Buffer.from([0xe2]), Buffer.from([0x20])]],
    ['nul.txt', [Buffer.from('valid'), Buffer.from([0x00])]],
  ])('rejects invalid content in %s including at EOF', async (name, chunks) => {
    const { result } = await validate(name, chunks);
    expect(result).toBeInstanceOf(BadRequestException);
    if (result instanceof BadRequestException) {
      expect(result.getResponse()).toMatchObject({ code: 'INVALID_FILE_CONTENT' });
    }
  });
});
