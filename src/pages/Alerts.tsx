import { useEffect, useState, useCallback } from 'react'
import { AlertTriangle, Bell, CheckCircle, Clock, Filter, X } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useFacility } from '../contexts/FacilityContext'
import { useAuth } from '../contexts/AuthContext'
import type { Alert } from '../lib/types'
import { getRelativeTime } from '../lib/calculations'

type TabType = 'active' | 'acknowledged' | 'history'

export default function Alerts() {
  const { activeFacility } = useFacility()
  const { user } = useAuth()
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<TabType>('active')
  const [severityFilter, setSeverityFilter] = useState<'all' | 'critical' | 'warning'>('all')
  const [acknowledging, setAcknowledging] = useState<string | null>(null)

  const fetchAlerts = useCallback(async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('alerts')
      .select('*')
      .eq('facility_id', activeFacility!.id)
      .order('triggered_at', { ascending: false })
    if (!error && data) setAlerts(data as Alert[])
    setLoading(false)
  }, [activeFacility])

  useEffect(() => {
    if (activeFacility) fetchAlerts()
  }, [activeFacility, fetchAlerts])

  // Realtime subscription
  useEffect(() => {
    if (!activeFacility) return
    const channel = supabase
      .channel(`alerts-${activeFacility.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'alerts', filter: `facility_id=eq.${activeFacility.id}` },
        () => fetchAlerts()
      )
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [activeFacility, fetchAlerts])

  async function acknowledgeAlert(alertId: string) {
    if (!user) return
    setAcknowledging(alertId)
    await supabase.from('alerts').update({
      acknowledged_at: new Date().toISOString(),
      acknowledged_by: user.id,
      is_active: false
    }).eq('id', alertId)
    setAcknowledging(null)
    fetchAlerts()
  }

  const activeAlerts = alerts.filter(a => a.is_active && !a.acknowledged_at)
  const acknowledgedAlerts = alerts.filter(a => a.acknowledged_at && !a.is_active)
  const historyAlerts = alerts

  const tabAlerts = {
    active: activeAlerts,
    acknowledged: acknowledgedAlerts,
    history: historyAlerts,
  }[activeTab]

  const filtered = severityFilter === 'all' ? tabAlerts : tabAlerts.filter(a => a.severity === severityFilter)

  const criticalCount = activeAlerts.filter(a => a.severity === 'critical').length
  const warningCount = activeAlerts.filter(a => a.severity === 'warning').length

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title"><Bell size={22} color="var(--accent-primary)" /> Alert Center</h1>
        <p className="page-subtitle">{activeFacility?.name} — System alerts and anomaly notifications</p>
      </div>

      {/* Summary Cards */}
      <div className="stats-grid" style={{ marginBottom: 20 }}>
        <div className="card" style={{ border: criticalCount > 0 ? '1px solid rgba(248,113,113,0.3)' : undefined }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 500, marginBottom: 6 }}>Critical Alerts</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: criticalCount > 0 ? '#f87171' : 'var(--text-primary)' }}>
                {criticalCount}
              </div>
            </div>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(248,113,113,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <AlertTriangle size={20} color="#f87171" />
            </div>
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 6 }}>Requires immediate action</div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 500, marginBottom: 6 }}>Warnings</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: warningCount > 0 ? '#fbbf24' : 'var(--text-primary)' }}>
                {warningCount}
              </div>
            </div>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(251,191,36,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Clock size={20} color="#fbbf24" />
            </div>
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 6 }}>Monitor and resolve</div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 500, marginBottom: 6 }}>Resolved Today</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: '#34d399' }}>
                {acknowledgedAlerts.length}
              </div>
            </div>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(52,211,153,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CheckCircle size={20} color="#34d399" />
            </div>
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 6 }}>Acknowledged alerts</div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 500, marginBottom: 6 }}>Total Alerts</div>
              <div style={{ fontSize: '2rem', fontWeight: 800 }}>{alerts.length}</div>
            </div>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(232,121,249,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Bell size={20} color="#e879f9" />
            </div>
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 6 }}>All time history</div>
        </div>
      </div>

      {/* Tabs and filters */}
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
          <div className="tabs">
            {(['active', 'acknowledged', 'history'] as TabType[]).map(tab => (
              <button key={tab} className={`tab ${activeTab === tab ? 'active' : ''}`} onClick={() => setActiveTab(tab)}>
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
                {tab === 'active' && activeAlerts.length > 0 && (
                  <span style={{ marginLeft: 6, background: 'rgba(248,113,113,0.3)', color: '#f87171', borderRadius: 10, padding: '0 6px', fontSize: '0.7rem' }}>
                    {activeAlerts.length}
                  </span>
                )}
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <Filter size={14} color="var(--text-muted)" />
            <select className="form-input" style={{ width: 'auto', fontSize: '0.8rem', padding: '6px 28px 6px 10px' }}
              value={severityFilter} onChange={e => setSeverityFilter(e.target.value as 'all' | 'critical' | 'warning')}>
              <option value="all">All Severity</option>
              <option value="critical">Critical Only</option>
              <option value="warning">Warnings Only</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: 80 }} />)}
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '48px 0' }}>
            <CheckCircle size={40} color="#34d399" style={{ margin: '0 auto 12px', display: 'block' }} />
            <div style={{ fontWeight: 600, marginBottom: 4 }}>
              {activeTab === 'active' ? 'All systems operating normally' : 'No alerts in this category'}
            </div>
            <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
              {activeTab === 'active' ? 'No active alerts requiring attention' : 'Try a different filter or date range'}
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {filtered.map(alert => (
              <div key={alert.id} className={`alert-card ${alert.severity}`}>
                <div style={{
                  width: 36, height: 36, borderRadius: 8, flexShrink: 0,
                  background: alert.severity === 'critical' ? 'rgba(248,113,113,0.15)' : 'rgba(251,191,36,0.15)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>
                  <AlertTriangle size={18} color={alert.severity === 'critical' ? '#f87171' : '#fbbf24'} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span className={`badge badge-${alert.severity === 'critical' ? 'critical' : 'warning'}`}>
                      {alert.severity}
                    </span>
                    <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>{alert.type}</span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginLeft: 'auto' }}>
                      {getRelativeTime(alert.triggered_at)}
                    </span>
                  </div>
                  {alert.message && (
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4 }}>{alert.message}</div>
                  )}
                  {alert.acknowledged_at && (
                    <div style={{ fontSize: '0.75rem', color: '#34d399', marginTop: 4 }}>
                      ✓ Acknowledged {getRelativeTime(alert.acknowledged_at)}
                    </div>
                  )}
                </div>
                {(user?.role === 'admin' || user?.role === 'operator') && !alert.acknowledged_at && (
                  <button
                    className="btn btn-sm btn-secondary"
                    onClick={() => acknowledgeAlert(alert.id)}
                    disabled={acknowledging === alert.id}
                    style={{ flexShrink: 0 }}
                  >
                    {acknowledging === alert.id ? '...' : <><X size={12} /> Acknowledge</>}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
