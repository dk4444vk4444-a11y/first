import { useEffect, useState, useRef, useCallback } from 'react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell, RadialBarChart, RadialBar
} from 'recharts'
import {
  Activity, AlertTriangle, Clock, Cpu, Gauge, Package,
  Play, Square, TrendingUp, Wifi, WifiOff, Zap, RefreshCw
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useFacility } from '../contexts/FacilityContext'
import { useAuth } from '../contexts/AuthContext'
import type { BinStatus, RobotUnit, WasteEvent, ThroughputDataPoint } from '../lib/types'
import { CATEGORY_CONFIG } from '../lib/types'
import { formatDuration, generateDemoEvent, getRelativeTime } from '../lib/calculations'

const DEMO_ROBOT_ID = 'b1b2c3d4-0001-0001-0001-000000000001'

function BinCard({ bin }: { bin: BinStatus }) {
  const cfg = CATEGORY_CONFIG[bin.category]
  const level = bin.fill_pct
  const status = level >= 90 ? 'critical' : level >= 75 ? 'warning' : 'normal'

  return (
    <div className={`bin-card ${status !== 'normal' ? status : ''}`}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div className="bin-icon" style={{ background: `${cfg.color}20` }}>
            <span style={{ fontSize: '1rem' }}>{cfg.icon}</span>
          </div>
          <div>
            <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)' }}>{cfg.label}</div>
            {bin.last_emptied_at && (
              <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
                Emptied {getRelativeTime(bin.last_emptied_at)}
              </div>
            )}
          </div>
        </div>
        <div style={{ fontSize: '1.1rem', fontWeight: 800, color: status === 'critical' ? '#f87171' : status === 'warning' ? '#fbbf24' : cfg.color }}>
          {level.toFixed(0)}%
        </div>
      </div>
      <div className="progress-bar">
        <div className="progress-fill" style={{
          width: `${level}%`,
          background: status === 'critical' ? 'var(--accent-red)' : status === 'warning' ? 'var(--accent-amber)' : cfg.color
        }} />
      </div>
    </div>
  )
}

function StatCard({ icon: Icon, label, value, unit, color, trend }: {
  icon: React.ElementType, label: string, value: string | number, unit?: string,
  color?: string, trend?: string
}) {
  return (
    <div className="card" style={{ position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', top: -20, right: -20, opacity: 0.06 }}>
        <Icon size={80} />
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
        <div style={{
          width: 36, height: 36, borderRadius: 8,
          background: `${color || '#e879f9'}20`,
          display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}>
          <Icon size={18} color={color || 'var(--accent-primary)'} />
        </div>
        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 500, alignSelf: 'center' }}>{label}</div>
      </div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
        <div className="card-value">{value}</div>
        {unit && <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{unit}</div>}
      </div>
      {trend && <div style={{ fontSize: '0.75rem', color: '#34d399', marginTop: 4 }}>{trend}</div>}
    </div>
  )
}


export default function Dashboard() {
  const { activeFacility } = useFacility()
  const { user } = useAuth()
  const [robot, setRobot] = useState<RobotUnit | null>(null)
  const [bins, setBins] = useState<BinStatus[]>([])
  const [categoryCounts, setCategoryCounts] = useState({ plastic: 0, metal: 0, paper: 0, glass: 0, organic: 0 })
  const [throughputData, setThroughputData] = useState<ThroughputDataPoint[]>([])
  const [totalToday, setTotalToday] = useState(0)
  const [avgConfidence, setAvgConfidence] = useState(0)
  const [recentEvents, setRecentEvents] = useState<WasteEvent[]>([])
  const [sessionStart] = useState(new Date().toISOString())
  const [isSimulating, setIsSimulating] = useState(true)
  const [loading, setLoading] = useState(true)
  const simRef = useRef<number | null>(null)
  const throughputRef = useRef<number[]>([])

  const loadData = useCallback(async () => {
    setLoading(true)
    if (!activeFacility) return

    // Load robot
    const { data: robots } = await supabase
      .from('robot_units')
      .select('*')
      .eq('facility_id', activeFacility.id)
      .limit(1)

    if (robots && robots.length > 0) setRobot(robots[0] as RobotUnit)

    // Load bins
    const { data: binsData } = await supabase
      .from('bin_status')
      .select('*')
      .eq('facility_id', activeFacility.id)

    if (binsData) setBins(binsData as BinStatus[])

    // Load today's events
    const today = new Date(); today.setHours(0, 0, 0, 0)
    const { data: events } = await supabase
      .from('waste_events')
      .select('*')
      .eq('facility_id', activeFacility.id)
      .gte('timestamp', today.toISOString())
      .order('timestamp', { ascending: false })

    if (events) {
      setTotalToday(events.length)
      setRecentEvents((events as WasteEvent[]).slice(0, 10))
      const avg = events.reduce((sum, e) => sum + (e.confidence_pct || 0), 0) / (events.length || 1)
      setAvgConfidence(Math.round(avg * 10) / 10)

      const counts = { plastic: 0, metal: 0, paper: 0, glass: 0, organic: 0 }
      events.forEach((e: WasteEvent) => {
        if (e.category in counts) counts[e.category as keyof typeof counts]++
      })
      setCategoryCounts(counts)
    }

    setLoading(false)
  }, [activeFacility])

  // Load initial data
  useEffect(() => {
    if (!activeFacility) return
    loadData()
  }, [activeFacility, loadData])

  // Simulation loop — every 3 seconds generate a demo event
  useEffect(() => {
    if (!activeFacility || !isSimulating) {
      if (simRef.current) clearInterval(simRef.current)
      return
    }

    simRef.current = setInterval(async () => {
      const event = generateDemoEvent(activeFacility.id, DEMO_ROBOT_ID)
      // Insert into Supabase
      await supabase.from('waste_events').insert(event)

      // Update local counts
      setCategoryCounts(prev => ({
        ...prev,
        [event.category]: (prev[event.category as keyof typeof prev] || 0) + 1
      }))
      setTotalToday(t => t + 1)
      setAvgConfidence(prev => Math.round((prev * 0.9 + event.confidence_pct * 0.1) * 10) / 10)

      // Update throughput chart
      const now = Date.now()
      throughputRef.current.push(now)
      // Keep only last 60 minutes
      throughputRef.current = throughputRef.current.filter(t => now - t < 60 * 60 * 1000)

      // Build throughput per minute data
      const tpData: ThroughputDataPoint[] = []
      for (let i = 59; i >= 0; i--) {
        const windowStart = now - (i + 1) * 60 * 1000
        const windowEnd = now - i * 60 * 1000
        const count = throughputRef.current.filter(t => t >= windowStart && t < windowEnd).length
        const dt = new Date(windowEnd)
        tpData.push({
          time: `${dt.getHours().toString().padStart(2,'0')}:${dt.getMinutes().toString().padStart(2,'0')}`,
          value: count,
          timestamp: windowEnd
        })
      }
      setThroughputData(tpData)
    }, 3000) as unknown as number

    return () => { if (simRef.current) clearInterval(simRef.current) }
  }, [activeFacility, isSimulating])


  const totalCategories = Object.values(categoryCounts).reduce((a, b) => a + b, 0)
  const categoryChartData = Object.entries(categoryCounts).map(([cat, count]) => ({
    name: CATEGORY_CONFIG[cat as keyof typeof CATEGORY_CONFIG]?.label || cat,
    value: count,
    pct: totalCategories > 0 ? Math.round((count / totalCategories) * 100) : 0,
    color: CATEGORY_CONFIG[cat as keyof typeof CATEGORY_CONFIG]?.color || '#94a3b8'
  }))

  // eslint-disable-next-line react-hooks/purity
  const throughputPerMin = throughputRef.current.filter(t => Date.now() - t < 60000).length
  const robotOnline = robot?.status === 'online'

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="page-header">
          <div className="skeleton" style={{ height: 28, width: 200, marginBottom: 8 }} />
          <div className="skeleton" style={{ height: 16, width: 300 }} />
        </div>
        <div className="stats-grid">
          {[1,2,3,4].map(i => <div key={i} className="skeleton" style={{ height: 110 }} />)}
        </div>
        <div className="skeleton" style={{ height: 300 }} />
      </div>
    )
  }

  return (
    <div>
      {/* Header */}
      <div className="page-header" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="page-title">
            <Activity size={22} color="var(--accent-primary)" />
            Live Dashboard
          </h1>
          <p className="page-subtitle">
            {activeFacility?.name} — Real-time waste segregation monitoring
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div className={`pulse-dot ${robotOnline ? 'pulse-online' : 'pulse-offline'}`} style={{ width: 8, height: 8 }} />
            <span style={{ fontSize: '0.8rem', color: robotOnline ? '#34d399' : '#f87171', fontWeight: 600 }}>
              {robotOnline ? 'LIVE' : 'OFFLINE'}
            </span>
          </div>
          <button
            className={`btn btn-sm ${isSimulating ? 'btn-danger' : 'btn-secondary'}`}
            onClick={() => setIsSimulating(s => !s)}
          >
            {isSimulating ? <><Square size={12} /> Stop Demo</> : <><Play size={12} /> Start Demo</>}
          </button>
          <button className="btn btn-sm btn-secondary" onClick={loadData}>
            <RefreshCw size={12} /> Refresh
          </button>
        </div>
      </div>

      {/* Row 1: Robot Status Cards */}
      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
        <div className="card" style={{ borderColor: robotOnline ? 'rgba(52,211,153,0.2)' : 'rgba(248,113,113,0.2)' }}>
          <div className="card-title">
            {robotOnline ? <Wifi size={14} color="#34d399" /> : <WifiOff size={14} color="#f87171" />}
            Robot Status
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
            <div className={`pulse-dot ${robotOnline ? 'pulse-online' : 'pulse-offline'}`} />
            <span style={{ fontSize: '1.1rem', fontWeight: 800, color: robotOnline ? '#34d399' : '#f87171' }}>
              {robot?.status?.toUpperCase() || 'OFFLINE'}
            </span>
          </div>
          <div className="card-meta">{robot?.serial_number || 'No robot connected'}</div>
        </div>

        <StatCard icon={Cpu} label="Operational Mode" value={robot?.operational_mode?.toUpperCase() || 'IDLE'}
          color="#38bdf8" trend={`Conveyor: ${robot?.conveyor_speed_rpm || 0} RPM`} />

        <StatCard icon={Clock} label="Session Duration" value={formatDuration(sessionStart)}
          color="#a78bfa" trend={`Started ${new Date(sessionStart).toLocaleTimeString('en-IN')}`} />

        <StatCard icon={Package} label="Items Today" value={totalToday.toLocaleString('en-IN')}
          color="#34d399" trend={`+${throughputPerMin}/min live`} />
      </div>

      {/* Row 2: Performance Gauges */}
      <div className="dashboard-grid" style={{ marginBottom: 16 }}>
        {/* Throughput Gauge */}
        <div className="card col-4">
          <div className="card-title"><TrendingUp size={14} /> Throughput</div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 12 }}>
            <div className="card-value">{throughputPerMin}</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>items/min</div>
          </div>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: 4 }}>
            ≈ {(throughputPerMin * 60).toLocaleString('en-IN')} items/hr
          </div>
          <div className="progress-bar" style={{ marginTop: 12, height: 6 }}>
            <div className="progress-fill" style={{ width: `${Math.min((throughputPerMin / 20) * 100, 100)}%`, background: 'var(--accent-secondary)' }} />
          </div>
        </div>

        {/* AI Confidence Gauge */}
        <div className="card col-4">
          <div className="card-title"><Zap size={14} color="var(--accent-primary)" /> AI Confidence</div>
          <div style={{ position: 'relative', height: 100, marginTop: 8 }}>
            <ResponsiveContainer width="100%" height="100%">
              <RadialBarChart cx="50%" cy="90%" innerRadius="60%" outerRadius="90%"
                startAngle={180} endAngle={0} data={[{ value: avgConfidence, fill: avgConfidence >= 90 ? '#34d399' : avgConfidence >= 80 ? '#fbbf24' : '#f87171' }]}>
                <RadialBar dataKey="value" cornerRadius={4} />
              </RadialBarChart>
            </ResponsiveContainer>
            <div style={{ position: 'absolute', bottom: 0, left: '50%', transform: 'translateX(-50%)', textAlign: 'center' }}>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, color: avgConfidence >= 90 ? '#34d399' : avgConfidence >= 80 ? '#fbbf24' : '#f87171' }}>
                {avgConfidence.toFixed(1)}%
              </div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Average</div>
            </div>
          </div>
        </div>

        {/* Overall Efficiency */}
        <div className="card col-4">
          <div className="card-title"><Gauge size={14} /> Overall Efficiency</div>
          <div className="card-value" style={{ marginTop: 12, color: '#34d399' }}>
            {avgConfidence >= 80 ? '★ Excellent' : avgConfidence >= 70 ? '✓ Good' : '⚠ Low'}
          </div>
          <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
            {[
              { label: 'Vision System', val: robotOnline ? 98.2 : 0 },
              { label: 'Spectral Sensor', val: robotOnline ? 96.8 : 0 },
              { label: 'Laser Sensor', val: robotOnline ? 97.5 : 0 },
            ].map(s => (
              <div key={s.label}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: 2 }}>
                  <span>{s.label}</span><span style={{ color: s.val > 95 ? '#34d399' : '#fbbf24' }}>{s.val}%</span>
                </div>
                <div className="progress-bar" style={{ height: 4 }}>
                  <div className="progress-fill" style={{ width: `${s.val}%`, background: s.val > 95 ? '#34d399' : '#fbbf24' }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 3: Category Breakdown + Bin Levels */}
      <div className="dashboard-grid" style={{ marginBottom: 16 }}>
        {/* Category Breakdown Bar */}
        <div className="card col-8">
          <div className="card-title"><Package size={14} /> Live Category Breakdown</div>
          <div style={{ height: 200, marginTop: 16 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryChartData} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)' }}
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  formatter={(value: any, _name: any, props: any) => [`${value} items (${props.payload.pct}%)`, 'Count']}
                />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {categoryChartData.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          {/* Legend */}
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 8 }}>
            {categoryChartData.map(cat => (
              <div key={cat.name} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <div style={{ width: 8, height: 8, borderRadius: 2, background: cat.color }} />
                <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>{cat.name}: {cat.pct}%</span>
              </div>
            ))}
          </div>
        </div>

        {/* Bin Levels */}
        <div className="card col-4">
          <div className="card-title"><AlertTriangle size={14} color="#fbbf24" /> Bin Fill Levels</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
            {bins.length > 0 ? bins.map(bin => <BinCard key={bin.id} bin={bin} />) : (
              <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem', textAlign: 'center', padding: 20 }}>
                No bin data available
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Row 4: 60-minute throughput chart */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-header">
          <div className="card-title"><Activity size={14} /> 60-Minute Throughput (items/min)</div>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Auto-scrolling live feed</span>
        </div>
        <div style={{ height: 200 }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={throughputData} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="time" tick={{ fontSize: 10 }} interval={9} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip
                contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)' }}
              />
              <Line type="monotone" dataKey="value" stroke="#e879f9" strokeWidth={2}
                dot={false} activeDot={{ r: 4, fill: '#e879f9' }} name="Items/min" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Row 5: Recent Events + Quick Actions */}
      <div className="dashboard-grid">
        <div className="card col-8">
          <div className="card-title" style={{ marginBottom: 12 }}>⚡ Recent Events (Live)</div>
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Category</th><th>Confidence</th><th>Weight</th><th>Size</th><th>Time</th>
                </tr>
              </thead>
              <tbody>
                {recentEvents.slice(0, 8).map(event => (
                  <tr key={event.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <div style={{ width: 8, height: 8, borderRadius: 2, background: CATEGORY_CONFIG[event.category]?.color }} />
                        {CATEGORY_CONFIG[event.category]?.label}
                      </div>
                    </td>
                    <td style={{ color: event.confidence_pct >= 80 ? '#34d399' : '#fbbf24' }}>
                      {event.confidence_pct?.toFixed(1)}%
                    </td>
                    <td>{event.weight_g}g</td>
                    <td style={{ textTransform: 'capitalize' }}>{event.size_class}</td>
                    <td>{getRelativeTime(event.timestamp)}</td>
                  </tr>
                ))}
                {recentEvents.length === 0 && (
                  <tr><td colSpan={5} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                    Waiting for events... {isSimulating ? '(Demo running)' : '(Demo paused)'}
                  </td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Quick Actions */}
        {(user?.role === 'admin' || user?.role === 'operator') && (
          <div className="card col-4">
            <div className="card-title" style={{ marginBottom: 12 }}>⚡ Quick Actions</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <button className="btn btn-secondary" style={{ justifyContent: 'flex-start', gap: 10 }}
                onClick={() => setIsSimulating(false)}>
                <Square size={16} color="#f87171" /> Pause Conveyor
              </button>
              <button className="btn btn-secondary" style={{ justifyContent: 'flex-start', gap: 10 }}
                onClick={() => setIsSimulating(true)}>
                <Play size={16} color="#34d399" /> Resume Conveyor
              </button>
              <button className="btn btn-secondary" style={{ justifyContent: 'flex-start' }}>
                <AlertTriangle size={16} color="#fbbf24" /> Acknowledge Alerts
              </button>
              <button className="btn btn-secondary" style={{ justifyContent: 'flex-start' }}>
                <RefreshCw size={16} color="#38bdf8" /> Trigger Report
              </button>
            </div>

            {/* Robot info */}
            <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
              <div style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>
                Robot Details
              </div>
              {robot ? [
                ['Serial', robot.serial_number],
                ['Firmware', robot.firmware_version],
                ['ML Model', robot.ml_model_version],
                ['Last Seen', robot.last_seen_at ? getRelativeTime(robot.last_seen_at) : 'Unknown'],
              ].map(([k, v]) => (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: 4 }}>
                  <span style={{ color: 'var(--text-muted)' }}>{k}</span>
                  <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{v}</span>
                </div>
              )) : <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>No robot data</div>}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
