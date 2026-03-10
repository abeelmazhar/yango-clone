import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import http from 'node:http'
import { Server as IOServer } from 'socket.io'
import { env } from './env'
import { migrate } from './db'
import { authRouter } from './routes/auth'
import { driversRouter } from './routes/drivers'
import { jobsRouter } from './routes/jobs'
import { setIo } from './realtime'
import { verifyToken } from './security'

const app = express()
app.use(helmet())
app.use(
  cors({
    origin: env.CORS_ORIGIN.split(',').map((s) => s.trim()),
    credentials: true,
  })
)
app.use(express.json({ limit: '1mb' }))
app.use(morgan('dev'))

app.get('/health', (_req, res) => res.json({ ok: true }))

app.use('/auth', authRouter)
app.use('/drivers', driversRouter)
app.use('/jobs', jobsRouter)

// Friendly errors for Zod/details already handled in routes; keep generic fallback.
app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err)
  res.status(500).json({ error: 'Internal error' })
})

migrate()

const server = http.createServer(app)

const io = new IOServer(server, {
  cors: { origin: env.CORS_ORIGIN.split(',').map((s) => s.trim()) },
})
setIo(io)

io.use((socket, next) => {
  const token =
    (socket.handshake.auth?.token as string | undefined) ||
    (typeof socket.handshake.headers.authorization === 'string' &&
    socket.handshake.headers.authorization.startsWith('Bearer ')
      ? socket.handshake.headers.authorization.slice('Bearer '.length)
      : undefined)

  if (!token) return next(new Error('Unauthorized'))
  try {
    const claims = verifyToken(token)
    ;(socket.data as any).auth = { role: claims.role, id: Number(claims.sub) }
    return next()
  } catch {
    return next(new Error('Unauthorized'))
  }
})

io.on('connection', (socket) => {
  socket.on('job:join', (payload: unknown) => {
    const parsed = typeof payload === 'object' && payload ? (payload as any) : {}
    const jobId = Number(parsed.jobId)
    if (!Number.isFinite(jobId)) return
    socket.join(`job:${jobId}`)
  })
})

server.listen(env.PORT, () => {
  console.log(`[api] listening on http://localhost:${env.PORT}`)
})


