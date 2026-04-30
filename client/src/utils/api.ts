import { clearAuth, getAccessToken } from '../context/AuthContext'

const API_BASE = '' // uses Vite proxy -> Django at 127.0.0.1:8000

export class ApiError extends Error {
  status: number
  data: unknown
  constructor(status: number, data: unknown, message?: string) {
    super(message || `HTTP ${status}`)
    this.status = status
    this.data = data
  }
}

interface RequestOptions {
  method?: string
  body?: unknown
  query?: Record<string, string | number | boolean | undefined | null>
  signal?: AbortSignal
  isForm?: boolean // multipart/form-data (body must be FormData)
  skipAuth?: boolean
}

function buildUrl(path: string, query?: RequestOptions['query']) {
  const url = new URL(API_BASE + path, window.location.origin)
  if (query) {
    Object.entries(query).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v))
    })
  }
  return url.pathname + url.search
}

export async function api<T = unknown>(path: string, opts: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, query, signal, isForm, skipAuth } = opts
  const headers: Record<string, string> = {}

  const token = getAccessToken()
  if (token && !skipAuth) headers['Authorization'] = `Bearer ${token}`

  let payload: BodyInit | undefined
  if (body !== undefined) {
    if (isForm && body instanceof FormData) {
      payload = body
    } else {
      headers['Content-Type'] = 'application/json'
      payload = JSON.stringify(body)
    }
  }

  const resp = await fetch(buildUrl(path, query), { method, headers, body: payload, signal })

  if (resp.status === 401 && !skipAuth) {
    clearAuth()
  }

  const text = await resp.text()
  const data = text ? safeJson(text) : null

  if (!resp.ok) {
    const msg = (data && typeof data === 'object' && 'error' in data && (data as { error: unknown }).error) ||
      resp.statusText
    throw new ApiError(resp.status, data, String(msg))
  }
  return data as T
}

function safeJson(text: string) {
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}
