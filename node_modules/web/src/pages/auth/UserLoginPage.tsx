import { useMutation } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { apiFetch } from '../../lib/api'
import { useAuth } from '../../app/AuthProvider'
import { Card } from '../../ui/Card'
import { Input } from '../../ui/Input'
import { Button } from '../../ui/Button'

export function UserLoginPage() {
  const nav = useNavigate()
  const { setAuth } = useAuth()
  const [email, setEmail] = useState('user@example.com')
  const [password, setPassword] = useState('password123')

  const login = useMutation({
    mutationFn: () =>
      apiFetch<{ token: string }>('/auth/login', {
        body: { email, password },
      }),
    onSuccess: (data) => {
      setAuth({ token: data.token, role: 'user' })
      nav('/app')
    },
  })

  return (
    <div className="mx-auto max-w-md">
      <Card>
        <h2 className="text-lg font-semibold">User Login</h2>
        <p className="mt-1 text-sm text-slate-400">Book rides and deliveries from your dashboard.</p>

        <form
          className="mt-4 grid gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            login.mutate()
          }}
        >
          <div className="grid gap-1">
            <div className="text-xs text-slate-400">Email</div>
            <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </div>
          <div className="grid gap-1">
            <div className="text-xs text-slate-400">Password</div>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          {login.error ? <div className="text-sm text-rose-300">{login.error.message}</div> : null}

          <Button type="submit" disabled={login.isPending}>
            {login.isPending ? 'Signing in…' : 'Login'}
          </Button>
        </form>

        <div className="mt-4 text-sm text-slate-400">
          New here?{' '}
          <Link to="/auth/signup" className="text-sky-300 hover:underline">
            Create an account
          </Link>
        </div>
      </Card>
    </div>
  )
}


