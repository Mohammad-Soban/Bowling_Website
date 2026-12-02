'use client'

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'

export function getApiBaseUrl() {
  return API_BASE_URL
}

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null
  return window.localStorage.getItem('rollcall_token')
}

export function getStoredDemoUserId(): string {
  if (typeof window === 'undefined') return 'user-arjun'
  return window.localStorage.getItem('rollcall_demo_user_id') || 'user-arjun'
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { skipAuth?: boolean } = {},
): Promise<T> {
  const headers = new Headers(options.headers)
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }

  if (!options.skipAuth) {
    const token = getStoredToken()
    if (token) {
      headers.set('Authorization', `Bearer ${token}`)
    } else {
      headers.set('x-demo-user-id', getStoredDemoUserId())
    }
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  })

  const payload = await response.json().catch(() => null)
  if (!response.ok) {
    const message =
      payload?.message ||
      payload?.error ||
      (Array.isArray(payload?.errors) ? payload.errors.join(', ') : null) ||
      `Request failed (${response.status})`
    throw new Error(message)
  }

  return (payload?.data !== undefined ? payload.data : payload) as T
}
