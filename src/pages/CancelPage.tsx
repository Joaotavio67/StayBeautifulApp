import { useParams, Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { supabase } from '../lib/supabase'
import type { Appointment, BlockedSlot, Service, WorkingHours } from '../lib/supabase'
import { formatDateBR, formatPrice, getAvailableSlots, getBookingFloor } from '../lib/utils'
import { DEFAULT_WORKING_HOURS, useSalonInfo } from '../lib/salonInfo'
import {
  removeCalendarEventForAppointment,
  removeCalendarEventsForComboGroup,
  syncAppointmentToCalendar,
} from '../lib/calendar'
import { addToPhoneCalendar } from '../lib/clientCalendar'
import Header from '../components/Header'
import Footer from '../components/Footer'
import DiamondDivider from '../components/DiamondDivider'
import Calendar from '../components/Calendar'

type AppointmentWithService = Appointment & { service?: Service }

// S08 rules; the reschedule_by_token database function checks them again.
const RESCHEDULE_MIN_HOURS = 24
const RESCHEDULE_MAX_COUNT = 2
// Raised by the T01 overlap trigger when someone else took the slot first.
const SLOT_TAKEN_CODE = '23P01'
const SLOT_TAKEN_MESSAGE = 'Esse horário acabou de ser reservado, escolha outro.'

interface BusySlot {
  appointment_date: string
  appointment_time: string
  status: Appointment['status']
  service_id: string | null
  duration_minutes: number | null
  combo_group_id: string | null
  combo_name: string | null
}

function busySlotToAppointment(slot: BusySlot): Appointment {
  const { duration_minutes, ...rest } = slot
  return {
    ...rest,
    service: duration_minutes != null ? ({ duration_minutes } as Service) : undefined,
  } as Appointment
}

/** Hours from now until the appointment starts (the salon is in São Paulo, UTC-3). */
function hoursUntil(appt: Appointment): number {
  const start = new Date(`${appt.appointment_date}T${appt.appointment_time.slice(0, 5)}:00-03:00`)
  return (start.getTime() - Date.now()) / 3_600_000
}

export default function CancelPage() {
  const { token } = useParams<{ token: string }>()
  const { info: salon } = useSalonInfo()
  const [appt, setAppt] = useState<AppointmentWithService | null>(null)
  const [loading, setLoading] = useState(true)
  const [cancelledMode, setCancelledMode] = useState<'single' | 'all' | null>(null)
  const [error, setError] = useState('')
  const [confirming, setConfirming] = useState(false)

  // Reschedule flow (S08)
  const [mode, setMode] = useState<'view' | 'reschedule' | 'rescheduled'>('view')
  const [busy, setBusy] = useState<Appointment[]>([])
  const [blockedSlots, setBlockedSlots] = useState<BlockedSlot[]>([])
  const [workingHours, setWorkingHours] = useState<WorkingHours>(DEFAULT_WORKING_HOURS)
  const [slotsLoading, setSlotsLoading] = useState(false)
  const [newDate, setNewDate] = useState<Date | null>(null)
  const [newTime, setNewTime] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!token) return
    // Database functions look the appointment up by its link token only (T03).
    supabase
      .rpc('get_appointment_by_token', { p_token: token })
      .then(({ data, error: err }) => {
        if (err || !data) setError('Agendamento não encontrado ou já cancelado.')
        else setAppt(data as AppointmentWithService)
        setLoading(false)
      })
  }, [token])

  async function handleCancelSingle() {
    if (!appt) return
    setConfirming(true)
    const { data: cancelled, error: err } = await supabase
      .rpc('cancel_by_token', { p_token: appt.cancel_token, p_entire_combo: false })
    if (err || !cancelled) {
      setError('Erro ao cancelar. Tente novamente.')
    } else {
      removeCalendarEventForAppointment(appt.id)
      setCancelledMode('single')
    }
    setConfirming(false)
  }

  async function handleCancelEntireCombo() {
    if (!appt || !appt.combo_group_id) return
    if (!confirm('Tem certeza que deseja cancelar TODAS as 4 sessões deste combo?')) return
    setConfirming(true)
    const { data: cancelled, error: err } = await supabase
      .rpc('cancel_by_token', { p_token: appt.cancel_token, p_entire_combo: true })

    if (err || !cancelled) {
      setError('Erro ao cancelar o combo. Tente novamente.')
    } else {
      removeCalendarEventsForComboGroup(appt.combo_group_id)
      setCancelledMode('all')
    }
    setConfirming(false)
  }

  /** Busy slots without this appointment's own slot, so it does not block itself. */
  async function loadBusySlots(current: Appointment) {
    const { data } = await supabase.rpc('get_busy_slots')
    const all = ((data || []) as BusySlot[]).map(busySlotToAppointment)
    const ownIndex = all.findIndex(a =>
      !a.combo_group_id &&
      a.service_id === current.service_id &&
      a.appointment_date === current.appointment_date &&
      a.appointment_time.slice(0, 5) === current.appointment_time.slice(0, 5)
    )
    if (ownIndex >= 0) all.splice(ownIndex, 1)
    setBusy(all)
  }

  async function startReschedule() {
    if (!appt) return
    setMode('reschedule')
    setNewDate(null)
    setNewTime(null)
    setSlotsLoading(true)
    const [, blockedRes, settingsRes] = await Promise.all([
      loadBusySlots(appt),
      supabase.from('blocked_slots').select('*').eq('is_active', true),
      supabase.from('settings').select('*').eq('key', 'working_hours').single(),
    ])
    if (blockedRes.data) setBlockedSlots(blockedRes.data)
    if (settingsRes.data?.value) setWorkingHours(settingsRes.data.value as WorkingHours)
    setSlotsLoading(false)
  }

  async function handleConfirmReschedule() {
    if (!appt || !newDate || !newTime) return
    setSaving(true)
    const dateStr = format(newDate, 'yyyy-MM-dd')
    const { data, error: err } = await supabase.rpc('reschedule_by_token', {
      p_token: appt.cancel_token,
      p_date: dateStr,
      p_time: `${newTime}:00`,
    })

    if (err) {
      setSaving(false)
      if (err.code === SLOT_TAKEN_CODE) {
        // AC7: the original appointment is untouched; pick another time.
        await loadBusySlots(appt)
        setNewTime(null)
        alert(SLOT_TAKEN_MESSAGE)
        return
      }
      if (err.code?.startsWith('SB')) {
        alert(err.message)
        if (err.code !== 'SB005') window.location.reload()
        return
      }
      alert('Erro ao reagendar. Tente novamente.')
      return
    }

    const updated = data as AppointmentWithService
    // Move the event on the professional's Google Calendar: remove the old one
    // (it still has the old event id), then create it at the new date and time.
    await removeCalendarEventForAppointment(appt.id)
    syncAppointmentToCalendar({
      appointmentId: appt.id,
      clientName: appt.client_name,
      clientPhone: appt.client_phone,
      serviceName: appt.service?.name ?? 'Serviço',
      date: updated.appointment_date,
      time: updated.appointment_time,
      durationMinutes: appt.service?.duration_minutes ?? 60,
      notes: [
        appt.notes,
        `Reagendado pela cliente pelo link (antes: ${formatDateBR(appt.appointment_date)} às ${appt.appointment_time.slice(0, 5)})`,
      ].filter(Boolean).join(' · '),
    })

    setAppt(updated)
    setMode('rescheduled')
    setSaving(false)
  }

  const isCombo = Boolean(appt?.combo_group_id)
  const tooLate = appt ? hoursUntil(appt) < RESCHEDULE_MIN_HOURS : false
  const limitReached = (appt?.reschedule_count ?? 0) >= RESCHEDULE_MAX_COUNT
  const canReschedule = Boolean(appt) && !isCombo && !tooLate && !limitReached

  const whatsappUrl = appt
    ? `https://wa.me/55${salon.whatsapp}?text=${encodeURIComponent(
        `Olá, ${salon.professional.split(' ')[0]}! Meu nome é ${appt.client_name}. ` +
        `Tenho ${appt.service?.name ?? 'um atendimento'} marcado para ${formatDateBR(appt.appointment_date)} às ${appt.appointment_time.slice(0, 5)} e preciso trocar o horário.`
      )}`
    : '#'

  const slots = appt?.service && newDate
    ? getAvailableSlots(newDate, appt.service, workingHours, busy, blockedSlots).filter(slot =>
        // AC2: never offer the time that is already hers.
        !(format(newDate, 'yyyy-MM-dd') === appt.appointment_date && slot === appt.appointment_time.slice(0, 5))
      )
    : []
  const minDate = appt?.service ? getBookingFloor(appt.service, workingHours, busy, blockedSlots) : undefined

  const saveToPhoneCalendar = () => appt && addToPhoneCalendar([{
    uid: appt.id,
    serviceName: isCombo
      ? `${appt.service?.name ?? appt.combo_name ?? 'Combo'} (Sessão ${appt.combo_session_index} de 4)`
      : appt.service?.name ?? 'Atendimento',
    date: appt.appointment_date,
    time: appt.appointment_time,
    durationMinutes: appt.service?.duration_minutes ?? 60,
    cancelUrl: window.location.href,
  }])

  const detailsCard = appt && (
    <div className="card" style={{ textAlign: 'left', marginBottom: '1.5rem' }}>
      {isCombo && (
        <div style={{ marginBottom: '0.75rem', textAlign: 'center' }}>
          <span className="badge badge--combo" style={{ fontSize: '0.85rem' }}>
            {appt.combo_name || 'Combo'} · Sessão {appt.combo_session_index} de 4
          </span>
        </div>
      )}

      {[
        { label: isCombo ? 'Serviço desta sessão' : 'Serviço', value: appt.service?.name ?? appt.combo_name },
        { label: 'Data', value: formatDateBR(appt.appointment_date) },
        { label: 'Horário', value: appt.appointment_time.slice(0, 5) },
        { label: 'Valor', value: formatPrice(appt.price ?? appt.service?.price ?? 0) },
      ].map(row => (
        <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.6rem 0', borderBottom: '1px solid var(--color-border)', gap: '1rem' }}>
          <span style={{ fontFamily: 'var(--font-elegant)', fontSize: '0.8rem', fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--color-black)' }}>
            {row.label}
          </span>
          <span style={{ fontSize: '0.95rem', textAlign: 'right', fontWeight: 500 }}>{row.value}</span>
        </div>
      ))}
    </div>
  )

  return (
    <>
      <Header />
      <div style={{ padding: '4rem 1.25rem 6rem', minHeight: '80vh' }}>
        <div className="container" style={{ maxWidth: '500px', textAlign: 'center' }}>

          {loading && <div className="spinner" />}

          {!loading && error && (
            <>
              <div style={{ fontSize: '3.5rem', marginBottom: '1rem' }}>⚠️</div>
              <h1 className="page-title" style={{ fontSize: '2.5rem' }}>Ops...</h1>
              <p className="info-text" style={{ marginTop: '0.5rem' }}>{error}</p>
              <DiamondDivider />
              <Link to="/" className="btn">← Voltar ao início</Link>
            </>
          )}

          {!loading && !error && cancelledMode && (
            <>
              <div style={{ fontSize: '3.5rem', marginBottom: '1rem' }}>✓</div>
              <h1 className="page-title" style={{ fontSize: '2.5rem' }}>Cancelado!</h1>
              <p className="info-text" style={{ marginTop: '0.5rem' }}>
                {cancelledMode === 'all'
                  ? 'Todas as sessões deste combo foram canceladas e os horários liberados.'
                  : 'Seu agendamento foi cancelado e o horário liberado para outras clientes.'}
              </p>
              <DiamondDivider />
              <Link to="/agendar" className="btn">Fazer novo agendamento</Link>
            </>
          )}

          {/* ── Rescheduled (AC3) ── */}
          {!loading && !error && !cancelledMode && appt && mode === 'rescheduled' && (
            <>
              <div style={{ fontSize: '3.5rem', marginBottom: '1rem' }}>✨</div>
              <h1 className="page-title" style={{ fontSize: '2.5rem' }}>Reagendado!</h1>
              <p className="page-subtitle">
                Nos vemos em {formatDateBR(appt.appointment_date)} às {appt.appointment_time.slice(0, 5)} 🖤
              </p>
              <DiamondDivider />
              {detailsCard}
              <button className="btn btn--full" style={{ marginBottom: '1rem' }} onClick={saveToPhoneCalendar}>
                📅 Salvar na minha agenda
              </button>
              <p className="info-text">
                O horário antigo foi liberado e a agenda da {salon.professional.split(' ')[0]} já foi atualizada.
                Este mesmo link continua valendo para cancelar ou reagendar.
              </p>
            </>
          )}

          {/* ── Pick a new date and time (AC2) ── */}
          {!loading && !error && !cancelledMode && appt && mode === 'reschedule' && (
            <>
              <div style={{ fontSize: '3.5rem', marginBottom: '1rem' }}>🗓️</div>
              <h1 className="page-title" style={{ fontSize: '2.5rem' }}>Reagendar</h1>
              <p className="page-subtitle">
                {appt.service?.name} · agendado para{formatDateBR(appt.appointment_date)} às {appt.appointment_time.slice(0, 5)}
              </p>
              <DiamondDivider />

              {slotsLoading ? <div className="spinner" /> : (
                <div style={{ textAlign: 'left' }}>
                  <Calendar
                    selected={newDate}
                    onSelect={date => { setNewDate(date); setNewTime(null) }}
                    workingHours={workingHours}
                    blockedSlots={blockedSlots}
                    minDate={minDate}
                  />

                  {newDate && (
                    <div style={{ marginTop: '1.5rem' }} className="animate-in">
                      <p style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--color-black)', marginBottom: '0.5rem' }}>
                        {format(newDate, "EEEE, d 'de' MMMM", { locale: ptBR })} — horários disponíveis
                      </p>
                      {slots.length === 0 ? (
                        <p style={{ color: '#8B0000', fontStyle: 'italic', padding: '1rem 0' }}>
                          Nenhum horário disponível nesta data. Tente outro dia.
                        </p>
                      ) : (
                        <div className="slots-grid">
                          {slots.map(slot => (
                            <div
                              key={slot}
                              className={`slot${newTime === slot ? ' slot--selected' : ''}`}
                              onClick={() => setNewTime(slot)}
                            >
                              {slot}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {newDate && newTime && (
                <div className="notice-box" style={{ marginTop: '1.5rem' }}>
                  Novo horário: <strong>{format(newDate, 'EEEE, dd/MM', { locale: ptBR })} às {newTime}</strong>.
                  O horário de {formatDateBR(appt.appointment_date)} às {appt.appointment_time.slice(0, 5)} será liberado.
                </div>
              )}

              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.5rem' }}>
                <button className="btn btn--ghost" onClick={() => setMode('view')} disabled={saving}>← Voltar</button>
                <button
                  className="btn"
                  style={{ flex: 1 }}
                  onClick={handleConfirmReschedule}
                  disabled={!newDate || !newTime || saving}
                >
                  {saving ? 'Reagendando...' : 'Confirmar novo horário'}
                </button>
              </div>
            </>
          )}

          {/* ── Appointment details with Reschedule / Cancel (AC1, AC4–AC6) ── */}
          {!loading && !error && !cancelledMode && appt && mode === 'view' && (
            <>
              <div style={{ fontSize: '3.5rem', marginBottom: '1rem' }}>🗓️</div>
              <h1 className="page-title" style={{ fontSize: '2.5rem' }}>Seu agendamento</h1>
              <p className="page-subtitle">{isCombo ? 'cancelar sessão' : 'reagendar ou cancelar'}</p>

              <DiamondDivider />

              {detailsCard}

              <button className="btn btn--full" style={{ marginBottom: '1.5rem' }} onClick={saveToPhoneCalendar}>
                📅 Salvar na minha agenda
              </button>

              {!isCombo && (canReschedule ? (
                <button className="btn btn--filled btn--full" style={{ marginBottom: '1.5rem' }} onClick={startReschedule}>
                  🔁 Reagendar (trocar data ou horário)
                </button>
              ) : (
                <div className="notice-box" style={{ marginBottom: '1.5rem' }}>
                  <p style={{ marginBottom: '0.75rem' }}>
                    {tooLate
                      ? 'Faltam menos de 24h. Para trocar o horário, fale com a profissional pelo WhatsApp.'
                      : 'Este agendamento já foi reagendado 2 vezes. Para trocar o horário, fale com a profissional pelo WhatsApp.'}
                  </p>
                  <a className="btn btn--full" href={whatsappUrl} target="_blank" rel="noreferrer">
                    Falar com a profissional no WhatsApp
                  </a>
                </div>
              ))}

              <div className="notice-box">
                Quer cancelar? O horário ficará imediatamente disponível para outras clientes.
              </div>

              {isCombo ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <button
                    className="btn btn--danger"
                    onClick={handleCancelSingle}
                    disabled={confirming}
                  >
                    {confirming ? 'Cancelando...' : `Cancelar apenas a Sessão ${appt.combo_session_index}`}
                  </button>
                  <button
                    className="btn btn--danger"
                    style={{ background: '#5a1010', color: '#fff', borderColor: '#5a1010' }}
                    onClick={handleCancelEntireCombo}
                    disabled={confirming}
                  >
                    {confirming ? 'Cancelando...' : 'Cancelar o Combo Inteiro (todas as 4 sessões)'}
                  </button>
                  <Link to="/" className="btn btn--ghost" style={{ marginTop: '0.5rem' }}>
                    ← Manter agendamento
                  </Link>
                </div>
              ) : (
                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  <Link to="/" className="btn btn--ghost" style={{ flex: 1, justifyContent: 'center' }}>← Voltar</Link>
                  <button
                    className="btn btn--danger"
                    style={{ flex: 1 }}
                    onClick={handleCancelSingle}
                    disabled={confirming}
                  >
                    {confirming ? 'Cancelando...' : 'Confirmar cancelamento'}
                  </button>
                </div>
              )}
            </>
          )}

        </div>
      </div>
      <Footer />
    </>
  )
}
