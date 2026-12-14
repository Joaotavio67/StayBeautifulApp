import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { readEnv } from './env.js'

let client: SupabaseClient | null = null

/**
 * Service-role Supabase client for API routes, created on first use.
 *
 * Created lazily (not at module load) so a route can still answer 401 when the
 * server's Supabase variables are missing, instead of crashing before its
 * auth check runs. Returns null when the variables are not configured.
 */
export function getSupabaseAdmin(): SupabaseClient | null {
  if (client) return client
  const url = readEnv('SUPABASE_URL') || readEnv('VITE_SUPABASE_URL')
  const key = readEnv('SUPABASE_SERVICE_ROLE_KEY')
  if (!url || !key) return null
  client = createClient(url, key, { auth: { persistSession: false } })
  return client
}
