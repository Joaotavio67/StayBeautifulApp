import { Routes, Route, Navigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'

// Public pages
import HomePage from './pages/HomePage'
import BookingPage from './pages/BookingPage'
import ConfirmationPage from './pages/ConfirmationPage'
import CancelPage from './pages/CancelPage'

// Admin pages
import AdminLoginPage from './pages/admin/LoginPage'
import AdminAgendaPage from './pages/admin/AgendaPage'
import AdminHistoryPage from './pages/admin/HistoryPage'
import AdminClientsPage from './pages/admin/ClientsPage'
import AdminServicesPage from './pages/admin/ServicesPage'
import AdminBlocksPage from './pages/admin/BlocksPage'
import AdminSettingsPage from './pages/admin/SettingsPage'
import AdminLayout from './components/AdminLayout'

/**
 * Lets only the salon's admin into the panel (T06). The database enforces the
 * same rule; this just sends everyone else to the right page.
 */
function RequireAdmin({ children }: { children: React.ReactNode }) {
  // undefined = still loading, null = logged out
  const [userId, setUserId] = useState<string | null | undefined>(undefined)
  // Kept with the user it belongs to, so a new login never reuses an old answer.
  const [check, setCheck] = useState<{ userId: string; result: 'admin' | 'client' | 'error' } | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUserId(data.session?.user.id ?? null))
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user.id ?? null)
    })
    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!userId) return
    let stale = false
    supabase.rpc('is_admin').then(({ data, error }) => {
      if (stale) return
      if (error) console.error('[admin] permission check failed:', error)
      setCheck({ userId, result: error ? 'error' : data === true ? 'admin' : 'client' })
    })
    return () => { stale = true }
  }, [userId, attempt])

  if (userId === null) return <Navigate to="/admin/login" replace />

  const result = check && check.userId === userId ? check.result : null

  if (result === 'error') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', padding: '1.25rem', textAlign: 'center' }}>
        <p>Não foi possível verificar o seu acesso. Confira a internet e tente de novo.</p>
        <button className="btn btn--filled" onClick={() => { setCheck(null); setAttempt(a => a + 1) }}>
          Tentar de novo
        </button>
      </div>
    )
  }

  if (!result) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
        <div className="spinner" />
      </div>
    )
  }

  return result === 'admin' ? <>{children}</> : <Navigate to="/agendar" replace />
}

export default function App() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<HomePage />} />
      <Route path="/agendar" element={<BookingPage />} />
      <Route path="/confirmacao" element={<ConfirmationPage />} />
      <Route path="/cancelar/:token" element={<CancelPage />} />

      {/* Admin */}
      <Route path="/admin/login" element={<AdminLoginPage />} />
      <Route
        path="/admin"
        element={
          <RequireAdmin>
            <AdminLayout />
          </RequireAdmin>
        }
      >
        <Route index element={<Navigate to="/admin/agenda" replace />} />
        <Route path="agenda" element={<AdminAgendaPage />} />
        <Route path="historico" element={<AdminHistoryPage />} />
        <Route path="clientes" element={<AdminClientsPage />} />
        <Route path="servicos" element={<AdminServicesPage />} />
        <Route path="bloqueios" element={<AdminBlocksPage />} />
        <Route path="configuracoes" element={<AdminSettingsPage />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
