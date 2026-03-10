import { Router } from 'express'
import { z } from 'zod'
import { db } from '../db'
import { hashPassword, signToken, verifyPassword } from '../security'
import { requireAuth, type AuthedRequest } from '../httpAuth'

export const authRouter = Router()

const signupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(2),
})

authRouter.post('/signup', async (req, res) => {
  const parsed = signupSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Invalid input', details: parsed.error.flatten() })

  const { email, password, name } = parsed.data
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email) as { id: number } | undefined
  if (existing) return res.status(409).json({ error: 'Email already in use' })

  const password_hash = await hashPassword(password)
  const info = db
    .prepare('INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)')
    .run(email, password_hash, name)
  const id = Number(info.lastInsertRowid)
  const token = signToken('user', id)
  return res.json({ token, user: { id, email, name } })
})

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

authRouter.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Invalid input' })

  const { email, password } = parsed.data
  const row = db
    .prepare('SELECT id, email, name, password_hash FROM users WHERE email = ?')
    .get(email) as { id: number; email: string; name: string; password_hash: string } | undefined
  if (!row) return res.status(401).json({ error: 'Invalid credentials' })

  const ok = await verifyPassword(password, row.password_hash)
  if (!ok) return res.status(401).json({ error: 'Invalid credentials' })

  const token = signToken('user', row.id)
  return res.json({ token, user: { id: row.id, email: row.email, name: row.name } })
})

authRouter.get('/me', requireAuth(['user']), (req: AuthedRequest, res) => {
  const id = req.auth!.id
  const row = db.prepare('SELECT id, email, name FROM users WHERE id = ?').get(id) as
    | { id: number; email: string; name: string }
    | undefined
  if (!row) return res.status(404).json({ error: 'Not found' })
  return res.json({ user: row })
})


