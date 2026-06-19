import { LucideIcon } from 'lucide-react'

interface Props {
  icon: LucideIcon
  label: string
  value: string | number
  unit?: string
  sub?: string
  color?: string
  trend?: 'up' | 'down' | 'neutral'
}

export default function MetricCard({ icon: Icon, label, value, unit, sub, color = '#00afb9', trend }: Props) {
  return (
    <div style={{
      background: '#141414', border: '1px solid #2a2a2a', borderRadius: 16,
      padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 8,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{
          width: 36, height: 36, borderRadius: 10,
          background: `${color}20`, display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Icon size={18} color={color} />
        </div>
        {trend && (
          <span style={{ fontSize: 11, color: trend === 'up' ? '#22c55e' : trend === 'down' ? '#ef4444' : '#888' }}>
            {trend === 'up' ? '▲' : trend === 'down' ? '▼' : '—'}
          </span>
        )}
      </div>
      <div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 3 }}>
          <span style={{ fontSize: 26, fontWeight: 700, color: '#f0f0f0', lineHeight: 1 }}>
            {value ?? '—'}
          </span>
          {unit && <span style={{ fontSize: 13, color: '#888' }}>{unit}</span>}
        </div>
        <div style={{ fontSize: 12, color: '#888', marginTop: 2 }}>{label}</div>
        {sub && <div style={{ fontSize: 11, color: '#555', marginTop: 1 }}>{sub}</div>}
      </div>
    </div>
  )
}
