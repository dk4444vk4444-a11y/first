import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Loader2, Lock, Mail, Zap } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { signIn } = useAuth()
  const navigate = useNavigate()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    const { error } = await signIn(email, password)
    setLoading(false)
    if (error) {
      setError(error)
    } else {
      navigate('/dashboard')
    }
  }

  return (
    <div className="auth-container">
      {/* Background glows */}
      <div className="auth-bg-glow" style={{
        width: 400, height: 400, top: -100, left: -100,
        background: 'rgba(232, 121, 249, 0.08)'
      }} />
      <div className="auth-bg-glow" style={{
        width: 300, height: 300, bottom: -50, right: -50,
        background: 'rgba(56, 189, 248, 0.08)'
      }} />

      <div className="auth-card fade-in">
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{
            width: 56, height: 56,
            background: 'var(--gradient-primary)',
            borderRadius: 16,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 16px',
            boxShadow: 'var(--glow-primary)'
          }}>
            <Zap size={28} color="white" />
          </div>
          <h1 style={{ fontSize: '1.5rem', marginBottom: 6 }}>Welcome to SmartSeg</h1>
          <p style={{ fontSize: '0.875rem' }}>AI-Powered Waste Segregation Analytics</p>
        </div>

        {error && (
          <div style={{
            background: 'rgba(248, 113, 113, 0.1)',
            border: '1px solid rgba(248, 113, 113, 0.3)',
            borderRadius: 8, padding: '10px 14px',
            marginBottom: 16, fontSize: '0.875rem',
            color: '#f87171'
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <div style={{ position: 'relative' }}>
              <Mail size={16} style={{
                position: 'absolute', left: 12, top: '50%',
                transform: 'translateY(-50%)', color: 'var(--text-muted)'
              }} />
              <input
                type="email"
                className="form-input"
                style={{ paddingLeft: 38 }}
                placeholder="operator@facility.gov.in"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <div style={{ position: 'relative' }}>
              <Lock size={16} style={{
                position: 'absolute', left: 12, top: '50%',
                transform: 'translateY(-50%)', color: 'var(--text-muted)'
              }} />
              <input
                type={showPw ? 'text' : 'password'}
                className="form-input"
                style={{ paddingLeft: 38, paddingRight: 38 }}
                placeholder="••••••••"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                onClick={() => setShowPw(s => !s)}
                style={{
                  position: 'absolute', right: 10, top: '50%',
                  transform: 'translateY(-50%)', background: 'none',
                  border: 'none', cursor: 'pointer', color: 'var(--text-muted)',
                  padding: 4, display: 'flex'
                }}
              >
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 20 }}>
            <Link to="/forgot-password" style={{ fontSize: '0.8rem', color: 'var(--accent-primary)' }}>
              Forgot password?
            </Link>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} disabled={loading}>
            {loading ? <><Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> Signing in...</> : 'Sign In'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: 24, fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
          Don't have an account?{' '}
          <Link to="/register" style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>Register</Link>
        </div>

        {/* Demo credentials */}
        <div style={{
          marginTop: 24, padding: '12px 16px',
          background: 'rgba(56, 189, 248, 0.05)',
          border: '1px solid rgba(56, 189, 248, 0.2)',
          borderRadius: 8
        }}>
          <div style={{ fontSize: '0.7rem', fontWeight: 600, color: '#38bdf8', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>
            🚀 Demo Credentials (Ready to Use)
          </div>
          {[
            { role: 'Admin', email: 'admin@smartseg.demo', badge: '#e879f9' },
            { role: 'Operator', email: 'operator@smartseg.demo', badge: '#38bdf8' },
            { role: 'Analyst', email: 'analyst@smartseg.demo', badge: '#34d399' },
          ].map(cred => (
            <div key={cred.role} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <span style={{ fontSize: '0.65rem', padding: '1px 6px', borderRadius: 8, background: `${cred.badge}20`, color: cred.badge, fontWeight: 600 }}>
                {cred.role}
              </span>
              <button
                type="button"
                onClick={() => { setEmail(cred.email); setPassword('smartseg123') }}
                style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', background: 'none', border: 'none', cursor: 'pointer', padding: 0, textAlign: 'left' }}
              >
                {cred.email} / <span style={{ color: 'var(--text-muted)' }}>smartseg123</span>
              </button>
            </div>
          ))}
          <div style={{ marginTop: 6, fontSize: '0.68rem', color: 'var(--text-muted)' }}>
            Click any row to auto-fill credentials
          </div>
        </div>

        {/* Brand line */}
        <div style={{ textAlign: 'center', marginTop: 24, fontSize: '0.7rem', color: 'var(--text-muted)' }}>
          Team IGNITCH • GEC Godda • BIT Sindri Innovathon 2026
        </div>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}
