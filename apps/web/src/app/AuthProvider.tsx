import { createContext, useContext, useMemo, useState } from 'react'
import { clearAuth, loadAuth, saveAuth, type AuthRole } from '../lib/auth'

type AuthCtx = {
  token: string | null
  role: AuthRole | null
  setAuth: (next: { token: string; role: AuthRole }) => void
  logout: () => void
}

const Ctx = createContext<AuthCtx | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState(() => loadAuth())

  const value = useMemo<AuthCtx>(
    () => ({
      token: state.token,
      role: state.role,
      setAuth: (next) => {
        const s = { token: next.token, role: next.role } as const
        setState(s)
        saveAuth(s)
      },
      logout: () => {
        setState({ token: null, role: null })
        clearAuth()
      },
    }),
    [state.role, state.token]
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAuth() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useAuth must be used within AuthProvider')
  return v
}


