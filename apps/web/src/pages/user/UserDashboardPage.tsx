import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../app/AuthProvider'
import { apiFetch } from '../../lib/api'
import { Card } from '../../ui/Card'
import { Input } from '../../ui/Input'
import { Button } from '../../ui/Button'
import type { Job, JobType } from '../../features/jobs/types'

export function UserDashboardPage() {
  const qc = useQueryClient()
  const { token } = useAuth()

  const [type, setType] = useState<JobType>('ride')
  const [pickupLabel, setPickupLabel] = useState('Pickup point')
  const [pickupLat, setPickupLat] = useState(6.5244) // Lagos-ish
  const [pickupLng, setPickupLng] = useState(3.3792)
  const [dropoffLabel, setDropoffLabel] = useState('Dropoff point')
  const [dropoffLat, setDropoffLat] = useState(6.4654)
  const [dropoffLng, setDropoffLng] = useState(3.4064)

  const mine = useQuery({
    queryKey: ['jobs', 'mine'],
    queryFn: () => apiFetch<{ jobs: Job[] }>('/jobs/mine', { token }),
  })

  const createJob = useMutation({
    mutationFn: () =>
      apiFetch<{ job: Job }>('/jobs', {
        token,
        body: {
          type,
          pickup: { label: pickupLabel, lat: Number(pickupLat), lng: Number(pickupLng) },
          dropoff: { label: dropoffLabel, lat: Number(dropoffLat), lng: Number(dropoffLng) },
        },
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['jobs', 'mine'] }),
  })

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Book a ride / delivery</h2>
          <div className="mt-1 text-sm text-slate-400">Enter coordinates (lat/lng) for an MVP tracking demo.</div>
        </div>
      </div>

      <Card>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="grid gap-2">
            <div className="text-xs text-slate-400">Service</div>
            <div className="flex gap-2">
              <Button variant={type === 'ride' ? 'primary' : 'ghost'} onClick={() => setType('ride')} type="button">
                Ride
              </Button>
              <Button
                variant={type === 'delivery' ? 'primary' : 'ghost'}
                onClick={() => setType('delivery')}
                type="button"
              >
                Delivery
              </Button>
            </div>
          </div>

          <div className="grid gap-2">
            <div className="text-xs text-slate-400">Pickup label</div>
            <Input value={pickupLabel} onChange={(e) => setPickupLabel(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="grid gap-1">
              <div className="text-xs text-slate-400">Pickup lat</div>
              <Input value={String(pickupLat)} onChange={(e) => setPickupLat(Number(e.target.value))} />
            </div>
            <div className="grid gap-1">
              <div className="text-xs text-slate-400">Pickup lng</div>
              <Input value={String(pickupLng)} onChange={(e) => setPickupLng(Number(e.target.value))} />
            </div>
          </div>

          <div className="grid gap-2">
            <div className="text-xs text-slate-400">Dropoff label</div>
            <Input value={dropoffLabel} onChange={(e) => setDropoffLabel(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="grid gap-1">
              <div className="text-xs text-slate-400">Dropoff lat</div>
              <Input value={String(dropoffLat)} onChange={(e) => setDropoffLat(Number(e.target.value))} />
            </div>
            <div className="grid gap-1">
              <div className="text-xs text-slate-400">Dropoff lng</div>
              <Input value={String(dropoffLng)} onChange={(e) => setDropoffLng(Number(e.target.value))} />
            </div>
          </div>
        </div>

        {createJob.error ? <div className="mt-3 text-sm text-rose-300">{createJob.error.message}</div> : null}

        <div className="mt-4 flex items-center justify-between gap-3">
          <div className="text-sm text-slate-400">Fare is calculated server-side from distance.</div>
          <Button onClick={() => createJob.mutate()} disabled={createJob.isPending}>
            {createJob.isPending ? 'Requesting…' : 'Confirm booking'}
          </Button>
        </div>
      </Card>

      <section className="grid gap-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-200">Your recent requests</h3>
          <Button variant="ghost" onClick={() => mine.refetch()} disabled={mine.isFetching}>
            Refresh
          </Button>
        </div>
        {mine.isLoading ? (
          <div className="text-sm text-slate-400">Loading…</div>
        ) : mine.error ? (
          <div className="text-sm text-rose-300">{mine.error.message}</div>
        ) : (
          <div className="grid gap-3">
            {mine.data?.jobs?.length ? (
              mine.data.jobs.map((j) => (
                <Card key={j.id} className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-[220px]">
                    <div className="text-sm font-semibold">
                      #{j.id} • {j.type.toUpperCase()} • {j.status}
                    </div>
                    <div className="mt-1 text-xs text-slate-400">
                      {j.pickup_label} → {j.dropoff_label}
                    </div>
                  </div>
                  <div className="text-sm text-slate-200">${j.fare.toFixed(2)}</div>
                  <div className="flex items-center gap-2">
                    <Link to={`/app/jobs/${j.id}`}>
                      <Button>Track</Button>
                    </Link>
                  </div>
                </Card>
              ))
            ) : (
              <div className="text-sm text-slate-400">No jobs yet — create your first request above.</div>
            )}
          </div>
        )}
      </section>
    </div>
  )
}


