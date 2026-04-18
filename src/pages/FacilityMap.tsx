import { useEffect, useState } from 'react'
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Map, Building2, Zap, Activity } from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { Facility } from '../lib/types'
import { useFacility } from '../contexts/FacilityContext'

// Fix Leaflet default icon issue in Vite
delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
})

function createCustomIcon(active: boolean) {
  return L.divIcon({
    html: `<div style="
      width: 32px; height: 32px; border-radius: 50%;
      background: ${active ? '#34d399' : '#f87171'};
      border: 3px solid white;
      box-shadow: 0 2px 8px rgba(0,0,0,0.4), 0 0 12px ${active ? 'rgba(52,211,153,0.5)' : 'rgba(248,113,113,0.5)'};
      display: flex; align-items: center; justify-content: center;
      font-size: 14px;
    ">⚡</div>`,
    className: '',
    iconSize: [32, 32],
    iconAnchor: [16, 32],
  })
}

export default function FacilityMap() {
  const [allFacilities, setAllFacilities] = useState<Facility[]>([])
  const [facilityStats, setFacilityStats] = useState<Record<string, number>>({})
  const { setActiveFacility } = useFacility()
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchAllFacilities() {
      setLoading(true)
      const { data } = await supabase.from('facilities').select('*').order('name')
      if (data) {
        setAllFacilities(data as Facility[])
        // Fetch today's item counts per facility
        const today = new Date(); today.setHours(0, 0, 0, 0)
        const stats: Record<string, number> = {}
        for (const fac of data as Facility[]) {
          const { count } = await supabase
            .from('waste_events')
            .select('*', { count: 'exact', head: true })
            .eq('facility_id', fac.id)
            .gte('timestamp', today.toISOString())
          stats[fac.id] = count || 0
        }
        setFacilityStats(stats)
      }
      setLoading(false)
    }

    fetchAllFacilities()
  }, [])

  const center: [number, number] = [24.5, 86.0] // Bihar/Jharkhand region center
  const facilitiesWithGPS = allFacilities.filter(f => f.lat && f.lng)

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title"><Map size={22} color="var(--accent-primary)" /> Facility Map</h1>
        <p className="page-subtitle">Geospatial view of all registered SmartSeg robot deployment sites</p>
      </div>

      {/* Summary cards */}
      <div className="stats-grid" style={{ marginBottom: 20 }}>
        <div className="card">
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: 6 }}>Total Facilities</div>
          <div style={{ fontSize: '2rem', fontWeight: 800 }}>{allFacilities.length}</div>
        </div>
        <div className="card">
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: 6 }}>Active Sites</div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: '#34d399' }}>
            {allFacilities.filter(f => f.is_active).length}
          </div>
        </div>
        <div className="card">
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: 6 }}>Total Items Today</div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: '#e879f9' }}>
            {Object.values(facilityStats).reduce((a, b) => a + b, 0).toLocaleString('en-IN')}
          </div>
        </div>
        <div className="card">
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: 6 }}>States Covered</div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: '#38bdf8' }}>
            {new Set(allFacilities.map(f => f.state).filter(Boolean)).size}
          </div>
        </div>
      </div>

      {/* Map */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div className="skeleton" style={{ height: 500 }} />
        ) : (
          <MapContainer center={center} zoom={7} style={{ height: 500, width: '100%' }}>
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {facilitiesWithGPS.map(fac => (
              <Marker key={fac.id} position={[fac.lat!, fac.lng!]} icon={createCustomIcon(fac.is_active)}>
                <Popup>
                  <div style={{ minWidth: 200, fontFamily: 'Inter, sans-serif' }}>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: 6 }}>{fac.name}</div>
                    <div style={{ fontSize: '0.75rem', color: '#666', marginBottom: 4 }}>{fac.city}, {fac.state}</div>
                    <div style={{ fontSize: '0.75rem', marginBottom: 8 }}>
                      <span style={{
                        display: 'inline-block', padding: '2px 8px', borderRadius: 10, fontSize: '0.7rem',
                        background: fac.is_active ? '#dcfce7' : '#fee2e2',
                        color: fac.is_active ? '#16a34a' : '#dc2626', fontWeight: 600
                      }}>{fac.is_active ? '● Active' : '● Inactive'}</span>
                    </div>
                    <div style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                      Items today: {(facilityStats[fac.id] || 0).toLocaleString('en-IN')}
                    </div>
                    <button
                      onClick={() => setActiveFacility(fac)}
                      style={{
                        marginTop: 8, padding: '6px 12px', borderRadius: 6,
                        background: 'linear-gradient(135deg, #e879f9, #38bdf8)',
                        color: 'white', border: 'none', cursor: 'pointer',
                        fontSize: '0.75rem', fontWeight: 600, width: '100%'
                      }}
                    >
                      View Dashboard →
                    </button>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        )}
      </div>

      {/* Facility list */}
      <div className="card" style={{ marginTop: 16 }}>
        <div className="card-title" style={{ marginBottom: 14 }}><Building2 size={14} /> All Facilities</div>
        <table className="data-table">
          <thead>
            <tr>
              <th>Facility Name</th><th>City</th><th>State</th><th>Status</th><th>Items Today</th><th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {allFacilities.map(fac => (
              <tr key={fac.id}>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Zap size={14} color="#e879f9" />
                    <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{fac.name}</span>
                  </div>
                </td>
                <td>{fac.city}</td>
                <td>{fac.state || '—'}</td>
                <td>
                  <span className={`badge badge-${fac.is_active ? 'online' : 'offline'}`}>
                    {fac.is_active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                  {(facilityStats[fac.id] || 0).toLocaleString('en-IN')}
                </td>
                <td>
                  <button className="btn btn-sm btn-secondary" onClick={() => setActiveFacility(fac)}>
                    <Activity size={12} /> Dashboard
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
