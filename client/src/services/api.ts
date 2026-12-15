type Options = { method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'; actor?: string; signal?: AbortSignal; body?: unknown }

export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly code: string) {
    super(message)
  }
}

export const api = async <T>(path: string, { actor, signal, body, method }: Options = {}): Promise<T> => {
  const headers = new Headers({ Accept: 'application/json' })
  if (actor) headers.set('X-User-Id', actor)
  if (body !== undefined) headers.set('Content-Type', 'application/json')
  const response = await fetch('/api' + path, {
    method: method ?? (body === undefined ? 'GET' : 'POST'),
    headers, signal, body: JSON.stringify(body),
  })
  const data = response.status === 204 ? undefined : await response.json().catch(() => null)
  if (!response.ok || data === null) {
    throw new ApiError(data?.message ?? 'The server did not return a valid response.',
      response.status, data?.code ?? 'INVALID_RESPONSE')
  }
  return data as T
}

export const explain = (error: unknown) => error instanceof ApiError
  ? error.message : 'Check your connection and try again.'
