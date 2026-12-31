import { expect, test } from '@playwright/test';

import { createDocument } from '../../src/features/documents/api/documentsApi';
import { ApiError } from '../../src/shared/api/apiError';
import { DocumentCategory } from '../../src/shared/types/document';

test('upload preserves structured errors and reports actual transfer progress', async () => {
  const original = globalThis.XMLHttpRequest;
  class FakeRequest {
    static current: FakeRequest;
    upload: {
      onprogress?: (event: ProgressEvent) => void;
      onload?: () => void;
    } = {};
    status = 400;
    responseText = JSON.stringify({
      code: 'INVALID_DOCUMENT',
      message: 'Invalid document',
      details: [{ field: 'file', messages: ['Unsupported content'] }],
    });
    onload?: () => void;
    onerror?: () => void;
    onabort?: () => void;

    constructor() {
      FakeRequest.current = this;
    }

    open() {}
    send() {}
    abort() {
      this.onabort?.();
    }
  }

  Object.defineProperty(globalThis, 'XMLHttpRequest', { configurable: true, value: FakeRequest });

  try {
    const progress: (number | null)[] = [];
    let transferComplete = false;
    const result = createDocument(
      {
        title: 'Test',
        category: DocumentCategory.Development,
        file: new File(['test'], 'test.txt'),
      },
      {
        signal: new AbortController().signal,
        onProgress: (value) => progress.push(value),
        onTransferComplete: () => {
          transferComplete = true;
        },
      },
    );

    const request = FakeRequest.current;

    expect(request).toBeDefined();
    request?.upload.onprogress?.({
      lengthComputable: true,
      loaded: 999,
      total: 1000,
    } as ProgressEvent);
    request?.upload.onprogress?.({ lengthComputable: false, loaded: 1, total: 0 } as ProgressEvent);
    expect(progress).toEqual([99, null]);
    expect(transferComplete).toBe(false);
    request?.upload.onload?.();
    expect(transferComplete).toBe(true);
    request?.onload?.();

    const error = await result.catch((value: unknown) => value);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      statusCode: 400,
      code: 'INVALID_DOCUMENT',
      message: 'Invalid document: file: Unsupported content',
      details: [{ field: 'file', messages: ['Unsupported content'] }],
    });
  } finally {
    if (original === undefined) {
      Reflect.deleteProperty(globalThis, 'XMLHttpRequest');
    } else {
      Object.defineProperty(globalThis, 'XMLHttpRequest', { configurable: true, value: original });
    }
  }
});
