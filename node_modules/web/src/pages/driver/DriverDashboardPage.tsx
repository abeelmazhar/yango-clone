import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../app/AuthProvider'
import { apiFetch } from '../../lib/api'
import { Card } from '../../ui/Card'
import { Button } from '../../ui/Button'
import type { Job } from '../../features/jobs/types'

export function DriverDashboardPage() {
  const nav = useNavigate()
  const qc = useQueryClient()
  const { token } = useAuth()

  const open = useQuery({
    queryKey: ['jobs', 'open'],
    queryFn: () => apiFetch<{ jobs: Job[] }>('/jobs/open', { token }),
  })

  const mine = useQuery({
    queryKey: ['jobs', 'driverMine'],
    queryFn: () => apiFetch<{ jobs: Job[] }>('/jobs/driver/mine', { token }),
  })

  const accept = useMutation({
    mutationFn: (jobId: number) => apiFetch<{ job: Job }>(`/jobs/${jobId}/accept`, { token, body: {} }),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['jobs', 'open'] })
      qc.invalidateQueries({ queryKey: ['jobs', 'driverMine'] })
      nav(`/driver/jobs/${data.job.id}`)
    },
  })

  return (
    <div className="grid gap-6">
      <div>
        <h2 className="text-xl font-semibold">Driver Console</h2>
        <div className="mt-1 text-sm text-slate-400">Accept ride/delivery requests and send live location updates.</div>
      </div>

      <section className="grid gap-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-200">Open requests</h3>
          <Button variant="ghost" onClick={() => open.refetch()} disabled={open.isFetching}>
            Refresh
          </Button>
        </div>
        {open.isLoading ? (
          <div className="text-sm text-slate-400">Loading…</div>
        ) : open.error ? (
          <div className="text-sm text-rose-300">{open.error.message}</div>
        ) : open.data?.jobs?.length ? (
          <div className="grid gap-3">
            {open.data.jobs.map((j) => (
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
                <Button onClick={() => accept.mutate(j.id)} disabled={accept.isPending}>
                  Accept
                </Button>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-sm text-slate-400">No open jobs right now.</div>
        )}
      </section>

      <section className="grid gap-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-200">Your recent jobs</h3>
          <Button variant="ghost" onClick={() => mine.refetch()} disabled={mine.isFetching}>
            Refresh
          </Button>
        </div>
        {mine.isLoading ? (
          <div className="text-sm text-slate-400">Loading…</div>
        ) : mine.error ? (
          <div className="text-sm text-rose-300">{mine.error.message}</div>
        ) : mine.data?.jobs?.length ? (
          <div className="grid gap-3">
            {mine.data.jobs.map((j) => (
              <Card key={j.id} className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-[220px]">
                  <div className="text-sm font-semibold">
                    #{j.id} • {j.type.toUpperCase()} • {j.status}
                  </div>
                  <div className="mt-1 text-xs text-slate-400">
                    {j.pickup_label} → {j.dropoff_label}
                  </div>
                </div>
                <Link to={`/driver/jobs/${j.id}`}>
                  <Button>Open</Button>
                </Link>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-sm text-slate-400">No jobs yet.</div>
        )}
      </section>
    </div>
  )
}


