export type AuthRole = 'user' | 'driver'

export type AuthState =
  | { token: string; role: AuthRole }
  | { token: null; role: null }

const KEY = 'yango_clone_auth'

export function loadAuth(): AuthState {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return { token: null, role: null }
    const parsed = JSON.parse(raw) as { token?: unknown; role?: unknown }
    if (typeof parsed.token === 'string' && (parsed.role === 'user' || parsed.role === 'driver')) {
      return { token: parsed.token, role: parsed.role }
    }
    return { token: null, role: null }
  } catch {
    return { token: null, role: null }
  }
}

export function saveAuth(next: AuthState) {
  localStorage.setItem(KEY, JSON.stringify(next))
}

export function clearAuth() {
  localStorage.removeItem(KEY)
}


