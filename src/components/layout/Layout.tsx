import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import TopBar from './TopBar'

interface LayoutProps {
  alertCount?: number
}

export default function Layout({ alertCount = 0 }: LayoutProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  const sidebarWidth = sidebarCollapsed ? 64 : 240

  return (
    <div className="app-shell">
      {/* Overlay for mobile */}
      {mobileOpen && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 45 }}
          onClick={() => setMobileOpen(false)}
        />
      )}

      <Sidebar
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(c => !c)}
        alertCount={alertCount}
      />

      <div
        className="main-content"
        style={{ marginLeft: sidebarWidth }}
      >
        <TopBar
          onMenuClick={() => setMobileOpen(m => !m)}
          alertCount={alertCount}
        />
        <main className="page-container fade-in">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
