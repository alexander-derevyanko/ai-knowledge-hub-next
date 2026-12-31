import { getApiError, getApiErrorMessage } from '@/shared/api/apiError';

import { mapDocumentsQueryToSearchParams } from '../mappers/document-query.mapper';
import type { DocumentsQuery } from '../types/document-query';
import type { CreateDocumentInput, DocumentsResponse } from '../types/document';
import type { Document } from '@/shared/types/document';

export async function fetchDocuments(
  query: DocumentsQuery = {},
  signal?: AbortSignal,
): Promise<DocumentsResponse> {
  const searchParams = mapDocumentsQueryToSearchParams(query);
  const queryString = searchParams.toString();
  const url = `/api/documents${queryString ? `?${queryString}` : ''}`;

  let response: Response;

  try {
    response = await fetch(url, {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
      signal,
    });
  } catch (error) {
    if (signal?.aborted) {
      throw error;
    }

    throw new Error('Unable to connect to the documents server');
  }

  if (!response.ok) {
    throw new Error(await getApiErrorMessage(response));
  }

  return (await response.json()) as DocumentsResponse;
}

export type UploadOptions = {
  signal: AbortSignal;
  onProgress: (percent: number | null) => void;
  onTransferComplete: () => void;
};

export async function createDocument(
  input: CreateDocumentInput,
  options: UploadOptions,
): Promise<Document> {
  const formData = new FormData();

  formData.append('title', input.title);
  formData.append('category', input.category);
  formData.append('file', input.file);

  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    const abort = () => request.abort();
    const cleanup = () => options.signal.removeEventListener('abort', abort);

    if (options.signal.aborted) {
      reject(new DOMException('Upload cancelled', 'AbortError'));

      return;
    }

    request.open('POST', '/api/documents');
    request.upload.onprogress = (event) => {
      options.onProgress(
        event.lengthComputable && event.total > 0
          ? Math.min(100, Math.floor((event.loaded / event.total) * 100))
          : null,
      );
    };
    request.upload.onload = () => options.onTransferComplete();
    request.onerror = () => {
      cleanup();
      reject(new Error('Unable to connect to the documents server'));
    };
    request.onabort = () => {
      cleanup();
      reject(new DOMException('Upload cancelled', 'AbortError'));
    };
    request.onload = async () => {
      cleanup();

      try {
        if (request.status === 0) {
          throw new Error('Unable to connect to the documents server');
        }

        if (request.status < 200 || request.status >= 300) {
          const response = new Response(request.responseText, { status: request.status });

          throw await getApiError(response);
        }

        resolve(JSON.parse(request.responseText) as Document);
      } catch (error) {
        reject(error);
      }
    };

    options.signal.addEventListener('abort', abort, { once: true });
    request.send(formData);
  });
}

export async function deleteDocument(id: string): Promise<void> {
  let response: Response;

  try {
    response = await fetch(`/api/documents/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      credentials: 'same-origin',
      cache: 'no-store',
    });
  } catch {
    throw new Error('Unable to connect to the documents server');
  }

  if (!response.ok) {
    throw await getApiError(response);
  }
}
