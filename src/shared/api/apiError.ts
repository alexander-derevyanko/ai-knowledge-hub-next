interface ApiErrorDetail {
  field: string;
  messages: string[];
}

interface ApiErrorResponse {
  code?: string;
  message?: string | string[];
  details?: ApiErrorDetail[];
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly code?: string,
    public readonly details?: ApiErrorDetail[],
  ) {
    super(message);

    this.name = 'ApiError';
  }
}

export async function getApiError(response: Response): Promise<ApiError> {
  const body = (await response.json().catch(() => null)) as ApiErrorResponse | null;

  const message = Array.isArray(body?.message) ? body.message.join(', ') : body?.message;

  const details = body?.details
    ?.flatMap(({ field, messages }) => messages.map((item) => `${field}: ${item}`))
    .join('; ');

  const errorMessage =
    message && details
      ? `${message}: ${details}`
      : message || `Request failed with status ${response.status}`;

  return new ApiError(errorMessage, response.status, body?.code, body?.details);
}

export async function getApiErrorMessage(response: Response): Promise<string> {
  const error = await getApiError(response);

  return error.message;
}
