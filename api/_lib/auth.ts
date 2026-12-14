import type { VercelRequest, VercelResponse } from '@vercel/node'
import { createHash, timingSafeEqual } from 'node:crypto'
import { getSupabaseAdmin } from './supabaseAdmin.js'
import { readEnv } from './env.js'

function bearerToken(req: VercelRequest): string | null {
  const header = req.headers.authorization
  if (!header || !header.startsWith('Bearer ')) return null
  const token = header.slice('Bearer '.length).trim()
  return token || null
}

/** Constant-time comparison, so response timing does not leak the secret. */
function safeEqual(a: string, b: string): boolean {
  const ha = createHash('sha256').update(a).digest()
  const hb = createHash('sha256').update(b).digest()
  return timingSafeEqual(ha, hb)
}

/**
 * True when the request comes from the salon's admin: either the
 * ADMIN_CLEANUP_TOKEN (for scripts) or the access token of a logged-in
 * Supabase session (the admin panel).
 *
 * Today the only Supabase Auth user is the professional, so any valid session
 * counts as admin. When client login is built, T06 must narrow this check.
 */
export async function isAdminRequest(req: VercelRequest): Promise<boolean> {
  const token = bearerToken(req)
  if (!token) return false

  const adminToken = readEnv('ADMIN_CLEANUP_TOKEN')
  if (adminToken && safeEqual(token, adminToken)) return true

  const supabase = getSupabaseAdmin()
  if (!supabase) return false
  const { data, error } = await supabase.auth.getUser(token)
  return !error && Boolean(data.user)
}

/**
 * True when the request comes from Vercel Cron, which sends
 * `Authorization: Bearer <CRON_SECRET>` once CRON_SECRET is set in the project.
 * Without CRON_SECRET configured, no request passes.
 */
export function isCronRequest(req: VercelRequest): boolean {
  const secret = readEnv('CRON_SECRET')
  const token = bearerToken(req)
  return Boolean(secret && token && safeEqual(token, secret))
}

export function sendUnauthorized(res: VercelResponse) {
  return res.status(401).json({ error: 'Unauthorized' })
}

export function sendMissingConfig(res: VercelResponse) {
  return res.status(500).json({ error: 'Server is missing Supabase configuration' })
}
