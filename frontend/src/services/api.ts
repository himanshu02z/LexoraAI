import {
  ApiErrorPayload,
  HealthResponse,
  HistoryListResponse,
  ImproveRequest,
  ImproveResponse,
  VariationsRequest,
  VariationsResponse,
} from '../types/writing';

const configuredBase = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/$/, '');
const API_BASE = configuredBase ? `${configuredBase}/api/v1` : '/api/v1';

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(message: string, status: number, code = 'api_error') {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

const DEFAULT_TIMEOUT_MS = 15000;
const AI_REQUEST_TIMEOUT_MS = 380000; // Allows backend 3 attempts x 120s timeout + backoff

async function request<T>(
  path: string,
  options: RequestInit = {},
  timeoutMs: number = DEFAULT_TIMEOUT_MS
): Promise<T> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${API_BASE}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });

    if (!response.ok) {
      let message = 'Something went wrong while communicating with Lexora AI.';
      let code = 'api_error';
      try {
        const data = (await response.json()) as ApiErrorPayload;
        if (data?.detail) message = data.detail;
        if (data?.error) code = data.error;
      } catch {
        // Leave default friendly message if response body is not JSON
      }
      throw new ApiError(message, response.status, code);
    }

    return (await response.json()) as T;
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError(
        'The request timed out. Please try again with a shorter text or in a moment.',
        504,
        'request_timeout'
      );
    }
    throw new ApiError(
      'Unable to reach the Lexora AI backend server. Make sure the backend is running on port 8000.',
      0,
      'network_error'
    );
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export const api = {
  health(): Promise<HealthResponse> {
    return request<HealthResponse>('/health', { method: 'GET' });
  },

  improve(payload: ImproveRequest): Promise<ImproveResponse> {
    return request<ImproveResponse>(
      '/improve',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      AI_REQUEST_TIMEOUT_MS
    );
  },

  variations(payload: VariationsRequest): Promise<VariationsResponse> {
    return request<VariationsResponse>(
      '/variations',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      AI_REQUEST_TIMEOUT_MS
    );
  },

  getHistory(limit = 50, offset = 0): Promise<HistoryListResponse> {
    return request<HistoryListResponse>(`/history?limit=${limit}&offset=${offset}`, {
      method: 'GET',
    });
  },

  deleteHistory(id: number): Promise<{ deleted: boolean; id: number }> {
    return request<{ deleted: boolean; id: number }>(`/history/${id}`, {
      method: 'DELETE',
    });
  },
};
