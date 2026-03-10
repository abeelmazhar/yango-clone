import { config } from './config'

export type ApiError = { error: string; details?: unknown }

export async function apiFetch<T>(
  path: string,
  opts?: {
    method?: string
    token?: string | null
    body?: unknown
    signal?: AbortSignal
  }
): Promise<T> {
  const res = await fetch(`${config.apiUrl}${path}`, {
    method: opts?.method ?? (opts?.body ? 'POST' : 'GET'),
    headers: {
      'content-type': 'application/json',
      ...(opts?.token ? { authorization: `Bearer ${opts.token}` } : {}),
    },
    body: opts?.body ? JSON.stringify(opts.body) : undefined,
    signal: opts?.signal,
  })

  const isJson = res.headers.get('content-type')?.includes('application/json')
  const data = isJson ? await res.json() : await res.text()
  if (!res.ok) {
    const err: ApiError =
      typeof data === 'object' && data && 'error' in data ? (data as ApiError) : { error: 'Request failed' }
    throw Object.assign(new Error(err.error), { status: res.status, data: err })
  }
  return data as T
}


