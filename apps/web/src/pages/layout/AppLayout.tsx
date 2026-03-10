import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../../app/AuthProvider'
import { Button } from '../../ui/Button'

export function AppLayout() {
  const nav = useNavigate()
  const { token, role, logout } = useAuth()

  return (
    <div className="min-h-full">
      <header className="border-b border-slate-900 bg-slate-950/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Link to="/" className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-xl bg-sky-500/20 ring-1 ring-sky-500/30" />
            <div>
              <div className="text-sm font-semibold leading-4">Yango Clone</div>
              <div className="text-xs text-slate-400">Rides • Deliveries • Tracking</div>
            </div>
          </Link>

          <nav className="hidden items-center gap-2 md:flex">
            <TopLink to="/" label="Home" />
            {role === 'user' && <TopLink to="/app" label="Book & Track" />}
            {role === 'driver' && <TopLink to="/driver" label="Driver" />}
          </nav>

          <div className="flex items-center gap-2">
            {!token ? (
              <>
                <Button variant="ghost" onClick={() => nav('/auth/login')}>
                  User Login
                </Button>
                <Button onClick={() => nav('/driver/login')}>Driver Login</Button>
              </>
            ) : (
              <>
                <div className="hidden text-xs text-slate-400 sm:block">Signed in as {role}</div>
                <Button variant="ghost" onClick={logout}>
                  Logout
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        <Outlet />
      </main>

      <footer className="border-t border-slate-900 py-8">
        <div className="mx-auto max-w-6xl px-4 text-xs text-slate-500">
          Demo app for learning: simulated dispatch + real-time tracking via websockets.
        </div>
      </footer>
    </div>
  )
}

function TopLink({ to, label }: { to: string; label: string }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `rounded-xl px-3 py-2 text-sm ${isActive ? 'bg-slate-900 text-slate-100' : 'text-slate-300 hover:bg-slate-900'}`
      }
    >
      {label}
    </NavLink>
  )
}


