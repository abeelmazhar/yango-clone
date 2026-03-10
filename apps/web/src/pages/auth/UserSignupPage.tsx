import { useMutation } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { apiFetch } from '../../lib/api'
import { useAuth } from '../../app/AuthProvider'
import { Card } from '../../ui/Card'
import { Input } from '../../ui/Input'
import { Button } from '../../ui/Button'

export function UserSignupPage() {
  const nav = useNavigate()
  const { setAuth } = useAuth()
  const [name, setName] = useState('Demo User')
  const [email, setEmail] = useState(`user${Math.floor(Math.random() * 10000)}@example.com`)
  const [password, setPassword] = useState('password123')

  const signup = useMutation({
    mutationFn: () =>
      apiFetch<{ token: string }>('/auth/signup', {
        body: { name, email, password },
      }),
    onSuccess: (data) => {
      setAuth({ token: data.token, role: 'user' })
      nav('/app')
    },
  })

  return (
    <div className="mx-auto max-w-md">
      <Card>
        <h2 className="text-lg font-semibold">Create User Account</h2>
        <p className="mt-1 text-sm text-slate-400">Sign up to request rides and deliveries.</p>

        <form
          className="mt-4 grid gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            signup.mutate()
          }}
        >
          <div className="grid gap-1">
            <div className="text-xs text-slate-400">Name</div>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="grid gap-1">
            <div className="text-xs text-slate-400">Email</div>
            <Input value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="grid gap-1">
            <div className="text-xs text-slate-400">Password</div>
            <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>

          {signup.error ? <div className="text-sm text-rose-300">{signup.error.message}</div> : null}

          <Button type="submit" disabled={signup.isPending}>
            {signup.isPending ? 'Creating…' : 'Sign up'}
          </Button>
        </form>

        <div className="mt-4 text-sm text-slate-400">
          Already have an account?{' '}
          <Link to="/auth/login" className="text-sky-300 hover:underline">
            Login
          </Link>
        </div>
      </Card>
    </div>
  )
}


