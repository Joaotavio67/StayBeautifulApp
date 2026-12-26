import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import type { Client } from '../../lib/supabase'
import { formatPhone, rawPhone } from '../../lib/utils'

/** Lower case, no accents, so "gloria" finds "Glória". */
function searchKey(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()
}

function matches(client: Client, search: string): boolean {
  const term = searchKey(search)
  if (!term) return true
  if (searchKey(client.name).includes(term)) return true
  // Phone search only when no letters were typed: "(11) 9", "99999-1234"...
  const digits = rawPhone(term)
  return digits !== '' && !/[a-z]/.test(term) && (client.phone ?? '').includes(digits)
}

/** Keeps the right digits when a number is pasted with the +55 in front. */
function maskPhone(value: string): string {
  const digits = rawPhone(value)
  if (digits === '') return ''
  return formatPhone(digits.length === 13 && digits.startsWith('55') ? digits.slice(2) : digits)
}

function visitsLabel(visits: number): string {
  return visits === 1 ? '1 atendimento' : `${visits} atendimentos`
}

export default function AdminClientsPage() {
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [search, setSearch] = useState('')
  const [order, setOrder] = useState<'visits' | 'name'>('visits')
  const [editing, setEditing] = useState<Client | null>(null)
  const [form, setForm] = useState({ name: '', phone: '', notes: '' })
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  async function load() {
    const { data, error } = await supabase.rpc('list_clients')
    if (error) console.error('[clients] load failed:', error)
    else setClients(data as Client[])
    setLoadError(Boolean(error))
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const visible = clients
    .filter(c => matches(c, search))
    .sort((a, b) =>
      (order === 'visits' ? b.visits - a.visits : 0) || a.name.localeCompare(b.name, 'pt-BR'))

  function openEdit(client: Client) {
    setEditing(client)
    setForm({ name: client.name, phone: maskPhone(client.phone ?? ''), notes: client.notes ?? '' })
    setFormError('')
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!editing) return
    setSaving(true)
    setFormError('')
    // The database checks every rule and answers with a message for the screen.
    const { error } = await supabase.rpc('update_client', {
      p_id: editing.id,
      p_name: form.name,
      p_phone: form.phone,
      p_notes: form.notes,
    })
    setSaving(false)
    if (error) {
      console.error('[clients] save failed:', error)
      setFormError(error.code?.startsWith('SB')
        ? error.message
        : 'Não foi possível salvar. Confira a internet e tente de novo.')
      return
    }
    setEditing(null)
    load()
  }

  return (
    <div>
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.75rem' }}>Clientes</h1>
        <p style={{ color: 'var(--color-black)', fontSize: '0.9rem' }}>
          Toda cliente que agenda entra aqui sozinha. Encontre pelo nome ou telefone e corrija os dados.
        </p>
      </div>

      {loading && <div className="spinner" />}

      {loadError && (
        <div role="alert" style={{ textAlign: 'center', padding: '2rem 1rem' }}>
          <p style={{ marginBottom: '1rem' }}>Não foi possível carregar as clientes. Confira a internet e tente de novo.</p>
          <button className="btn btn--filled" onClick={load}>Tentar de novo</button>
        </div>
      )}

      {!loading && !loadError && (
        <>
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
            <div style={{ flex: '1 1 240px' }}>
              <label className="label" htmlFor="client-search" style={{ marginBottom: '0.2rem', display: 'block' }}>Buscar</label>
              <input
                id="client-search"
                className="input"
                type="search"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Nome ou telefone"
              />
            </div>
            <div>
              <label className="label" htmlFor="client-order" style={{ marginBottom: '0.2rem', display: 'block' }}>Ordenar por</label>
              <select
                id="client-order"
                className="input"
                style={{ width: 'auto' }}
                value={order}
                onChange={e => setOrder(e.target.value as 'visits' | 'name')}
              >
                <option value="visits">Mais atendimentos</option>
                <option value="name">Nome</option>
              </select>
            </div>
          </div>

          <p role="status" style={{ marginBottom: '1rem', fontSize: '0.85rem', color: 'var(--color-muted)' }}>
            {visible.length === 1 ? '1 cliente' : `${visible.length} clientes`}
          </p>

          {visible.length === 0 && (
            <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--color-black)' }}>
              <p style={{ fontStyle: 'italic', fontSize: '1rem' }}>
                {search.trim() ? 'Nenhuma cliente encontrada.' : 'Nenhuma cliente ainda. Elas aparecem aqui depois do primeiro agendamento.'}
              </p>
            </div>
          )}

          {visible.map(client => (
            <div key={client.id} className="appt-card">
              <div className="appt-card__info">
                <div className="appt-card__name">{client.name}</div>
                <div className="appt-card__meta">
                  <div>
                    📱{' '}
                    {client.phone ? (
                      <a
                        href={`https://wa.me/55${client.phone}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: 'inherit', textDecoration: 'underline' }}
                      >
                        {formatPhone(client.phone)}
                      </a>
                    ) : 'Sem telefone'}
                  </div>
                  <div>✂️ {visitsLabel(client.visits)}</div>
                </div>
              </div>
              <div className="appt-card__actions">
                <button className="btn btn--sm" onClick={() => openEdit(client)} aria-label={`Editar ${client.name}`}>
                  Editar
                </button>
              </div>
            </div>
          ))}
        </>
      )}

      {editing && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && !saving && setEditing(null)}>
          <form className="modal" role="dialog" aria-modal="true" aria-labelledby="client-form-title" onSubmit={handleSave} noValidate>
            <h2 id="client-form-title" className="modal__title">Editar cliente</h2>
            <div className="field">
              <label className="label" htmlFor="client-name">Nome *</label>
              <input id="client-name" className="input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="field">
              <label className="label" htmlFor="client-phone">WhatsApp{editing.phone ? ' *' : ''}</label>
              <input
                id="client-phone"
                className="input"
                type="tel"
                value={form.phone}
                onChange={e => setForm(f => ({ ...f, phone: maskPhone(e.target.value) }))}
                placeholder="(11) 99999-9999"
              />
            </div>
            <div className="field">
              <label className="label" htmlFor="client-notes">Observação (opcional)</label>
              <textarea
                id="client-notes"
                className="input"
                rows={3}
                maxLength={1000}
                value={form.notes}
                onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                placeholder="Ex: prefere sábado de manhã"
                aria-describedby="client-notes-hint"
              />
              <p id="client-notes-hint" style={{ fontSize: '0.82rem', color: 'var(--color-muted)' }}>
                Só você vê. Não anote dados de saúde, como alergias ou gravidez.
              </p>
            </div>

            {formError && <p role="alert" className="input-error-msg">{formError}</p>}

            <div className="modal__actions">
              <button type="button" className="btn btn--ghost" onClick={() => setEditing(null)} disabled={saving}>Cancelar</button>
              <button type="submit" className="btn btn--filled" disabled={saving}>{saving ? 'Salvando...' : 'Salvar'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
