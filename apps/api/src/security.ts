import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import { env } from './env'

export type Role = 'user' | 'driver'

export type JwtClaims = {
  sub: string
  role: Role
}

export function signToken(role: Role, id: number) {
  const claims: JwtClaims = { sub: String(id), role }
  return jwt.sign(claims, env.JWT_SECRET, { expiresIn: '7d' })
}

export function verifyToken(token: string): JwtClaims {
  return jwt.verify(token, env.JWT_SECRET) as JwtClaims
}

export async function hashPassword(password: string) {
  const salt = await bcrypt.genSalt(10)
  return bcrypt.hash(password, salt)
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash)
}


