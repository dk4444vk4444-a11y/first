import { Bell, Building2, Menu, RefreshCw } from 'lucide-react'
import { useFacility } from '../../contexts/FacilityContext'
import { useAuth } from '../../contexts/AuthContext'

interface TopBarProps {
  onMenuClick: () => void
  alertCount?: number
  onAlertClick?: () => void
}

export default function TopBar({ onMenuClick, alertCount = 0, onAlertClick }: TopBarProps) {
  const { facilities, activeFacility, setActiveFacility } = useFacility()
  const { user } = useAuth()

  function handleFacilityChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const fac = facilities.find(f => f.id === e.target.value)
    if (fac) setActiveFacility(fac)
  }

  return (
    <header className="topbar">
      {/* Mobile menu */}
      <button className="topbar-btn" onClick={onMenuClick} style={{ display: 'none' }} id="mobile-menu-btn">
        <Menu size={18} />
      </button>

      {/* Facility selector */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <Building2 size={16} color="var(--text-muted)" />
        <select
          className="topbar-facility-select"
          value={activeFacility?.id || ''}
          onChange={handleFacilityChange}
        >
          {facilities.map(f => (
            <option key={f.id} value={f.id}>{f.name} — {f.city}</option>
          ))}
        </select>
      </div>

      {/* Status indicator */}
      {activeFacility && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginLeft: 8 }}>
          <div className={`pulse-dot pulse-online`} style={{ width: 8, height: 8 }} />
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            {activeFacility.city}, {activeFacility.state}
          </span>
        </div>
      )}

      <div className="topbar-actions">
        {/* Refresh button */}
        <button className="topbar-btn" title="Refresh data" onClick={() => window.location.reload()}>
          <RefreshCw size={16} />
        </button>

        {/* Notifications */}
        <button className="topbar-btn" title="Notifications" onClick={onAlertClick}>
          <Bell size={16} />
          {alertCount > 0 && <span className="topbar-notification-dot" />}
        </button>

        {/* User avatar */}
        <div className="topbar-avatar" title={user?.name}>
          {user?.name?.charAt(0).toUpperCase() || 'U'}
        </div>
      </div>
    </header>
  )
}
