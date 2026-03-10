import { useMutation } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { apiFetch } from '../../lib/api'
import { useAuth } from '../../app/AuthProvider'
import { Card } from '../../ui/Card'
import { Input } from '../../ui/Input'
import { Button } from '../../ui/Button'

export function DriverSignupPage() {
  const nav = useNavigate()
  const { setAuth } = useAuth()
  const [name, setName] = useState('Demo Driver')
  const [vehicle, setVehicle] = useState('Toyota')
  const [plate, setPlate] = useState(`ABC-${Math.floor(Math.random() * 900 + 100)}`)
  const [email, setEmail] = useState(`driver${Math.floor(Math.random() * 10000)}@example.com`)
  const [password, setPassword] = useState('password123')

  const signup = useMutation({
    mutationFn: () =>
      apiFetch<{ token: string }>('/drivers/signup', {
        body: { name, email, password, vehicle, plate },
      }),
    onSuccess: (data) => {
      setAuth({ token: data.token, role: 'driver' })
      nav('/driver')
    },
  })

  return (
    <div className="mx-auto max-w-md">
      <Card>
        <h2 className="text-lg font-semibold">Driver Registration</h2>
        <p className="mt-1 text-sm text-slate-400">Create a driver profile to accept rides/deliveries.</p>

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
            <div className="text-xs text-slate-400">Vehicle</div>
            <Input value={vehicle} onChange={(e) => setVehicle(e.target.value)} />
          </div>
          <div className="grid gap-1">
            <div className="text-xs text-slate-400">Plate</div>
            <Input value={plate} onChange={(e) => setPlate(e.target.value)} />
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
            {signup.isPending ? 'Creating…' : 'Register'}
          </Button>
        </form>

        <div className="mt-4 text-sm text-slate-400">
          Already registered?{' '}
          <Link to="/driver/login" className="text-sky-300 hover:underline">
            Login
          </Link>
        </div>
      </Card>
    </div>
  )
}


