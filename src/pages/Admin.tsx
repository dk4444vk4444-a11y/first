import { useEffect, useState, useCallback } from 'react'
import { Building2, Key, Loader2, Plus, Power, ShieldCheck, Trash2, User, Users } from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { Facility, Profile } from '../lib/types'
import { ROLE_CONFIG, INDIAN_STATES } from '../lib/types'
import { getRelativeTime } from '../lib/calculations'

type AdminTab = 'users' | 'facilities'

export default function Admin() {
  const [activeTab, setActiveTab] = useState<AdminTab>('users')
  const [users, setUsers] = useState<Profile[]>([])
  const [facilities, setFacilities] = useState<Facility[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddFacility, setShowAddFacility] = useState(false)
  const [newFacility, setNewFacility] = useState({ name: '', address: '', city: '', state: '', lat: '', lng: '' })
  const [saving, setSaving] = useState(false)

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase.from('profiles').select('*').order('created_at', { ascending: false })
    if (data) setUsers(data as Profile[])
    setLoading(false)
  }, [])

  const fetchFacilities = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase.from('facilities').select('*').order('created_at', { ascending: false })
    if (data) setFacilities(data as Facility[])
    setLoading(false)
  }, [])

  useEffect(() => {
    if (activeTab === 'users') fetchUsers()
    else fetchFacilities()
  }, [activeTab, fetchUsers, fetchFacilities])

  async function toggleUserActive(userId: string, current: boolean) {
    await supabase.from('profiles').update({ is_active: !current }).eq('id', userId)
    fetchUsers()
  }

  async function changeRole(userId: string, newRole: string) {
    await supabase.from('profiles').update({ role: newRole }).eq('id', userId)
    fetchUsers()
  }

  async function toggleFacilityActive(facilityId: string, current: boolean) {
    await supabase.from('facilities').update({ is_active: !current }).eq('id', facilityId)
    fetchFacilities()
  }

  async function addFacility(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    await supabase.from('facilities').insert({
      name: newFacility.name,
      address: newFacility.address,
      city: newFacility.city,
      state: newFacility.state,
      lat: newFacility.lat ? parseFloat(newFacility.lat) : null,
      lng: newFacility.lng ? parseFloat(newFacility.lng) : null,
    })
    setSaving(false)
    setShowAddFacility(false)
    setNewFacility({ name: '', address: '', city: '', state: '', lat: '', lng: '' })
    fetchFacilities()
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title"><ShieldCheck size={22} color="var(--accent-primary)" /> Admin Panel</h1>
        <p className="page-subtitle">System administration — user management, facility configuration, API keys</p>
      </div>

      <div className="tabs" style={{ marginBottom: 20 }}>
        <button className={`tab ${activeTab === 'users' ? 'active' : ''}`} onClick={() => setActiveTab('users')}>
          <Users size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} /> Users ({users.length})
        </button>
        <button className={`tab ${activeTab === 'facilities' ? 'active' : ''}`} onClick={() => setActiveTab('facilities')}>
          <Building2 size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} /> Facilities ({facilities.length})
        </button>
      </div>

      {/* USERS TAB */}
      {activeTab === 'users' && (
        <div className="card">
          <div className="card-title" style={{ marginBottom: 14 }}><User size={14} /> Registered Users</div>
          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: 60 }} />)}
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>User</th><th>Role</th><th>Status</th><th>Last Login</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => {
                  const roleCfg = ROLE_CONFIG[u.role]
                  return (
                    <tr key={u.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{
                            width: 32, height: 32, borderRadius: 8,
                            background: `${roleCfg.color}30`,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontWeight: 700, fontSize: '0.875rem', color: roleCfg.color
                          }}>
                            {u.name?.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.875rem' }}>{u.name}</div>
                            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{u.email}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <select className="form-input" style={{ width: 'auto', padding: '4px 28px 4px 8px', fontSize: '0.75rem' }}
                          value={u.role} onChange={e => changeRole(u.id, e.target.value)}>
                          <option value="admin">Admin</option>
                          <option value="operator">Operator</option>
                          <option value="analyst">Analyst</option>
                          <option value="viewer">Viewer</option>
                        </select>
                      </td>
                      <td>
                        <span className={`badge ${u.is_active ? 'badge-online' : 'badge-offline'}`}>
                          {u.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td style={{ fontSize: '0.8rem' }}>
                        {u.last_login ? getRelativeTime(u.last_login) : 'Never'}
                      </td>
                      <td>
                        <button
                          className={`btn btn-sm ${u.is_active ? 'btn-danger' : 'btn-secondary'}`}
                          onClick={() => toggleUserActive(u.id, u.is_active)}
                        >
                          <Power size={12} /> {u.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* FACILITIES TAB */}
      {activeTab === 'facilities' && (
        <>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
            <button className="btn btn-primary" onClick={() => setShowAddFacility(true)}>
              <Plus size={14} /> Add Facility
            </button>
          </div>

          {/* Add facility modal */}
          {showAddFacility && (
            <div style={{
              position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100
            }}>
              <div className="card slide-in-right" style={{ width: 500, maxWidth: '95vw', maxHeight: '90vh', overflowY: 'auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                  <h2 style={{ fontSize: '1.1rem' }}>Register New Facility</h2>
                  <button className="btn btn-icon btn-secondary" onClick={() => setShowAddFacility(false)}>✕</button>
                </div>
                <form onSubmit={addFacility}>
                  <div className="form-group">
                    <label className="form-label">Facility Name *</label>
                    <input className="form-input" required placeholder="Bhagalpur Waste Sorting Hub"
                      value={newFacility.name} onChange={e => setNewFacility(f => ({ ...f, name: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Address</label>
                    <input className="form-input" placeholder="Industrial Area, Adampur"
                      value={newFacility.address} onChange={e => setNewFacility(f => ({ ...f, address: e.target.value }))} />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div className="form-group">
                      <label className="form-label">City *</label>
                      <input className="form-input" required placeholder="Bhagalpur"
                        value={newFacility.city} onChange={e => setNewFacility(f => ({ ...f, city: e.target.value }))} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">State</label>
                      <select className="form-input form-select"
                        value={newFacility.state} onChange={e => setNewFacility(f => ({ ...f, state: e.target.value }))}>
                        <option value="">Select state</option>
                        {INDIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div className="form-group">
                      <label className="form-label">Latitude</label>
                      <input className="form-input" type="number" step="0.0001" placeholder="25.2469"
                        value={newFacility.lat} onChange={e => setNewFacility(f => ({ ...f, lat: e.target.value }))} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Longitude</label>
                      <input className="form-input" type="number" step="0.0001" placeholder="86.9842"
                        value={newFacility.lng} onChange={e => setNewFacility(f => ({ ...f, lng: e.target.value }))} />
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                    <button type="button" className="btn btn-secondary" onClick={() => setShowAddFacility(false)}>Cancel</button>
                    <button type="submit" className="btn btn-primary" disabled={saving}>
                      {saving ? <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> : <Plus size={14} />}
                      Register Facility
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          <div className="card">
            <div className="card-title" style={{ marginBottom: 14 }}><Building2 size={14} /> Facility Registry</div>
            <table className="data-table">
              <thead>
                <tr><th>Facility</th><th>Location</th><th>API Key</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {facilities.map(fac => (
                  <tr key={fac.id}>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.875rem' }}>{fac.name}</div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                        {fac.lat ? `${fac.lat.toFixed(4)}, ${fac.lng?.toFixed(4)}` : 'No GPS'}
                      </div>
                    </td>
                    <td>{fac.city}, {fac.state || '—'}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Key size={12} color="var(--text-muted)" />
                        <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                          {fac.api_key?.slice(0, 8)}...
                        </span>
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${fac.is_active ? 'badge-online' : 'badge-offline'}`}>
                        {fac.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          className={`btn btn-sm ${fac.is_active ? 'btn-danger' : 'btn-secondary'}`}
                          onClick={() => toggleFacilityActive(fac.id, fac.is_active)}
                        >
                          <Trash2 size={12} /> {fac.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}
