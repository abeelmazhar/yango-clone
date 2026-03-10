import { Link } from 'react-router-dom'
import { Card } from '../ui/Card'
import { Button } from '../ui/Button'

export function HomePage() {
  return (
    <div className="grid gap-6">
      <section className="grid gap-4 rounded-3xl border border-slate-900 bg-gradient-to-br from-slate-950 via-slate-950 to-sky-950 p-8">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-semibold tracking-tight">Ride-hailing & parcel delivery — with live tracking</h1>
          <p className="mt-2 text-slate-300">
            Book rides, schedule deliveries, drivers accept requests, and everyone can watch progress in real time.
          </p>
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          <Link to="/auth/signup">
            <Button>Get started (User)</Button>
          </Link>
          <Link to="/driver/signup">
            <Button variant="ghost">Become a Driver</Button>
          </Link>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card>
          <div className="text-sm font-semibold">Ride booking</div>
          <div className="mt-1 text-sm text-slate-300">Pickup/dropoff, fare estimation, and real driver assignment.</div>
        </Card>
        <Card>
          <div className="text-sm font-semibold">Parcel delivery</div>
          <div className="mt-1 text-sm text-slate-300">Send packages door-to-door, with status updates.</div>
        </Card>
        <Card>
          <div className="text-sm font-semibold">Real-time tracking</div>
          <div className="mt-1 text-sm text-slate-300">Socket-powered location + status streams per job.</div>
        </Card>
      </section>
    </div>
  )
}


