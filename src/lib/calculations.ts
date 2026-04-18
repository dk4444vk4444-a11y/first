import type { CategoryBreakdown, EnvironmentalImpact, WasteEvent } from './types'

// ============================================================
// ENVIRONMENTAL IMPACT CALCULATIONS
// Per PRD Section 13
// ============================================================

export function calculateEnvironmentalImpact(
  plastic_kg: number,
  metal_kg: number,
  paper_kg: number,
  glass_kg: number,
  organic_kg: number
): EnvironmentalImpact {
  const co2_offset_kg =
    plastic_kg * 1.5 +
    metal_kg * 4.0 +
    paper_kg * 0.9 +
    glass_kg * 0.3 +
    organic_kg * 0.5

  const trees_saved = co2_offset_kg / 21.77

  const landfill_m3_saved =
    plastic_kg / 30 +
    metal_kg / 500 +
    paper_kg / 400 +
    glass_kg / 600

  const revenue_estimate_inr =
    plastic_kg * 15 +
    metal_kg * 40 +
    paper_kg * 8 +
    glass_kg * 5

  return {
    co2_offset_kg: Math.round(co2_offset_kg * 100) / 100,
    trees_saved: Math.round(trees_saved * 100) / 100,
    landfill_m3_saved: Math.round(landfill_m3_saved * 100) / 100,
    revenue_estimate_inr: Math.round(revenue_estimate_inr),
  }
}

// ============================================================
// CATEGORY BREAKDOWN FROM EVENTS
// ============================================================
export function computeCategoryBreakdown(events: WasteEvent[]): CategoryBreakdown {
  const counts = { plastic: 0, metal: 0, paper: 0, glass: 0, organic: 0 }
  const weights = { plastic: 0, metal: 0, paper: 0, glass: 0, organic: 0 }
  const total = events.filter(e => e.category !== 'unknown').length

  events.forEach(event => {
    const cat = event.category as keyof typeof counts
    if (cat in counts) {
      counts[cat]++
      weights[cat] += (event.weight_g || 0) / 1000
    }
  })

  return {
    plastic: { count: counts.plastic, weight_kg: Math.round(weights.plastic * 10) / 10, pct: total > 0 ? (counts.plastic / total) * 100 : 0, color: '#60a5fa' },
    metal: { count: counts.metal, weight_kg: Math.round(weights.metal * 10) / 10, pct: total > 0 ? (counts.metal / total) * 100 : 0, color: '#f59e0b' },
    paper: { count: counts.paper, weight_kg: Math.round(weights.paper * 10) / 10, pct: total > 0 ? (counts.paper / total) * 100 : 0, color: '#34d399' },
    glass: { count: counts.glass, weight_kg: Math.round(weights.glass * 10) / 10, pct: total > 0 ? (counts.glass / total) * 100 : 0, color: '#818cf8' },
    organic: { count: counts.organic, weight_kg: Math.round(weights.organic * 10) / 10, pct: total > 0 ? (counts.organic / total) * 100 : 0, color: '#a78bfa' },
  }
}

// ============================================================
// FORMAT HELPERS
// ============================================================
export function formatNumber(n: number): string {
  if (n >= 10000000) return `${(n / 10000000).toFixed(2)}Cr`
  if (n >= 100000) return `${(n / 100000).toFixed(2)}L`
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`
  return n.toFixed(0)
}

export function formatWeight(kg: number): string {
  if (kg >= 1000) return `${(kg / 1000).toFixed(2)} tonnes`
  return `${kg.toFixed(1)} kg`
}

export function formatDuration(startTime: string): string {
  const start = new Date(startTime)
  const now = new Date()
  const diffMs = now.getTime() - start.getTime()
  const hours = Math.floor(diffMs / (1000 * 60 * 60))
  const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60))
  if (hours > 0) return `${hours}h ${minutes}m`
  return `${minutes}m`
}

export function getRelativeTime(dateStr: string): string {
  const date = new Date(dateStr)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffSecs = Math.floor(diffMs / 1000)
  const diffMins = Math.floor(diffSecs / 60)
  const diffHours = Math.floor(diffMins / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffSecs < 60) return 'just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  return date.toLocaleDateString('en-IN')
}

// ============================================================
// RANDOM DEMO DATA GENERATOR
// ============================================================
export function generateDemoEvent(facilityId: string, robotId: string) {
  const categories = ['plastic', 'metal', 'paper', 'glass', 'organic'] as const
  const sizes = ['small', 'medium', 'large'] as const
  const cat = categories[Math.floor(Math.random() * categories.length)]
  return {
    robot_id: robotId,
    facility_id: facilityId,
    timestamp: new Date().toISOString(),
    category: cat,
    confidence_pct: 70 + Math.random() * 29,
    weight_g: Math.floor(50 + Math.random() * 950),
    bin_assigned: cat,
    size_class: sizes[Math.floor(Math.random() * sizes.length)],
  }
}
