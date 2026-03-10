import type { NextFunction, Request, Response } from 'express'
import { verifyToken, type Role } from './security'

export type AuthedRequest = Request & {
  auth?: { role: Role; id: number }
}

export function requireAuth(roles?: Role[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    const header = req.header('authorization') ?? ''
    const token = header.startsWith('Bearer ') ? header.slice('Bearer '.length) : ''
    if (!token) return res.status(401).json({ error: 'Unauthorized' })

    try {
      const claims = verifyToken(token)
      const role = claims.role
      const id = Number(claims.sub)
      if (!Number.isFinite(id)) return res.status(401).json({ error: 'Unauthorized' })
      if (roles && !roles.includes(role)) return res.status(403).json({ error: 'Forbidden' })
      req.auth = { role, id }
      next()
    } catch {
      return res.status(401).json({ error: 'Unauthorized' })
    }
  }
}


