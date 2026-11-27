const RAW_BASE_URL = import.meta.env.VITE_API_URL as string | undefined;
const API_BASE_URL = (RAW_BASE_URL ?? 'https://dummyjson.com').replace(
  /\/+$/,
  '',
);

let authToken: string | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}

export class ApiError extends Error {
  public readonly status?: number;
  public readonly isAborted: boolean;

  constructor(
    message: string,
    options?: { status?: number; isAborted?: boolean },
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = options?.status;
    this.isAborted = options?.isAborted ?? false;
  }
}

export function isAbortError(error: unknown): boolean {
  if (error instanceof ApiError) {
    return error.isAborted;
  }
  return error instanceof DOMException && error.name === 'AbortError';
}

export function normalizeHttpError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error;
  }

  if (error instanceof DOMException && error.name === 'AbortError') {
    return new ApiError('Запит було скасовано', { isAborted: true });
  }

  if (error instanceof TypeError) {
    return new ApiError(
      'Помилка мережі: перевірте підключення до інтернету або доступність API.',
    );
  }

  if (error instanceof Error) {
    return new ApiError(error.message);
  }

  return new ApiError('Невідома помилка під час виконання запиту.');
}

export interface HttpRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
  requiresAuth?: boolean;
}

async function request<T>(
  endpoint: string,
  options: HttpRequestOptions = {},
): Promise<T> {
  const { method = 'GET', body, signal, requiresAuth = false } = options;

  if (requiresAuth && !authToken) {
    throw new ApiError('Для цієї дії потрібна авторизація', { status: 401 });
  }

  const normalizedEndpoint = endpoint.startsWith('/')
    ? endpoint
    : `/${endpoint}`;
  const url = `${API_BASE_URL}${normalizedEndpoint}`;

  const headers: Record<string, string> = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (authToken && (requiresAuth || normalizedEndpoint.startsWith('/auth'))) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  try {
    const response = await fetch(url, {
      method,
      signal,
      headers: Object.keys(headers).length > 0 ? headers : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
      let serverMessage = `Помилка сервера (HTTP ${response.status})`;
      try {
        const errorBody = (await response.json()) as { message?: string };
        if (errorBody?.message) {
          serverMessage = `${errorBody.message} (HTTP ${response.status})`;
        }
      } catch {
        // Ігноруємо помилку парсингу тіла помилки
      }
      throw new ApiError(serverMessage, { status: response.status });
    }

    return (await response.json()) as T;
  } catch (error) {
    throw normalizeHttpError(error);
  }
}

export const httpClient = {
  get: <T>(
    endpoint: string,
    options?: Omit<HttpRequestOptions, 'method' | 'body'>,
  ) => request<T>(endpoint, { ...options, method: 'GET' }),

  post: <T>(
    endpoint: string,
    body: unknown,
    options?: Omit<HttpRequestOptions, 'method' | 'body'>,
  ) => request<T>(endpoint, { ...options, method: 'POST', body }),

  patch: <T>(
    endpoint: string,
    body: unknown,
    options?: Omit<HttpRequestOptions, 'method' | 'body'>,
  ) => request<T>(endpoint, { ...options, method: 'PATCH', body }),

  put: <T>(
    endpoint: string,
    body: unknown,
    options?: Omit<HttpRequestOptions, 'method' | 'body'>,
  ) => request<T>(endpoint, { ...options, method: 'PUT', body }),

  delete: <T>(
    endpoint: string,
    options?: Omit<HttpRequestOptions, 'method' | 'body'>,
  ) => request<T>(endpoint, { ...options, method: 'DELETE' }),
};
