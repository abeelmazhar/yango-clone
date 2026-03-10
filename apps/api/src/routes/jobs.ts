import { Router } from 'express'
import { z } from 'zod'
import { db } from '../db'
import { requireAuth, type AuthedRequest } from '../httpAuth'
import { calcFare, haversineKm } from '../geo'
import { emitToJob } from '../realtime'
import { sendEmail } from '../notify'

export const jobsRouter = Router()

const createJobSchema = z.object({
  type: z.enum(['ride', 'delivery']),
  pickup: z.object({
    label: z.string().min(2),
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
  }),
  dropoff: z.object({
    label: z.string().min(2),
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
  }),
})

jobsRouter.post('/', requireAuth(['user']), async (req: AuthedRequest, res) => {
  const parsed = createJobSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Invalid input', details: parsed.error.flatten() })

  const { type, pickup, dropoff } = parsed.data
  const distance_km = haversineKm(pickup, dropoff)
  const fare = calcFare(type, distance_km)

  const info = db
    .prepare(
      `INSERT INTO jobs
        (type, user_id, pickup_label, pickup_lat, pickup_lng, dropoff_label, dropoff_lat, dropoff_lng, distance_km, fare)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      type,
      req.auth!.id,
      pickup.label,
      pickup.lat,
      pickup.lng,
      dropoff.label,
      dropoff.lat,
      dropoff.lng,
      distance_km,
      fare
    )

  const id = Number(info.lastInsertRowid)
  const job = getJobById(id)
  emitToJob(id, 'job:update', { job })

  // Basic confirmation notification (email == user's login email)
  const userEmail = db.prepare('SELECT email FROM users WHERE id = ?').get(req.auth!.id) as { email: string }
  await sendEmail(userEmail.email, `${type === 'ride' ? 'Ride' : 'Delivery'} requested`, `Your job #${id} is requested.`)

  return res.json({ job })
})

jobsRouter.get('/mine', requireAuth(['user']), (req: AuthedRequest, res) => {
  const rows = db
    .prepare(
      `SELECT j.*, d.name AS driver_name, d.vehicle AS driver_vehicle, d.plate AS driver_plate
       FROM jobs j
       LEFT JOIN drivers d ON d.id = j.driver_id
       WHERE j.user_id = ?
       ORDER BY j.id DESC
       LIMIT 50`
    )
    .all(req.auth!.id)
  return res.json({ jobs: rows.map(normalizeJob) })
})

jobsRouter.get('/open', requireAuth(['driver']), (req: AuthedRequest, res) => {
  const rows = db
    .prepare(
      `SELECT j.*, u.name AS user_name
       FROM jobs j
       JOIN users u ON u.id = j.user_id
       WHERE j.status = 'requested' AND j.driver_id IS NULL
       ORDER BY j.id ASC
       LIMIT 50`
    )
    .all()
  return res.json({ jobs: rows.map(normalizeJob) })
})

jobsRouter.get('/driver/mine', requireAuth(['driver']), (req: AuthedRequest, res) => {
  const rows = db
    .prepare(
      `SELECT j.*, u.name AS user_name
       FROM jobs j
       JOIN users u ON u.id = j.user_id
       WHERE j.driver_id = ?
       ORDER BY j.id DESC
       LIMIT 50`
    )
    .all(req.auth!.id)
  return res.json({ jobs: rows.map(normalizeJob) })
})

jobsRouter.get('/:id', requireAuth(['user', 'driver']), (req: AuthedRequest, res) => {
  const id = Number(req.params.id)
  const job = getJobById(id)
  if (!job) return res.status(404).json({ error: 'Not found' })

  if (req.auth!.role === 'user' && job.user_id !== req.auth!.id) return res.status(403).json({ error: 'Forbidden' })
  if (req.auth!.role === 'driver' && job.driver_id !== req.auth!.id) return res.status(403).json({ error: 'Forbidden' })

  const lastLoc = db
    .prepare('SELECT lat, lng, created_at FROM job_locations WHERE job_id = ? ORDER BY id DESC LIMIT 1')
    .get(id) as { lat: number; lng: number; created_at: string } | undefined
  return res.json({ job, last_location: lastLoc ?? null })
})

jobsRouter.post('/:id/accept', requireAuth(['driver']), async (req: AuthedRequest, res) => {
  const id = Number(req.params.id)

  const driver = db.prepare('SELECT id, is_available, email FROM drivers WHERE id = ?').get(req.auth!.id) as
    | { id: number; is_available: number; email: string }
    | undefined
  if (!driver) return res.status(404).json({ error: 'Driver not found' })
  if (!driver.is_available) return res.status(400).json({ error: 'Driver not available' })

  const job = getJobById(id)
  if (!job) return res.status(404).json({ error: 'Not found' })
  if (job.status !== 'requested' || job.driver_id) return res.status(409).json({ error: 'Already assigned' })

  const updated = db
    .prepare(
      `UPDATE jobs
       SET driver_id = ?, status = 'accepted', updated_at = datetime('now')
       WHERE id = ? AND status = 'requested' AND driver_id IS NULL`
    )
    .run(req.auth!.id, id)
  if (updated.changes !== 1) return res.status(409).json({ error: 'Already assigned' })

  const next = getJobById(id)
  emitToJob(id, 'job:update', { job: next })

  const userEmail = db.prepare('SELECT email FROM users WHERE id = ?').get(job.user_id) as { email: string }
  await sendEmail(userEmail.email, `Driver accepted job #${id}`, `A driver accepted your job #${id}.`)

  return res.json({ job: next })
})

jobsRouter.post('/:id/status', requireAuth(['driver']), async (req: AuthedRequest, res) => {
  const schema = z.object({ status: z.enum(['enroute', 'completed', 'cancelled']) })
  const parsed = schema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Invalid input' })

  const id = Number(req.params.id)
  const job = getJobById(id)
  if (!job) return res.status(404).json({ error: 'Not found' })
  if (job.driver_id !== req.auth!.id) return res.status(403).json({ error: 'Forbidden' })

  db.prepare('UPDATE jobs SET status = ?, updated_at = datetime(\'now\') WHERE id = ?').run(parsed.data.status, id)
  const next = getJobById(id)
  emitToJob(id, 'job:update', { job: next })

  const userEmail = db.prepare('SELECT email FROM users WHERE id = ?').get(job.user_id) as { email: string }
  await sendEmail(userEmail.email, `Job #${id} status: ${parsed.data.status}`, `Job #${id} is now ${parsed.data.status}.`)

  return res.json({ job: next })
})

jobsRouter.post('/:id/location', requireAuth(['driver']), (req: AuthedRequest, res) => {
  const schema = z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) })
  const parsed = schema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Invalid input' })

  const id = Number(req.params.id)
  const job = getJobById(id)
  if (!job) return res.status(404).json({ error: 'Not found' })
  if (job.driver_id !== req.auth!.id) return res.status(403).json({ error: 'Forbidden' })

  db.prepare('INSERT INTO job_locations (job_id, driver_id, lat, lng) VALUES (?, ?, ?, ?)').run(
    id,
    req.auth!.id,
    parsed.data.lat,
    parsed.data.lng
  )
  emitToJob(id, 'job:location', { job_id: id, lat: parsed.data.lat, lng: parsed.data.lng, at: new Date().toISOString() })
  return res.json({ ok: true })
})

function normalizeJob(row: any) {
  return {
    ...row,
    distance_km: Number(row.distance_km),
    fare: Number(row.fare),
    driver_id: row.driver_id ?? null,
    driver_name: row.driver_name ?? null,
    driver_vehicle: row.driver_vehicle ?? null,
    driver_plate: row.driver_plate ?? null,
  }
}

function getJobById(id: number) {
  const row = db
    .prepare(
      `SELECT j.*, d.name AS driver_name, d.vehicle AS driver_vehicle, d.plate AS driver_plate
       FROM jobs j
       LEFT JOIN drivers d ON d.id = j.driver_id
       WHERE j.id = ?`
    )
    .get(id)
  return row ? normalizeJob(row) : null
}


