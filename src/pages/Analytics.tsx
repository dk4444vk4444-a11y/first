import { useEffect, useState } from 'react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, BarChart, Bar
} from 'recharts'
import { BarChart3, Download, Leaf, Recycle, TreePine, TrendingDown, TrendingUp, Calendar } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useFacility } from '../contexts/FacilityContext'
import type { WasteEvent } from '../lib/types'
import { CATEGORY_CONFIG } from '../lib/types'
import { calculateEnvironmentalImpact, computeCategoryBreakdown, formatWeight } from '../lib/calculations'

type DateRange = 'today' | '7d' | '30d' | 'custom'

function getDateRange(range: DateRange): { from: Date; to: Date } {
  const to = new Date()
  const from = new Date()
  if (range === 'today') { from.setHours(0, 0, 0, 0) }
  else if (range === '7d') { from.setDate(from.getDate() - 7) }
  else if (range === '30d') { from.setDate(from.getDate() - 30) }
  return { from, to }
}

const RADIAN = Math.PI / 180
const renderCustomLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, pct }: {
  cx: number, cy: number, midAngle: number, innerRadius: number, outerRadius: number, pct: number
}) => {
  if (pct < 5) return null
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5
  const x = cx + radius * Math.cos(-midAngle * RADIAN)
  const y = cy + radius * Math.sin(-midAngle * RADIAN)
  return <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" fontSize={11} fontWeight={600}>{pct.toFixed(0)}%</text>
}

export default function Analytics() {
  const { activeFacility } = useFacility()
  const [dateRange, setDateRange] = useState<DateRange>('7d')
  const [events, setEvents] = useState<WasteEvent[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (activeFacility) fetchEvents()
  }, [activeFacility, dateRange])

  async function fetchEvents() {
    setLoading(true)
    const { from, to } = getDateRange(dateRange)
    const { data, error } = await supabase
      .from('waste_events')
      .select('*')
      .eq('facility_id', activeFacility!.id)
      .gte('timestamp', from.toISOString())
      .lte('timestamp', to.toISOString())
      .order('timestamp')
    if (!error && data) setEvents(data as WasteEvent[])
    setLoading(false)
  }

  const breakdown = computeCategoryBreakdown(events)
  const totalItems = events.length
  const avgConfidence = totalItems > 0
    ? events.reduce((s, e) => s + (e.confidence_pct || 0), 0) / totalItems
    : 0
  const totalWeightKg = events.reduce((s, e) => s + (e.weight_g || 0), 0) / 1000
  const impact = calculateEnvironmentalImpact(
    breakdown.plastic.weight_kg,
    breakdown.metal.weight_kg,
    breakdown.paper.weight_kg,
    breakdown.glass.weight_kg,
    breakdown.organic.weight_kg
  )

  // Donut chart data
  const pieData = Object.entries(breakdown)
    .filter(([, v]) => v.count > 0)
    .map(([cat, v]) => ({
      name: CATEGORY_CONFIG[cat as keyof typeof CATEGORY_CONFIG]?.label || cat,
      value: v.count,
      weight: v.weight_kg,
      pct: v.pct,
      color: v.color,
    }))

  // Confidence over time (daily)
  const dailyMap = new Map<string, { count: number; confSum: number; weight: number }>()
  events.forEach(e => {
    const day = e.timestamp.slice(0, 10)
    const existing = dailyMap.get(day) || { count: 0, confSum: 0, weight: 0 }
    existing.count++
    existing.confSum += e.confidence_pct || 0
    existing.weight += (e.weight_g || 0) / 1000
    dailyMap.set(day, existing)
  })
  const dailyData = Array.from(dailyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, d]) => ({
      date: new Date(date).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }),
      items: d.count,
      confidence: Math.round((d.confSum / d.count) * 10) / 10,
      weight: Math.round(d.weight * 10) / 10,
    }))

  // Category bars
  const catBarData = Object.entries(breakdown).map(([cat, v]) => ({
    name: CATEGORY_CONFIG[cat as keyof typeof CATEGORY_CONFIG]?.label || cat,
    items: v.count,
    weight: v.weight_kg,
    color: v.color,
  }))

  const RANGES: { value: DateRange; label: string }[] = [
    { value: 'today', label: 'Today' },
    { value: '7d', label: '7 Days' },
    { value: '30d', label: '30 Days' },
  ]

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="page-title"><BarChart3 size={22} color="var(--accent-primary)" /> Waste Analytics</h1>
          <p className="page-subtitle">{activeFacility?.name} — Comprehensive waste composition analysis</p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <div className="tabs">
            {RANGES.map(r => (
              <button key={r.value} className={`tab ${dateRange === r.value ? 'active' : ''}`}
                onClick={() => setDateRange(r.value)}>{r.label}
              </button>
            ))}
          </div>
          <button className="btn btn-sm btn-secondary"><Calendar size={14} /> Custom</button>
          <button className="btn btn-sm btn-secondary"><Download size={14} /> Export CSV</button>
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'grid', grid: 'auto / 1fr 1fr', gap: 16 }}>
          {[1,2,3,4].map(i => <div key={i} className="skeleton" style={{ height: 200 }} />)}
        </div>
      ) : (
        <>
          {/* Summary KPIs */}
          <div className="stats-grid" style={{ marginBottom: 20 }}>
            {[
              { icon: BarChart3, label: 'Total Items', value: totalItems.toLocaleString('en-IN'), color: '#e879f9' },
              { icon: TrendingUp, label: 'Total Weight', value: formatWeight(totalWeightKg), color: '#38bdf8' },
              { icon: TrendingDown, label: 'Avg AI Confidence', value: `${avgConfidence.toFixed(1)}%`, color: avgConfidence >= 80 ? '#34d399' : '#fbbf24' },
              { icon: Recycle, label: 'Revenue Est.', value: `₹${impact.revenue_estimate_inr.toLocaleString('en-IN')}`, color: '#34d399' },
            ].map(item => (
              <div key={item.label} className="card" style={{ position: 'relative', overflow: 'hidden' }}>
                <div style={{ position: 'absolute', top: -16, right: -16, opacity: 0.06 }}><item.icon size={70} /></div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                  <div style={{ width: 32, height: 32, borderRadius: 8, background: `${item.color}20`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <item.icon size={16} color={item.color} />
                  </div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 500 }}>{item.label}</span>
                </div>
                <div style={{ fontSize: '1.5rem', fontWeight: 800 }}>{item.value}</div>
              </div>
            ))}
          </div>

          {/* Charts Row 1: Donut + Category Bars */}
          <div className="dashboard-grid" style={{ marginBottom: 16 }}>
            <div className="card col-6">
              <div className="card-title" style={{ marginBottom: 12 }}>🥧 Category Composition</div>
              {totalItems > 0 ? (
                <>
                  <div style={{ height: 240 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={pieData} cx="50%" cy="50%" innerRadius="40%" outerRadius="70%"
                          dataKey="value" labelLine={false} label={renderCustomLabel as () => React.ReactElement}>
                          {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                        </Pie>
                        <Tooltip
                          contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8 }}
                          // eslint-disable-next-line @typescript-eslint/no-explicit-any
                          formatter={(value: any, name: any, props: any) => [`${value} items • ${props.payload.weight} kg`, name]}
                        />
                        <Legend iconSize={10} wrapperStyle={{ fontSize: '0.8rem' }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </>
              ) : (
                <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
                  No data for this period
                </div>
              )}
            </div>

            <div className="card col-6">
              <div className="card-title" style={{ marginBottom: 12 }}>📊 Category Weight (kg)</div>
              <div style={{ height: 260 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={catBarData} margin={{ left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8 }}
                      // eslint-disable-next-line @typescript-eslint/no-explicit-any
                      formatter={(v: any) => [`${v} kg`, 'Weight']} />
                    <Bar dataKey="weight" radius={[4, 4, 0, 0]}>
                      {catBarData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Charts Row 2: Throughput + Confidence trend */}
          <div className="dashboard-grid" style={{ marginBottom: 16 }}>
            <div className="card col-6">
              <div className="card-title" style={{ marginBottom: 12 }}>📈 Daily Throughput Trend</div>
              <div style={{ height: 220 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={dailyData} margin={{ left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8 }} />
                    <Line type="monotone" dataKey="items" stroke="#38bdf8" strokeWidth={2} dot={{ r: 3, fill: '#38bdf8' }} name="Items" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card col-6">
              <div className="card-title" style={{ marginBottom: 12 }}>🎯 AI Confidence Trend (%)</div>
              <div style={{ height: 220 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={dailyData} margin={{ left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                    <YAxis domain={[60, 100]} tick={{ fontSize: 10 }} />
                    <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8 }}
                      // eslint-disable-next-line @typescript-eslint/no-explicit-any
                      formatter={(v: any) => [`${v}%`, 'Avg Confidence']} />
                    {/* 80% threshold line */}
                    <Line type="monotone" dataKey="confidence" stroke="#e879f9" strokeWidth={2} dot={{ r: 3, fill: '#e879f9' }} name="Confidence %" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4, fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                <div style={{ width: 20, height: 2, background: '#fbbf24', borderStyle: 'dashed' }} />
                80% threshold (warning trigger)
              </div>
            </div>
          </div>

          {/* Environmental Impact */}
          <div className="card">
            <div className="card-title" style={{ marginBottom: 16 }}>
              <Leaf size={14} color="#34d399" /> Environmental Impact
              <span style={{ fontSize: '0.7rem', fontWeight: 400, color: 'var(--text-muted)', marginLeft: 8 }}>
                Based on CPCB/EPA recycling offset coefficients
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
              {[
                { icon: '🌀', label: 'CO₂ Offset', value: `${impact.co2_offset_kg.toLocaleString('en-IN')} kg`, sub: `${(impact.co2_offset_kg / 1000).toFixed(3)} tonnes`, color: '#34d399' },
                { icon: '🌳', label: 'Trees Saved', value: impact.trees_saved.toFixed(1), sub: 'equivalent mature trees/year', color: '#22c55e' },
                { icon: '🗑️', label: 'Landfill Saved', value: `${impact.landfill_m3_saved.toFixed(2)} m³`, sub: 'diverted from landfill', color: '#38bdf8' },
                { icon: '💰', label: 'Revenue Estimate', value: `₹${impact.revenue_estimate_inr.toLocaleString('en-IN')}`, sub: 'recyclable market value', color: '#fbbf24' },
              ].map(item => (
                <div key={item.label} style={{
                  padding: '20px', borderRadius: 10,
                  background: `linear-gradient(135deg, ${item.color}10, ${item.color}05)`,
                  border: `1px solid ${item.color}30`,
                  textAlign: 'center'
                }}>
                  <div style={{ fontSize: '2rem', marginBottom: 8 }}>{item.icon}</div>
                  <div style={{ fontSize: '1.3rem', fontWeight: 800, color: item.color }}>{item.value}</div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-primary)', marginTop: 4 }}>{item.label}</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 2 }}>{item.sub}</div>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 16, fontSize: '0.7rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
              <TreePine size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
              Coefficients: Plastic 1.5 kg CO₂/kg • Metal 4.0 • Paper 0.9 • Glass 0.3 • Organic 0.5
              (Source: CPCB/EPA). Trees saved = CO₂ offset / 21.77 kg (mature tree/year).
            </div>
          </div>
        </>
      )}
    </div>
  )
}
