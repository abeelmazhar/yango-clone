import { Router } from 'express'
import { z } from 'zod'
import { db } from '../db'
import { hashPassword, signToken, verifyPassword } from '../security'
import { requireAuth, type AuthedRequest } from '../httpAuth'

export const driversRouter = Router()

const driverSignupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(2),
  vehicle: z.string().min(2),
  plate: z.string().min(3),
})

driversRouter.post('/signup', async (req, res) => {
  const parsed = driverSignupSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Invalid input', details: parsed.error.flatten() })

  const { email, password, name, vehicle, plate } = parsed.data
  const existing = db.prepare('SELECT id FROM drivers WHERE email = ?').get(email) as { id: number } | undefined
  if (existing) return res.status(409).json({ error: 'Email already in use' })

  const password_hash = await hashPassword(password)
  const info = db
    .prepare('INSERT INTO drivers (email, password_hash, name, vehicle, plate) VALUES (?, ?, ?, ?, ?)')
    .run(email, password_hash, name, vehicle, plate)
  const id = Number(info.lastInsertRowid)
  const token = signToken('driver', id)
  return res.json({ token, driver: { id, email, name, vehicle, plate, is_available: true } })
})

const driverLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

driversRouter.post('/login', async (req, res) => {
  const parsed = driverLoginSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Invalid input' })

  const { email, password } = parsed.data
  const row = db
    .prepare('SELECT id, email, name, vehicle, plate, is_available, password_hash FROM drivers WHERE email = ?')
    .get(email) as
    | {
        id: number
        email: string
        name: string
        vehicle: string
        plate: string
        is_available: number
        password_hash: string
      }
    | undefined
  if (!row) return res.status(401).json({ error: 'Invalid credentials' })

  const ok = await verifyPassword(password, row.password_hash)
  if (!ok) return res.status(401).json({ error: 'Invalid credentials' })

  const token = signToken('driver', row.id)
  return res.json({
    token,
    driver: {
      id: row.id,
      email: row.email,
      name: row.name,
      vehicle: row.vehicle,
      plate: row.plate,
      is_available: Boolean(row.is_available),
    },
  })
})

driversRouter.get('/me', requireAuth(['driver']), (req: AuthedRequest, res) => {
  const id = req.auth!.id
  const row = db
    .prepare('SELECT id, email, name, vehicle, plate, is_available FROM drivers WHERE id = ?')
    .get(id) as
    | { id: number; email: string; name: string; vehicle: string; plate: string; is_available: number }
    | undefined
  if (!row) return res.status(404).json({ error: 'Not found' })
  return res.json({
    driver: {
      ...row,
      is_available: Boolean(row.is_available),
    },
  })
})

driversRouter.post('/availability', requireAuth(['driver']), (req: AuthedRequest, res) => {
  const schema = z.object({ is_available: z.boolean() })
  const parsed = schema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Invalid input' })
  db.prepare('UPDATE drivers SET is_available = ? WHERE id = ?').run(parsed.data.is_available ? 1 : 0, req.auth!.id)
  return res.json({ ok: true })
})


