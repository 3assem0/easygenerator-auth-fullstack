/** Error shape returned by the API's global exception filter. */
interface ApiErrorBody {
  statusCode: number;
  message: string;
  errors?: Record<string, string[]>;
}

export class ApiError extends Error {
  readonly status: number;
  readonly fieldErrors: Record<string, string[]>;

  constructor(status: number, message: string, fieldErrors: Record<string, string[]> = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

const API_BASE = import.meta.env.VITE_API_URL ?? '/api';

/**
 * Thin fetch wrapper: JSON in/out, cookies included, and every non-2xx
 * response turned into a typed `ApiError` so callers never parse errors themselves.
 */
export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...init,
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...init.headers },
    });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.');
  }

  if (response.status === 204) return undefined as T;

  // A non-JSON body (e.g. an HTML page from a proxy) is reported, never treated as data.
  const body: unknown = await response.json().catch(() => undefined);

  if (!response.ok) {
    const error = body as Partial<ApiErrorBody> | undefined;
    throw new ApiError(
      response.status,
      error?.message ?? `Request failed with status ${response.status}`,
      error?.errors,
    );
  }

  if (body === undefined) {
    throw new ApiError(response.status, 'Unexpected response from the server.');
  }

  return body as T;
}
