import { VercelRequest, VercelResponse } from '@vercel/node'
import { getSupabaseAdmin } from './_lib/supabaseAdmin.js'
import { sendMissingConfig } from './_lib/auth.js'

export default async function handler(_req: VercelRequest, res: VercelResponse) {
  const supabase = getSupabaseAdmin()
  if (!supabase) return sendMissingConfig(res)

  try {
    const { data: services, error } = await supabase
      .from('services')
      .select('id, name, price, duration_minutes')
      .eq('is_active', true)
      .order('name')

    if (error) throw error

    return res.status(200).json({
      success: true,
      services: services || [],
    })
  } catch (error: any) {
    return res.status(500).json({
      error: 'Failed to list services',
      message: error?.message || 'Unknown error',
    })
  }
}
