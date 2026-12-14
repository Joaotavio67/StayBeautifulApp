import { VercelRequest, VercelResponse } from '@vercel/node'
import { randomUUID } from 'node:crypto'

import { getSupabaseAdmin } from './_lib/supabaseAdmin.js'
import { isAdminRequest, sendMissingConfig, sendUnauthorized } from './_lib/auth.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  if (!(await isAdminRequest(req))) return sendUnauthorized(res)
  const supabase = getSupabaseAdmin()
  if (!supabase) return sendMissingConfig(res)

  const { serviceId, clientName, clientPhone, appointmentDate, appointmentTime } = req.body

  if (!serviceId || !clientName || !clientPhone || !appointmentDate || !appointmentTime) {
    return res.status(400).json({ error: 'Missing required fields' })
  }

  try {
    // Generate cancel token
    const cancelToken = randomUUID().replace(/-/g, '').substring(0, 32)

    // Get service to get price
    const { data: service, error: serviceError } = await supabase
      .from('services')
      .select('price')
      .eq('id', serviceId)
      .single()

    if (serviceError || !service) {
      return res.status(404).json({ error: 'Service not found' })
    }

    // Insert appointment
    const { data: appointment, error: insertError } = await supabase
      .from('appointments')
      .insert({
        service_id: serviceId,
        client_name: clientName,
        client_phone: clientPhone.replace(/\D/g, ''),
        appointment_date: appointmentDate,
        appointment_time: appointmentTime,
        status: 'confirmed',
        cancel_token: cancelToken,
        price: service.price,
        avisado_whatsapp: false,
      })
      .select('*')
      .single()

    if (insertError || !appointment) {
      throw insertError || new Error('Failed to create appointment')
    }

    return res.status(200).json({
      success: true,
      message: 'Appointment created successfully',
      appointment,
    })
  } catch (error: any) {
    console.error('Create appointment error:', error)
    return res.status(500).json({
      error: 'Failed to create appointment',
      message: error?.message || 'Unknown error',
    })
  }
}
