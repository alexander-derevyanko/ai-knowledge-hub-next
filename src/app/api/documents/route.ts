import { forwardBackendRequest } from '@/shared/api/backendBff';

const ALLOWED_QUERY_PARAMS = [
  'page',
  'limit',
  'search',
  'category',
  'status',
  'sortBy',
  'sortOrder',
] as const;

export async function GET(request: Request): Promise<Response> {
  const requestUrl = new URL(request.url);
  const backendSearchParams = new URLSearchParams();

  // Forward only supported query parameters to avoid passing arbitrary input.
  for (const key of ALLOWED_QUERY_PARAMS) {
    const value = requestUrl.searchParams.get(key);

    if (value !== null) {
      backendSearchParams.set(key, value);
    }
  }

  const queryString = backendSearchParams.toString();
  const path = `/documents${queryString ? `?${queryString}` : ''}`;

  return forwardBackendRequest(path, {
    method: 'GET',
  });
}

export async function POST(request: Request): Promise<Response> {
  const contentType = request.headers.get('Content-Type');
  const mediaType = contentType?.split(';')[0].trim().toLowerCase();

  if (mediaType !== 'multipart/form-data' || !contentType) {
    return Response.json(
      {
        statusCode: 415,
        code: 'UNSUPPORTED_MEDIA_TYPE',
        message: 'Expected multipart/form-data',
      },
      {
        status: 415,
        headers: {
          'Cache-Control': 'no-store',
        },
      },
    );
  }

  if (!request.body) {
    return Response.json(
      {
        statusCode: 400,
        code: 'INVALID_REQUEST_BODY',
        message: 'Request body is required',
      },
      {
        status: 400,
        headers: {
          'Cache-Control': 'no-store',
        },
      },
    );
  }

  return forwardBackendRequest('/documents', {
    method: 'POST',
    headers: {
      'Content-Type': contentType,
    },
    body: request.body,
    duplex: 'half',
    signal: request.signal,
  });
}
