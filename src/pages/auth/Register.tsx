import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Loader2, Lock, Mail, User, Zap } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import type { UserRole } from '../../lib/types'

const ROLES: { value: UserRole; label: string; desc: string }[] = [
  { value: 'admin', label: 'Administrator', desc: 'Full system access' },
  { value: 'operator', label: 'Facility Operator', desc: 'Monitor & operate robots' },
  { value: 'analyst', label: 'Municipal Analyst', desc: 'Analytics & reports' },
  { value: 'viewer', label: 'Executive Viewer', desc: 'View-only dashboards' },
]

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'operator' as UserRole })
  const [showPw, setShowPw] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { signUp } = useAuth()
  const navigate = useNavigate()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (form.password.length < 6) { setError('Password must be at least 6 characters'); return }
    setLoading(true)
    const { error } = await signUp(form.email, form.password, form.name, form.role)
    setLoading(false)
    if (error) setError(error)
    else navigate('/dashboard')
  }

  return (
    <div className="auth-container">
      <div className="auth-bg-glow" style={{ width: 400, height: 400, top: -100, right: -100, background: 'rgba(232, 121, 249, 0.08)' }} />
      <div className="auth-bg-glow" style={{ width: 300, height: 300, bottom: -50, left: -50, background: 'rgba(52, 211, 153, 0.06)' }} />

      <div className="auth-card fade-in">
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{
            width: 56, height: 56, background: 'var(--gradient-primary)',
            borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 16px', boxShadow: 'var(--glow-primary)'
          }}>
            <Zap size={28} color="white" />
          </div>
          <h1 style={{ fontSize: '1.4rem', marginBottom: 6 }}>Create Account</h1>
          <p style={{ fontSize: '0.875rem' }}>Join the SmartSeg platform</p>
        </div>

        {error && (
          <div style={{ background: 'rgba(248, 113, 113, 0.1)', border: '1px solid rgba(248, 113, 113, 0.3)', borderRadius: 8, padding: '10px 14px', marginBottom: 16, fontSize: '0.875rem', color: '#f87171' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <div style={{ position: 'relative' }}>
              <User size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input type="text" className="form-input" style={{ paddingLeft: 38 }} placeholder="Rakesh Kumar"
                value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <div style={{ position: 'relative' }}>
              <Mail size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input type="email" className="form-input" style={{ paddingLeft: 38 }} placeholder="rakesh@municipalbhagalpur.gov.in"
                value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <div style={{ position: 'relative' }}>
              <Lock size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input type={showPw ? 'text' : 'password'} className="form-input" style={{ paddingLeft: 38, paddingRight: 38 }}
                placeholder="Min. 6 characters" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} required />
              <button type="button" onClick={() => setShowPw(s => !s)}
                style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 4, display: 'flex' }}>
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Your Role</label>
            <div style={{ display: 'grid', grid: 'auto / 1fr 1fr', gap: 8 }}>
              {ROLES.map(r => (
                <label key={r.value} style={{
                  display: 'flex', flexDirection: 'column', gap: 2,
                  padding: '10px 12px', borderRadius: 8,
                  border: `1px solid ${form.role === r.value ? 'var(--accent-primary)' : 'var(--border)'}`,
                  background: form.role === r.value ? 'rgba(232, 121, 249, 0.08)' : 'var(--bg-input)',
                  cursor: 'pointer', transition: 'all 0.2s'
                }}>
                  <input type="radio" name="role" value={r.value} checked={form.role === r.value}
                    onChange={() => setForm(f => ({ ...f, role: r.value }))} style={{ display: 'none' }} />
                  <span style={{ fontSize: '0.8rem', fontWeight: 600, color: form.role === r.value ? 'var(--accent-primary)' : 'var(--text-primary)' }}>
                    {r.label}
                  </span>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{r.desc}</span>
                </label>
              ))}
            </div>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: 8 }} disabled={loading}>
            {loading ? <><Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> Creating account...</> : 'Create Account'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: 20, fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>Sign in</Link>
        </div>
        <div style={{ textAlign: 'center', marginTop: 16, fontSize: '0.7rem', color: 'var(--text-muted)' }}>
          Team IGNITCH • GEC Godda • BIT Sindri Innovathon 2026
        </div>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}
