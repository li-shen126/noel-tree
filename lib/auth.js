import crypto from 'node:crypto'
import { data, save } from './db.js'

export const SESSION_COOKIE = 'noel_session'
const SESSION_MS = 1000 * 60 * 60 * 24 * 30

export function normalizeNickname(value) {
  return String(value ?? '').trim().replace(/\s+/g, ' ')
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex')
  return `${salt}:${hash}`
}

export function verifyPassword(password, stored) {
  if (typeof stored !== 'string' || !stored.includes(':')) return false
  const [salt, expected] = stored.split(':')
  try {
    const actual = crypto.scryptSync(String(password), salt, 64)
    const expectedBuffer = Buffer.from(expected, 'hex')
    return expectedBuffer.length === actual.length && crypto.timingSafeEqual(actual, expectedBuffer)
  } catch {
    return false
  }
}

export function createSession(userId) {
  const token = crypto.randomBytes(32).toString('base64url')
  const now = Date.now()
  data.sessions = data.sessions.filter((session) => new Date(session.expiresAt).getTime() > now)
  data.sessions.push({
    token,
    userId,
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + SESSION_MS).toISOString(),
  })
  save()
  return token
}

export function findSession(token) {
  if (!token) return null
  const now = Date.now()
  const session = data.sessions.find((item) => item.token === token)
  if (!session) return null
  if (new Date(session.expiresAt).getTime() <= now) {
    data.sessions = data.sessions.filter((item) => item.token !== token)
    save()
    return null
  }
  return session
}

export function destroySession(token) {
  if (!token) return
  const before = data.sessions.length
  data.sessions = data.sessions.filter((item) => item.token !== token)
  if (data.sessions.length !== before) save()
}

export function parseCookies(header = '') {
  const result = {}
  for (const part of String(header).split(';')) {
    const index = part.indexOf('=')
    if (index < 0) continue
    const key = part.slice(0, index).trim()
    if (!key) continue
    try {
      result[key] = decodeURIComponent(part.slice(index + 1).trim())
    } catch {
      result[key] = part.slice(index + 1).trim()
    }
  }
  return result
}

export function sessionCookie(token, maxAgeSeconds = SESSION_MS / 1000) {
  return [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
  ].join('; ')
}

export function clearSessionCookie() {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`
}

export function findUserById(id) {
  return data.users.find((user) => user.id === id) ?? null
}

export function publicUser(user) {
  if (!user) return null
  return { id: user.id, nickname: user.nickname }
}
