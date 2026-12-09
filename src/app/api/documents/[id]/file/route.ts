import { forwardBackendRequest } from '@/shared/api/backendBff';

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: Request, { params }: RouteContext): Promise<Response> {
  const { id } = await params;

  return forwardBackendRequest(`/documents/${encodeURIComponent(id)}/file`, {
    method: 'GET',
    signal: request.signal,
  });
}
