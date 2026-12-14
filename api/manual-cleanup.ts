import { VercelRequest, VercelResponse } from '@vercel/node'
import { getSupabaseAdmin } from './_lib/supabaseAdmin.js'
import { isAdminRequest, sendMissingConfig, sendUnauthorized } from './_lib/auth.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  if (!(await isAdminRequest(req))) return sendUnauthorized(res)
  const supabase = getSupabaseAdmin()
  if (!supabase) return sendMissingConfig(res)

  try {
    // Get all cancelled appointments
    const { data: allAppointments, error: fetchError } = await supabase
      .from('appointments')
      .select('id, created_at, status')
      .eq('status', 'cancelled')

    if (fetchError) {
      throw fetchError
    }

    if (!allAppointments || allAppointments.length === 0) {
      return res.status(200).json({
        success: true,
        message: 'No cancelled appointments found',
        deleted: 0,
      })
    }

    // Calculate 3 days ago
    const threeDaysAgo = new Date()
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3)

    // Find appointments older than 3 days
    const appointmentsToDelete = allAppointments.filter((appt) => {
      const createdDate = new Date(appt.created_at)
      return createdDate < threeDaysAgo
    })

    if (appointmentsToDelete.length === 0) {
      return res.status(200).json({
        success: true,
        message: 'No cancelled appointments older than 3 days found',
        deleted: 0,
      })
    }

    // Delete the old appointments
    const idsToDelete = appointmentsToDelete.map((a) => a.id)

    const { error: deleteError } = await supabase
      .from('appointments')
      .delete()
      .in('id', idsToDelete)

    if (deleteError) {
      throw deleteError
    }

    console.log(`Manual cleanup completed. Deleted ${idsToDelete.length} cancelled appointments older than 3 days.`)

    return res.status(200).json({
      success: true,
      message: `Successfully deleted ${idsToDelete.length} cancelled appointments older than 3 days`,
      deleted: idsToDelete.length,
      appointmentIds: idsToDelete,
      cutoffDate: threeDaysAgo.toISOString().split('T')[0],
      timestamp: new Date().toISOString(),
    })
  } catch (error: any) {
    console.error('Manual cleanup error:', error)
    return res.status(500).json({
      error: 'Manual cleanup failed',
      message: error?.message || 'Unknown error',
    })
  }
}
