import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { io, type Socket } from 'socket.io-client'
import { useAuth } from '../../app/AuthProvider'
import { apiFetch } from '../../lib/api'
import { config } from '../../lib/config'
import { Card } from '../../ui/Card'
import type { Job } from '../../features/jobs/types'

type JobDetails = { job: Job; last_location: { lat: number; lng: number; created_at: string } | null }

export function UserJobPage() {
  const { id } = useParams()
  const jobId = Number(id)
  const { token } = useAuth()
  const [liveJob, setLiveJob] = useState<Job | null>(null)
  const [driverLoc, setDriverLoc] = useState<{ lat: number; lng: number; at: string } | null>(null)

  const details = useQuery({
    queryKey: ['job', jobId],
    enabled: Number.isFinite(jobId),
    queryFn: () => apiFetch<JobDetails>(`/jobs/${jobId}`, { token }),
  })

  const job = liveJob ?? details.data?.job ?? null
  const pickup = useMemo(() => (job ? { lat: job.pickup_lat, lng: job.pickup_lng } : null), [job])
  const dropoff = useMemo(() => (job ? { lat: job.dropoff_lat, lng: job.dropoff_lng } : null), [job])

  useEffect(() => {
    if (!token || !Number.isFinite(jobId)) return
    let s: Socket | null = null
    s = io(config.apiUrl, { auth: { token } })
    s.emit('job:join', { jobId })
    s.on('job:update', (payload: any) => {
      if (payload?.job?.id === jobId) setLiveJob(payload.job)
    })
    s.on('job:location', (payload: any) => {
      if (payload?.job_id === jobId) setDriverLoc({ lat: payload.lat, lng: payload.lng, at: payload.at })
    })
    return () => {
      s?.disconnect()
    }
  }, [jobId, token])

  useEffect(() => {
    const last = details.data?.last_location
    if (last && !driverLoc) setDriverLoc({ lat: last.lat, lng: last.lng, at: last.created_at })
  }, [details.data?.last_location, driverLoc])

  if (!Number.isFinite(jobId)) return <div className="text-sm text-rose-300">Invalid job id</div>
  if (details.isLoading) return <div className="text-sm text-slate-400">Loading…</div>
  if (details.error) return <div className="text-sm text-rose-300">{details.error.message}</div>
  if (!job) return <div className="text-sm text-slate-400">Not found</div>

  return (
    <div className="grid gap-6">
      <div>
        <h2 className="text-xl font-semibold">
          Tracking job #{job.id} • {job.type.toUpperCase()}
        </h2>
        <div className="mt-1 text-sm text-slate-400">
          Status: <span className="text-slate-200">{job.status}</span>
          {job.driver_name ? (
            <>
              {' '}
              • Driver: <span className="text-slate-200">{job.driver_name}</span>
            </>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <div className="text-sm font-semibold">Route</div>
          <div className="mt-2 text-sm text-slate-300">
            <div>
              <span className="text-slate-400">Pickup:</span> {job.pickup_label} ({job.pickup_lat.toFixed(4)},{' '}
              {job.pickup_lng.toFixed(4)})
            </div>
            <div className="mt-1">
              <span className="text-slate-400">Dropoff:</span> {job.dropoff_label} ({job.dropoff_lat.toFixed(4)},{' '}
              {job.dropoff_lng.toFixed(4)})
            </div>
          </div>
          <div className="mt-3 text-sm text-slate-200">
            Distance: {job.distance_km.toFixed(2)} km • Fare: ${job.fare.toFixed(2)}
          </div>
        </Card>

        <Card>
          <div className="text-sm font-semibold">Live driver position</div>
          <div className="mt-2 text-sm text-slate-300">
            {driverLoc ? (
              <>
                <div>
                  Lat/Lng: {driverLoc.lat.toFixed(5)}, {driverLoc.lng.toFixed(5)}
                </div>
                <div className="mt-1 text-xs text-slate-500">Last update: {new Date(driverLoc.at).toLocaleString()}</div>
              </>
            ) : (
              <div className="text-sm text-slate-400">Waiting for driver location…</div>
            )}
          </div>
          <MiniMap pickup={pickup} dropoff={dropoff} driver={driverLoc ? { lat: driverLoc.lat, lng: driverLoc.lng } : null} />
        </Card>
      </div>
    </div>
  )
}

function MiniMap({
  pickup,
  dropoff,
  driver,
}: {
  pickup: { lat: number; lng: number } | null
  dropoff: { lat: number; lng: number } | null
  driver: { lat: number; lng: number } | null
}) {
  const pts = [pickup, dropoff, driver].filter(Boolean) as { lat: number; lng: number }[]
  if (!pts.length) return null
  const minLat = Math.min(...pts.map((p) => p.lat))
  const maxLat = Math.max(...pts.map((p) => p.lat))
  const minLng = Math.min(...pts.map((p) => p.lng))
  const maxLng = Math.max(...pts.map((p) => p.lng))
  const pad = 0.0001
  const latRange = Math.max(pad, maxLat - minLat)
  const lngRange = Math.max(pad, maxLng - minLng)

  const xy = (p: { lat: number; lng: number }) => {
    const x = ((p.lng - minLng) / lngRange) * 100
    const y = (1 - (p.lat - minLat) / latRange) * 100
    return { left: `${x}%`, top: `${y}%` }
  }

  return (
    <div className="mt-4 h-40 w-full rounded-2xl border border-slate-800 bg-slate-950 p-2">
      <div className="relative h-full w-full">
        {pickup ? (
          <Dot style={xy(pickup)} className="bg-emerald-400" label="P" />
        ) : null}
        {dropoff ? (
          <Dot style={xy(dropoff)} className="bg-violet-400" label="D" />
        ) : null}
        {driver ? (
          <Dot style={xy(driver)} className="bg-sky-400" label="🚗" />
        ) : null}
      </div>
    </div>
  )
}

function Dot({ style, className, label }: { style: React.CSSProperties; className: string; label: string }) {
  return (
    <div className="absolute -translate-x-1/2 -translate-y-1/2" style={style}>
      <div className={`grid h-7 w-7 place-items-center rounded-full text-xs text-slate-950 ${className}`}>{label}</div>
    </div>
  )
}


