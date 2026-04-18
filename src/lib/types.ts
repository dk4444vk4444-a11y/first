// ============================================================
// TYPE DEFINITIONS — SmartSeg
// ============================================================

export type UserRole = 'admin' | 'operator' | 'analyst' | 'viewer'
export type WasteCategory = 'plastic' | 'metal' | 'paper' | 'glass' | 'organic' | 'unknown'
export type AlertSeverity = 'warning' | 'critical'
export type RobotStatus = 'online' | 'offline' | 'maintenance' | 'error'
export type OperationalMode = 'running' | 'idle' | 'maintenance' | 'error'
export type SizeClass = 'small' | 'medium' | 'large'
export type ReportType = 'daily' | 'weekly' | 'monthly' | 'custom'
export type ReportStatus = 'generating' | 'ready' | 'failed'

export interface Profile {
  id: string
  email: string
  name: string
  role: UserRole
  facility_ids: string[]
  phone?: string
  is_active: boolean
  notification_email: boolean
  notification_sms: boolean
  timezone: string
  created_at: string
  last_login?: string
}

export interface Facility {
  id: string
  name: string
  address?: string
  city: string
  state?: string
  lat?: number
  lng?: number
  api_key: string
  is_active: boolean
  timezone: string
  created_at: string
}

export interface RobotUnit {
  id: string
  serial_number: string
  facility_id: string
  firmware_version: string
  ml_model_version: string
  commissioned_date?: string
  last_seen_at?: string
  status: RobotStatus
  operational_mode: OperationalMode
  conveyor_speed_rpm: number
  created_at: string
}

export interface WasteEvent {
  id: string
  robot_id: string
  facility_id: string
  timestamp: string
  item_id: string
  category: WasteCategory
  confidence_pct: number
  weight_g: number
  bin_assigned: string
  size_class: SizeClass
  sensor_snapshot?: Record<string, unknown>
  is_misclassified?: boolean
  corrected_category?: WasteCategory
}

export interface Alert {
  id: string
  facility_id: string
  robot_id?: string
  type: string
  severity: AlertSeverity
  message?: string
  triggered_at: string
  acknowledged_at?: string
  acknowledged_by?: string
  resolved_at?: string
  resolution_notes?: string
  auto_resolved: boolean
  is_active: boolean
}

export interface Report {
  id: string
  facility_id: string
  report_type: ReportType
  period_start: string
  period_end: string
  generated_at: string
  generated_by?: string
  file_url?: string
  status: ReportStatus
  metadata?: Record<string, unknown>
}

export interface BinStatus {
  id: string
  robot_id: string
  facility_id: string
  category: WasteCategory
  fill_pct: number
  last_emptied_at?: string
  emptied_by?: string
  updated_at: string
}

export interface AlertConfig {
  id: string
  facility_id: string
  confidence_min_pct: number
  bin_warning_pct: number
  bin_critical_pct: number
  throughput_drop_pct: number
  throughput_drop_minutes: number
  consecutive_low_confidence: number
}

export interface PurityCheck {
  id: string
  facility_id: string
  operator_id: string
  checked_at: string
  category: WasteCategory
  sample_size: number
  correct_count: number
  purity_pct: number
  notes?: string
}

// ============================================================
// ANALYTICS TYPES
// ============================================================
export interface CategoryBreakdown {
  plastic: CategoryStat
  metal: CategoryStat
  paper: CategoryStat
  glass: CategoryStat
  organic: CategoryStat
}

export interface CategoryStat {
  count: number
  weight_kg: number
  pct: number
  color: string
}

export interface EnvironmentalImpact {
  co2_offset_kg: number
  trees_saved: number
  landfill_m3_saved: number
  revenue_estimate_inr: number
}

export interface AnalyticsSummary {
  total_items: number
  total_weight_kg: number
  avg_confidence_pct: number
  category_breakdown: CategoryBreakdown
  environmental_impact: EnvironmentalImpact
  period: { from: string; to: string }
}

// ============================================================
// LIVE DASHBOARD TYPES
// ============================================================
export interface LiveDashboardData {
  robot: RobotUnit
  facility: Facility
  items_today: number
  throughput_per_min: number
  throughput_per_hour: number
  avg_confidence: number
  categories_today: Record<WasteCategory, number>
  bins: BinStatus[]
  active_alerts: number
  session_start?: string
}

export interface ThroughputDataPoint {
  time: string
  value: number
  timestamp: number
}

// ============================================================
// CONSTANTS
// ============================================================
export const CATEGORY_CONFIG: Record<WasteCategory, { label: string; color: string; icon: string }> = {
  plastic: { label: 'Plastic', color: '#60a5fa', icon: '🔵' },
  metal: { label: 'Metal', color: '#f59e0b', icon: '🟡' },
  paper: { label: 'Paper', color: '#34d399', icon: '🟢' },
  glass: { label: 'Glass', color: '#818cf8', icon: '🟣' },
  organic: { label: 'Organic', color: '#a78bfa', icon: '🔮' },
  unknown: { label: 'Unknown', color: '#94a3b8', icon: '⚪' },
}

export const ROLE_CONFIG: Record<UserRole, { label: string; color: string }> = {
  admin: { label: 'Admin', color: '#e879f9' },
  operator: { label: 'Operator', color: '#38bdf8' },
  analyst: { label: 'Analyst', color: '#34d399' },
  viewer: { label: 'Viewer', color: '#94a3b8' },
}

export const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
  'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram',
  'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Delhi', 'Jammu & Kashmir', 'Ladakh', 'Puducherry'
]
