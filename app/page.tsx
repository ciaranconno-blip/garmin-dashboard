'use client'
import { useEffect, useState } from 'react'
import { Heart, Footprints, Moon, Zap, Wind, Activity, TrendingUp, RefreshCw } from 'lucide-react'
import MetricCard from '@/components/MetricCard'
import MiniChart from '@/components/MiniChart'
import BottomNav from '@/components/BottomNav'

export default function Dashboard() {
  const [summary, setSummary] = useState<any>(null)
  const [hr, setHr] = useState<any[]>([])
  const [stress, setStress] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [lastSync, setLastSync] = useState<string>('')

  async function load() {
    setLoading(true)
    try {
      const [sum, hrData, stressData] = await Promise.all([
        fetch('/api/metrics?type=summary').then(r => r.json()),
        fetch('/api/metrics?type=heartrate').then(r => r.json()),
        fetch('/api/metrics?type=stress').then(r => r.json()),
      ])
      setSummary(sum)
      setHr(hrData.map((d: any) => ({ t: new Date(d.ts).getHours() + 'h', v: d.heart_rate })))
      setStress(stressData.map((d: any) => ({ t: new Date(d.ts).getHours() + 'h', bb: d.body_battery, s: d.stress_level })))
      setLastSync(new Date().toLocaleTimeString())
    } catch (e) {
      console.error(e)
    }
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const t = summary?.today
  const s = summary?.sleep
  const weekly = summary?.weekly ?? []

  const sleepHours = s?.total_sleep_minutes ? (s.total_sleep_minutes / 60).toFixed(1) : '—'
  const stepsGoalPct = t?.total_steps ? Math.min(100, Math.round((t.total_steps / 10000) * 100)) : 0

  return (
    <div style={{ minHeight: '100dvh', background: '#0a0a0a', paddingBottom: 80 }}>
      {/* Header */}
      <div style={{
        padding: '56px 16px 16px',
        paddingTop: 'calc(env(safe-area-inset-top, 0px) + 16px)',
        background: 'linear-gradient(180deg, #141414 0%, #0a0a0a 100%)',
        borderBottom: '1px solid #1e1e1e',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 700, margin: 0, color: '#f0f0f0' }}>Health Dashboard</h1>
            <p style={{ fontSize: 12, color: '#555', margin: '2px 0 0' }}>
              {lastSync ? `Updated ${lastSync}` : 'Loading…'}
            </p>
          </div>
          <button onClick={load} disabled={loading} style={{
            background: '#1e1e1e', border: '1px solid #2a2a2a', borderRadius: 10,
            padding: '8px 12px', color: '#00afb9', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6,
          }}>
            <RefreshCw size={14} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} />
            <span style={{ fontSize: 12 }}>Sync</span>
          </button>
        </div>

        {/* Steps progress bar */}
        {t && (
          <div style={{ marginTop: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span style={{ fontSize: 12, color: '#888' }}>Daily Steps</span>
              <span style={{ fontSize: 12, color: '#f0f0f0', fontWeight: 600 }}>
                {t.total_steps?.toLocaleString() ?? '—'} <span style={{ color: '#555' }}>/ 10,000</span>
              </span>
            </div>
            <div style={{ height: 6, background: '#2a2a2a', borderRadius: 3, overflow: 'hidden' }}>
              <div style={{
                height: '100%', width: `${stepsGoalPct}%`,
                background: 'linear-gradient(90deg, #00afb9, #0dd3db)',
                borderRadius: 3, transition: 'width 0.8s ease',
              }} />
            </div>
          </div>
        )}
      </div>

      <div style={{ padding: '16px 16px 0' }}>
        {/* Metric Cards Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12, marginBottom: 20 }}>
          <MetricCard icon={Heart} label="Resting HR" value={t?.resting_heart_rate ?? '—'} unit="bpm" color="#ef4444" />
          <MetricCard icon={Moon} label="Sleep" value={sleepHours} unit="hrs" sub={`Score: ${s?.sleep_score ?? '—'}`} color="#8b5cf6" />
          <MetricCard icon={Zap} label="Body Battery" value={t?.body_battery_high ?? '—'} unit="%" color="#f59e0b" />
          <MetricCard icon={Wind} label="Stress" value={t?.avg_stress_level ?? '—'} unit="/100" color="#f97316"
            trend={t?.avg_stress_level > 50 ? 'up' : t?.avg_stress_level < 30 ? 'down' : 'neutral'} />
          <MetricCard icon={TrendingUp} label="VO2 Max" value={t?.vo2_max ?? '—'} unit="mL/kg" color="#00afb9" />
          <MetricCard icon={Activity} label="Calories" value={t?.total_calories ?? '—'} unit="kcal" sub={`Active: ${t?.active_calories ?? '—'}`} color="#22c55e" />
        </div>

        {/* Heart Rate Chart */}
        <div style={{ background: '#141414', border: '1px solid #2a2a2a', borderRadius: 16, padding: '14px 16px', marginBottom: 12 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: '#f0f0f0', marginBottom: 10 }}>Heart Rate — Today</div>
          <MiniChart data={hr} dataKey="v" type="line" color="#ef4444" height={80} />
        </div>

        {/* Body Battery Chart */}
        <div style={{ background: '#141414', border: '1px solid #2a2a2a', borderRadius: 16, padding: '14px 16px', marginBottom: 12 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: '#f0f0f0', marginBottom: 10 }}>Body Battery — Today</div>
          <MiniChart data={stress} dataKey="bb" type="line" color="#f59e0b" height={80} />
        </div>

        {/* 7-Day Steps */}
        <div style={{ background: '#141414', border: '1px solid #2a2a2a', borderRadius: 16, padding: '14px 16px', marginBottom: 12 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: '#f0f0f0', marginBottom: 10 }}>Steps — 7 Days</div>
          <MiniChart
            data={[...weekly].reverse().map((d: any) => ({
              date: new Date(d.date).toLocaleDateString('en', { weekday: 'short' }),
              steps: d.total_steps,
            }))}
            dataKey="steps" type="bar" color="#00afb9" height={80}
          />
        </div>

        {/* Sleep Score Trend */}
        <div style={{ background: '#141414', border: '1px solid #2a2a2a', borderRadius: 16, padding: '14px 16px' }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: '#f0f0f0', marginBottom: 10 }}>Sleep Score — 7 Days</div>
          <MiniChart
            data={[...weekly].reverse().map((d: any) => ({
              date: new Date(d.date).toLocaleDateString('en', { weekday: 'short' }),
              score: d.sleep_score,
            }))}
            dataKey="score" type="bar" color="#8b5cf6" height={80}
          />
        </div>
      </div>

      <BottomNav />

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  )
}
