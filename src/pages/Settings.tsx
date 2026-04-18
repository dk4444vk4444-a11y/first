import { useState } from 'react'
import { Loader2, Save, Settings, User, Bell, Shield, Palette } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import { ROLE_CONFIG } from '../lib/types'

type SettingsTab = 'profile' | 'notifications' | 'security' | 'appearance'

export default function SettingsPage() {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState<SettingsTab>('profile')
  const [name, setName] = useState(user?.name || '')
  const [phone, setPhone] = useState(user?.phone || '')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [notifEmail, setNotifEmail] = useState(user?.notification_email ?? true)
  const [notifSms, setNotifSms] = useState(user?.notification_sms ?? false)

  async function saveProfile() {
    if (!user) return
    setSaving(true)
    await supabase.from('profiles').update({ name, phone }).eq('id', user.id)
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  async function saveNotifications() {
    if (!user) return
    setSaving(true)
    await supabase.from('profiles').update({ notification_email: notifEmail, notification_sms: notifSms }).eq('id', user.id)
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const roleCfg = user ? ROLE_CONFIG[user.role] : null

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title"><Settings size={22} color="var(--accent-primary)" /> Settings</h1>
        <p className="page-subtitle">Manage your account preferences and configuration</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr', gap: 20, alignItems: 'start' }}>
        {/* Settings sidebar */}
        <div className="card" style={{ padding: 8 }}>
          {([
            { tab: 'profile', icon: User, label: 'Profile' },
            { tab: 'notifications', icon: Bell, label: 'Notifications' },
            { tab: 'security', icon: Shield, label: 'Security' },
            { tab: 'appearance', icon: Palette, label: 'Appearance' },
          ] as const).map(item => (
            <button
              key={item.tab}
              onClick={() => setActiveTab(item.tab)}
              style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '10px 12px', borderRadius: 8, width: '100%',
                border: 'none', background: activeTab === item.tab ? 'rgba(232,121,249,0.12)' : 'transparent',
                color: activeTab === item.tab ? 'var(--accent-primary)' : 'var(--text-secondary)',
                fontWeight: activeTab === item.tab ? 600 : 500,
                fontSize: '0.875rem', cursor: 'pointer', textAlign: 'left',
                transition: 'all 0.2s'
              }}
            >
              <item.icon size={16} />
              {item.label}
            </button>
          ))}
        </div>

        {/* Settings content */}
        <div className="card">
          {activeTab === 'profile' && (
            <div>
              <h2 style={{ fontSize: '1rem', marginBottom: 20 }}>Profile Information</h2>

              {/* User role badge */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24, padding: '16px', background: 'rgba(255,255,255,0.03)', borderRadius: 10, border: '1px solid var(--border)' }}>
                <div style={{
                  width: 52, height: 52, borderRadius: 12,
                  background: `${roleCfg?.color}30`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '1.4rem', fontWeight: 800, color: roleCfg?.color
                }}>
                  {user?.name?.charAt(0).toUpperCase()}
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '1rem' }}>{user?.name}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 2 }}>{user?.email}</div>
                  <span className={`badge badge-${user?.role}`} style={{ marginTop: 6, display: 'inline-flex' }}>
                    {roleCfg?.label}
                  </span>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input className="form-input" value={name} onChange={e => setName(e.target.value)} />
              </div>

              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input className="form-input" value={user?.email || ''} disabled style={{ opacity: 0.6 }} />
                <span className="form-error" style={{ color: 'var(--text-muted)' }}>Email cannot be changed here</span>
              </div>

              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input className="form-input" placeholder="+91 98765 43210" value={phone} onChange={e => setPhone(e.target.value)} />
              </div>

              <div className="form-group">
                <label className="form-label">Timezone</label>
                <select className="form-input form-select">
                  <option value="Asia/Kolkata">IST — India Standard Time (UTC+5:30)</option>
                  <option value="UTC">UTC</option>
                </select>
              </div>

              <button className="btn btn-primary" onClick={saveProfile} disabled={saving}>
                {saving ? <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> : <Save size={14} />}
                {saved ? '✓ Saved!' : 'Save Changes'}
              </button>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div>
              <h2 style={{ fontSize: '1rem', marginBottom: 20 }}>Notification Preferences</h2>

              {[
                { key: 'email', label: 'Email Notifications', desc: 'Receive alert emails for critical events', state: notifEmail, setState: setNotifEmail },
                { key: 'sms', label: 'SMS Notifications', desc: 'Receive SMS for critical alerts (India only)', state: notifSms, setState: setNotifSms },
              ].map(item => (
                <div key={item.key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 0', borderBottom: '1px solid var(--border)' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.875rem', marginBottom: 2 }}>{item.label}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{item.desc}</div>
                  </div>
                  <button
                    onClick={() => item.setState(!item.state)}
                    style={{
                      width: 44, height: 24, borderRadius: 12,
                      background: item.state ? 'var(--accent-primary)' : 'var(--bg-card)',
                      border: `1px solid ${item.state ? 'var(--accent-primary)' : 'var(--border)'}`,
                      position: 'relative', cursor: 'pointer', transition: 'all 0.2s'
                    }}
                  >
                    <div style={{
                      width: 18, height: 18, borderRadius: '50%', background: 'white',
                      position: 'absolute', top: 2,
                      left: item.state ? 22 : 2,
                      transition: 'left 0.2s',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.3)'
                    }} />
                  </button>
                </div>
              ))}

              <button className="btn btn-primary" style={{ marginTop: 20 }} onClick={saveNotifications} disabled={saving}>
                {saving ? <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> : <Save size={14} />}
                {saved ? '✓ Saved!' : 'Save Preferences'}
              </button>
            </div>
          )}

          {activeTab === 'security' && (
            <div>
              <h2 style={{ fontSize: '1rem', marginBottom: 20 }}>Security Settings</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {[
                  { label: 'Change Password', desc: 'Update your login password', btn: 'Change Password' },
                  { label: 'Two-Factor Authentication (2FA)', desc: 'Add TOTP authenticator for extra security (Admin/Operator)', btn: 'Enable 2FA' },
                  { label: 'Active Sessions', desc: 'View and revoke active login sessions', btn: 'View Sessions' },
                  { label: 'API Key', desc: 'Your personal API key for robot integrations', btn: 'Regenerate Key' },
                ].map(item => (
                  <div key={item.label} style={{ padding: 16, background: 'rgba(255,255,255,0.03)', borderRadius: 10, border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.875rem', marginBottom: 2 }}>{item.label}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{item.desc}</div>
                    </div>
                    <button className="btn btn-sm btn-secondary">{item.btn}</button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'appearance' && (
            <div>
              <h2 style={{ fontSize: '1rem', marginBottom: 20 }}>Appearance & Display</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div>
                  <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 10 }}>THEME</div>
                  <div style={{ display: 'flex', gap: 10 }}>
                    {['Dark', 'Light', 'System'].map(theme => (
                      <button key={theme} className={`btn btn-sm ${theme === 'Dark' ? 'btn-primary' : 'btn-secondary'}`}>
                        {theme === 'Dark' ? '🌙' : theme === 'Light' ? '☀️' : '💻'} {theme}
                      </button>
                    ))}
                  </div>
                </div>
                <div style={{ padding: 16, background: 'rgba(232,121,249,0.05)', border: '1px solid rgba(232,121,249,0.2)', borderRadius: 10 }}>
                  <div style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: 4 }}>SmartSeg Dark Theme (Active)</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Deep navy background • Magenta/pink accents • White text — optimized for operational environments</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 10 }}>LANGUAGE</div>
                  <select className="form-input" style={{ width: 'auto' }}>
                    <option value="en">English</option>
                    <option value="hi">हिंदी (Hindi)</option>
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}
