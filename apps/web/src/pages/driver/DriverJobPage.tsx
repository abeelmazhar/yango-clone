import { useEffect, useMemo, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { io, type Socket } from 'socket.io-client'
import { useAuth } from '../../app/AuthProvider'
import { apiFetch } from '../../lib/api'
import { config } from '../../lib/config'
import { Card } from '../../ui/Card'
import { Button } from '../../ui/Button'
import { Input } from '../../ui/Input'
import type { Job, JobStatus } from '../../features/jobs/types'

type JobDetails = { job: Job; last_location: { lat: number; lng: number; created_at: string } | null }

export function DriverJobPage() {
  const qc = useQueryClient()
  const { id } = useParams()
  const jobId = Number(id)
  const { token } = useAuth()

  const details = useQuery({
    queryKey: ['job', 'driver', jobId],
    enabled: Number.isFinite(jobId),
    queryFn: () => apiFetch<JobDetails>(`/jobs/${jobId}`, { token }),
  })

  const [lat, setLat] = useState<number>(details.data?.job.pickup_lat ?? 0)
  const [lng, setLng] = useState<number>(details.data?.job.pickup_lng ?? 0)
  const intervalRef = useRef<number | null>(null)
  const socketRef = useRef<Socket | null>(null)

  useEffect(() => {
    if (!token || !Number.isFinite(jobId)) return
    const s = io(config.apiUrl, { auth: { token } })
    socketRef.current = s
    s.emit('job:join', { jobId })
    s.on('job:update', (payload: any) => {
      if (payload?.job?.id === jobId) {
        qc.setQueryData(['job', 'driver', jobId], (prev: any) => ({ ...(prev ?? {}), job: payload.job }))
      }
    })
    return () => {
      s.disconnect()
      socketRef.current = null
    }
  }, [jobId, qc, token])

  useEffect(() => {
    const j = details.data?.job
    if (!j) return
    const last = details.data?.last_location
    if (last) {
      setLat(last.lat)
      setLng(last.lng)
    } else {
      setLat(j.pickup_lat)
      setLng(j.pickup_lng)
    }
  }, [details.data?.job, details.data?.last_location])

  const updateLocation = useMutation({
    mutationFn: (p: { lat: number; lng: number }) =>
      apiFetch<{ ok: true }>(`/jobs/${jobId}/location`, { token, body: p }),
  })

  const setStatus = useMutation({
    mutationFn: (status: JobStatus) => apiFetch<{ job: Job }>(`/jobs/${jobId}/status`, { token, body: { status } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['job', 'driver', jobId] }),
  })

  const job = details.data?.job ?? null
  const canSimulate = Boolean(job && job.status !== 'completed' && job.status !== 'cancelled')
  const pickup = useMemo(() => (job ? { lat: job.pickup_lat, lng: job.pickup_lng } : null), [job])
  const dropoff = useMemo(() => (job ? { lat: job.dropoff_lat, lng: job.dropoff_lng } : null), [job])

  function stopSim() {
    if (intervalRef.current) window.clearInterval(intervalRef.current)
    intervalRef.current = null
  }

  function startSim() {
    if (!job || !pickup || !dropoff) return
    stopSim()
    let t = 0
    intervalRef.current = window.setInterval(() => {
      t = Math.min(1, t + 0.05)
      const nextLat = pickup.lat + (dropoff.lat - pickup.lat) * t
      const nextLng = pickup.lng + (dropoff.lng - pickup.lng) * t
      setLat(nextLat)
      setLng(nextLng)
      updateLocation.mutate({ lat: nextLat, lng: nextLng })
      if (t >= 1) stopSim()
    }, 1200)
  }

  useEffect(() => stopSim, [])

  if (!Number.isFinite(jobId)) return <div className="text-sm text-rose-300">Invalid job id</div>
  if (details.isLoading) return <div className="text-sm text-slate-400">Loading…</div>
  if (details.error) return <div className="text-sm text-rose-300">{details.error.message}</div>
  if (!job) return <div className="text-sm text-slate-400">Not found</div>

  return (
    <div className="grid gap-6">
      <div>
        <h2 className="text-xl font-semibold">
          Driver view • job #{job.id} • {job.type.toUpperCase()}
        </h2>
        <div className="mt-1 text-sm text-slate-400">
          Status: <span className="text-slate-200">{job.status}</span>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <div className="text-sm font-semibold">Status controls</div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="ghost" onClick={() => setStatus.mutate('enroute')} disabled={setStatus.isPending}>
              Mark enroute
            </Button>
            <Button onClick={() => setStatus.mutate('completed')} disabled={setStatus.isPending}>
              Complete
            </Button>
            <Button variant="ghost" onClick={() => setStatus.mutate('cancelled')} disabled={setStatus.isPending}>
              Cancel
            </Button>
          </div>
          {setStatus.error ? <div className="mt-3 text-sm text-rose-300">{setStatus.error.message}</div> : null}
        </Card>

        <Card>
          <div className="text-sm font-semibold">Send location</div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className="grid gap-1">
              <div className="text-xs text-slate-400">Lat</div>
              <Input value={String(lat)} onChange={(e) => setLat(Number(e.target.value))} />
            </div>
            <div className="grid gap-1">
              <div className="text-xs text-slate-400">Lng</div>
              <Input value={String(lng)} onChange={(e) => setLng(Number(e.target.value))} />
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button onClick={() => updateLocation.mutate({ lat, lng })} disabled={updateLocation.isPending}>
              Send update
            </Button>
            <Button variant="ghost" onClick={startSim} disabled={!canSimulate}>
              Simulate movement
            </Button>
            <Button variant="ghost" onClick={stopSim}>
              Stop
            </Button>
          </div>
          {updateLocation.error ? <div className="mt-3 text-sm text-rose-300">{updateLocation.error.message}</div> : null}
        </Card>
      </div>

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
      </Card>
    </div>
  )
}


