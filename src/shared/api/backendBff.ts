import 'server-only';

import { backendFetch, type BackendRequestInit } from './backendClient';

const FORWARDED_RESPONSE_HEADERS = [
  'Content-Type',
  'Content-Disposition',
  'Cache-Control',
  'X-Content-Type-Options',
  'Set-Cookie',
] as const;

/**
 * Returns a consistent 502 response when the BFF cannot reach the backend.
 */
function createBackendUnavailableResponse(): Response {
  return Response.json(
    {
      statusCode: 502,
      code: 'BACKEND_UNAVAILABLE',
      message: 'The backend service is temporarily unavailable',
    },
    {
      status: 502,
      headers: {
        'Cache-Control': 'no-store',
      },
    },
  );
}

/**
 * Forwards a request to NestJS and streams its response to the browser.
 * Preserves the backend status and supported response headers.
 */
export async function forwardBackendRequest(
  path: string,
  init: BackendRequestInit = {},
): Promise<Response> {
  try {
    const backendResponse = await backendFetch(path, init);

    const headers = new Headers({
      'Cache-Control': 'no-store',
    });

    for (const name of FORWARDED_RESPONSE_HEADERS) {
      const value = backendResponse.headers.get(name);

      if (value !== null) {
        headers.set(name, value);
      }
    }

    return new Response(backendResponse.body, {
      status: backendResponse.status,
      headers,
    });
  } catch (error) {
    console.error(`[BFF] ${init.method ?? 'GET'} ${path} failed:`, error);

    return createBackendUnavailableResponse();
  }
}
