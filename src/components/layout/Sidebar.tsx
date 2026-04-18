import { NavLink, useNavigate } from 'react-router-dom'
import {
  BarChart3, Bell, ChevronLeft, ChevronRight,
  LayoutDashboard, LogOut, Map, Settings, ShieldCheck,
  FileText, User, Zap
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useFacility } from '../../contexts/FacilityContext'

interface SidebarProps {
  collapsed: boolean
  onToggle: () => void
  alertCount?: number
}

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/analytics', icon: BarChart3, label: 'Analytics' },
  { to: '/alerts', icon: Bell, label: 'Alerts', badge: true },
  { to: '/reports', icon: FileText, label: 'Reports' },
  { to: '/map', icon: Map, label: 'Facility Map' },
]

const adminItems = [
  { to: '/admin', icon: ShieldCheck, label: 'Admin Panel' },
]

const bottomItems = [
  { to: '/settings', icon: Settings, label: 'Settings' },
]

export default function Sidebar({ collapsed, onToggle, alertCount = 0 }: SidebarProps) {
  const { user, signOut } = useAuth()
  const { } = useFacility()
  const navigate = useNavigate()

  async function handleSignOut() {
    await signOut()
    navigate('/login')
  }

  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">
          <Zap size={20} color="white" />
        </div>
        {!collapsed && (
          <div>
            <div className="sidebar-logo-text">SmartSeg</div>
            <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: 1 }}>
              AI Waste Analytics
            </div>
          </div>
        )}
        <button
          onClick={onToggle}
          className="btn btn-icon btn-secondary"
          style={{ marginLeft: 'auto', padding: 4, minWidth: 24, minHeight: 24 }}
        >
          {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </button>
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        {!collapsed && <div className="sidebar-section-label">Monitoring</div>}

        {navItems.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            title={collapsed ? item.label : undefined}
          >
            <item.icon size={18} className="sidebar-link-icon" />
            {!collapsed && <span>{item.label}</span>}
            {!collapsed && item.badge && alertCount > 0 && (
              <span className="sidebar-badge">{alertCount}</span>
            )}
            {collapsed && item.badge && alertCount > 0 && (
              <span style={{
                position: 'absolute', top: 6, right: 6,
                width: 8, height: 8, borderRadius: '50%',
                background: '#f87171'
              }} />
            )}
          </NavLink>
        ))}

        {user?.role === 'admin' && (
          <>
            {!collapsed && <div className="sidebar-section-label" style={{ marginTop: 12 }}>Administration</div>}
            {adminItems.map(item => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                title={collapsed ? item.label : undefined}
              >
                <item.icon size={18} className="sidebar-link-icon" />
                {!collapsed && <span>{item.label}</span>}
              </NavLink>
            ))}
          </>
        )}

        <div style={{ flex: 1 }} />

        {bottomItems.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            title={collapsed ? item.label : undefined}
          >
            <item.icon size={18} className="sidebar-link-icon" />
            {!collapsed && <span>{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* User footer */}
      <div className="sidebar-footer">
        <div className="sidebar-link" style={{ cursor: 'default' }}>
          <div style={{
            width: 32, height: 32, borderRadius: 8,
            background: 'var(--gradient-primary)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 700, fontSize: '0.8rem', color: 'white', flexShrink: 0
          }}>
            {user?.name?.charAt(0).toUpperCase() || <User size={16} />}
          </div>
          {!collapsed && (
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user?.name}
              </div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                {user?.role}
              </div>
            </div>
          )}
          {!collapsed && (
            <button
              onClick={handleSignOut}
              className="btn btn-icon btn-secondary"
              title="Sign out"
              style={{ padding: 6, flexShrink: 0 }}
            >
              <LogOut size={14} />
            </button>
          )}
        </div>
        {collapsed && (
          <button onClick={handleSignOut} className="sidebar-link btn-icon" title="Sign out">
            <LogOut size={18} className="sidebar-link-icon" />
          </button>
        )}
      </div>
    </aside>
  )
}
