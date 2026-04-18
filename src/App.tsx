import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { FacilityProvider } from './contexts/FacilityContext'
import Layout from './components/layout/Layout'
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import Dashboard from './pages/Dashboard'
import Analytics from './pages/Analytics'
import Alerts from './pages/Alerts'
import Reports from './pages/Reports'
import FacilityMap from './pages/FacilityMap'
import Admin from './pages/Admin'
import SettingsPage from './pages/Settings'
import { supabase } from './lib/supabase'

function LoadingScreen() {
  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center',
      justifyContent: 'center', background: 'var(--bg-base)',
      flexDirection: 'column', gap: 16
    }}>
      <div style={{
        width: 52, height: 52, background: 'var(--gradient-primary)',
        borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center',
        boxShadow: 'var(--glow-primary)'
      }}>
        <span style={{ fontSize: '1.6rem' }}>⚡</span>
      </div>
      <div style={{ textAlign: 'center' }}>
        <div style={{ color: 'var(--text-primary)', fontWeight: 600, marginBottom: 4 }}>SmartSeg</div>
        <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Initializing...</div>
      </div>
      <div style={{
        width: 120, height: 3, background: 'var(--bg-card)', borderRadius: 2, overflow: 'hidden'
      }}>
        <div style={{
          height: '100%', background: 'var(--gradient-primary)', borderRadius: 2,
          animation: 'loadBar 1.5s ease-in-out infinite'
        }} />
      </div>
      <style>{`
        @keyframes loadBar {
          0% { width: 0; margin-left: 0; }
          50% { width: 80%; margin-left: 10%; }
          100% { width: 0; margin-left: 120px; }
        }
      `}</style>
    </div>
  )
}

function ProtectedRoute({ children, adminOnly = false }: { children: React.ReactNode; adminOnly?: boolean }) {
  const { user, loading } = useAuth()

  // Show loading but with a max timeout—never hang forever
  if (loading) return <LoadingScreen />
  if (!user) return <Navigate to="/login" replace />
  if (adminOnly && user.role !== 'admin') return <Navigate to="/dashboard" replace />
  return <>{children}</>
}

function AppRoutes() {
  const { user } = useAuth()
  const [alertCount, setAlertCount] = useState(0)

  useEffect(() => {
    if (!user) return
    // Fetch active alert count
    supabase
      .from('alerts')
      .select('*', { count: 'exact', head: true })
      .eq('is_active', true)
      .then(({ count }) => setAlertCount(count || 0))

    // Subscribe to realtime alert changes
    const channel = supabase.channel('global-alerts')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'alerts' }, () => {
        supabase.from('alerts')
          .select('*', { count: 'exact', head: true })
          .eq('is_active', true)
          .then(({ count }) => setAlertCount(count || 0))
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [user])

  return (
    <Routes>
      {/* Auth routes */}
      <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <Login />} />
      <Route path="/register" element={user ? <Navigate to="/dashboard" replace /> : <Register />} />

      {/* Protected routes with layout */}
      <Route path="/" element={
        <ProtectedRoute>
          <FacilityProvider>
            <Layout alertCount={alertCount} />
          </FacilityProvider>
        </ProtectedRoute>
      }>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="alerts" element={<Alerts />} />
        <Route path="reports" element={<Reports />} />
        <Route path="map" element={<FacilityMap />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="admin" element={
          <ProtectedRoute adminOnly>
            <Admin />
          </ProtectedRoute>
        } />
      </Route>

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}
