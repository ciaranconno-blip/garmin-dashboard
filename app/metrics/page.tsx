'use client'
import { useEffect, useState } from 'react'
import { Moon, Heart, Flame, Activity } from 'lucide-react'
import MiniChart from '@/components/MiniChart'
import BottomNav from '@/components/BottomNav'

export default function MetricsPage() {
  const [weekly, setWeekly] = useState<any[]>([])
  const [sleep, setSleep] = useState<any[]>([])
  const [activities, setActivities] = useState<any[]>([])
  const [hrIntra, setHrIntra] = useState<any[]>([])

  useEffect(() => {
    Promise.all([
      fetch('/api/metrics?type=daily&days=14').then(r => r.json()),
      fetch('/api/metrics?type=sleep&days=14').then(r => r.json()),
      fetch('/api/metrics?type=activities').then(r => r.json()),
      fetch('/api/metrics?type=heartrate').then(r => r.json()),
    ]).then(([w, s, a, hr]) => {
      setWeekly([...w].reverse())
      setSleep([...s].reverse())
      setActivities(a)
      setHrIntra(hr.map((d: any) => ({ t: new Date(d.ts).getHours(), v: d.heart_rate })))
    })
  }, [])

  const Section = ({ title, icon: Icon, color, children }: any) => (
    <div style={{ background: '#141414', border: '1px solid #2a2a2a', borderRadius: 16, padding: '14px 16px', marginBottom: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
        <Icon size={16} color={color} />
        <span style={{ fontSize: 14, fontWeight: 600, color: '#f0f0f0' }}>{title}</span>
      </div>
      {children}
    </div>
  )

  const fmtDate = (d: string) => new Date(d).toLocaleDateString('en', { weekday: 'short', month: 'short', day: 'numeric' })
  const fmtDur = (s: number) => `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`

  return (
    <div style={{ minHeight: '100dvh', background: '#0a0a0a', paddingBottom: 90 }}>
      <div style={{
        padding: '56px 16px 14px',
        paddingTop: 'calc(env(safe-area-inset-top, 0px) + 16px)',
        background: '#141414', borderBottom: '1px solid #2a2a2a', marginBottom: 16,
      }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, margin: 0, color: '#f0f0f0' }}>Metrics</h1>
        <p style={{ fontSize: 12, color: '#555', margin: '2px 0 0' }}>14-day overview</p>
      </div>

      <div style={{ padding: '0 16px' }}>
        <Section title="Heart Rate Trend — 14 Days" icon={Heart} color="#ef4444">
          <MiniChart
            data={weekly.map(d => ({ date: new Date(d.date).toLocaleDateString('en', { weekday: 'short' }), rhr: d.resting_heart_rate }))}
            dataKey="rhr" type="line" color="#ef4444" height={90}
          />
        </Section>

        <Section title="Steps Trend — 14 Days" icon={Activity} color="#00afb9">
          <MiniChart
            data={weekly.map(d => ({ date: new Date(d.date).toLocaleDateString('en', { weekday: 'short' }), steps: d.total_steps }))}
            dataKey="steps" type="bar" color="#00afb9" height={90}
          />
        </Section>

        <Section title="Sleep Duration — 14 Days" icon={Moon} color="#8b5cf6">
          <MiniChart
            data={sleep.map(d => ({ date: new Date(d.date).toLocaleDateString('en', { weekday: 'short' }), hrs: d.total_sleep_minutes ? +(d.total_sleep_minutes / 60).toFixed(1) : 0 }))}
            dataKey="hrs" type="bar" color="#8b5cf6" height={90}
          />
        </Section>

        <Section title="Calories — 14 Days" icon={Flame} color="#22c55e">
          <MiniChart
            data={weekly.map(d => ({ date: new Date(d.date).toLocaleDateString('en', { weekday: 'short' }), cal: d.total_calories }))}
            dataKey="cal" type="bar" color="#22c55e" height={90}
          />
        </Section>

        {/* Recent Activities */}
        <div style={{ background: '#141414', border: '1px solid #2a2a2a', borderRadius: 16, padding: '14px 16px' }}>
          <div style={{ fontSize: 14, fontWeight: 600, color: '#f0f0f0', marginBottom: 12 }}>Recent Activities</div>
          {activities.length === 0 && <p style={{ color: '#555', fontSize: 13 }}>No activities yet</p>}
          {activities.map((a: any, i: number) => (
            <div key={i} style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '10px 0', borderBottom: i < activities.length - 1 ? '1px solid #1e1e1e' : 'none',
            }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#f0f0f0' }}>{a.name || a.activity_type}</div>
                <div style={{ fontSize: 11, color: '#555', marginTop: 2 }}>{fmtDate(a.start_time)}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 13, color: '#00afb9' }}>{fmtDur(a.duration_seconds)}</div>
                <div style={{ fontSize: 11, color: '#888' }}>{a.calories} kcal · {a.avg_heart_rate} bpm</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <BottomNav />
    </div>
  )
}
