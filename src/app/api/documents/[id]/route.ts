import { forwardBackendRequest } from '@/shared/api/backendBff';

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function DELETE(request: Request, { params }: RouteContext) {
  const { id } = await params;

  return forwardBackendRequest(`/documents/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    signal: request.signal,
  });
}
