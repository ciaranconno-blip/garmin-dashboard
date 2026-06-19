'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Watch, Mail, Lock, Shield, CheckCircle, AlertCircle, ChevronRight } from 'lucide-react'

export default function OnboardingPage() {
  const router = useRouter()
  const [garminEmail, setGarminEmail] = useState('')
  const [garminPassword, setGarminPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)

    const res = await fetch('/api/garmin-setup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ garminEmail, garminPassword }),
    })
    const data = await res.json()
    setLoading(false)

    if (!res.ok) { setError(data.error || 'Failed to save'); return }
    setDone(true)
  }

  if (done) {
    return (
      <div style={{ minHeight: '100dvh', background: '#0a0a0a', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px 16px' }}>
        <div style={{ maxWidth: 360, width: '100%', textAlign: 'center' }}>
          <div style={{ width: 64, height: 64, borderRadius: 20, background: 'rgba(34,197,94,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
            <CheckCircle size={32} color="#22c55e" />
          </div>
          <h2 style={{ fontSize: 22, fontWeight: 700, color: '#f0f0f0', margin: '0 0 10px' }}>You&apos;re all set!</h2>
          <p style={{ fontSize: 14, color: '#888', lineHeight: 1.6, margin: '0 0 8px' }}>
            Your Garmin credentials are saved securely. The first sync will happen within 30 minutes automatically.
          </p>
          <p style={{ fontSize: 12, color: '#555', lineHeight: 1.6, margin: '0 0 28px' }}>
            After that your dashboard will update every 30 minutes while new data is available from Garmin Connect.
          </p>
          <button onClick={() => router.push('/')} style={{
            width: '100%', padding: '13px', borderRadius: 12, border: 'none',
            background: '#00afb9', color: '#fff', fontSize: 15, fontWeight: 600, cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
          }}>
            Go to Dashboard <ChevronRight size={18} />
          </button>
        </div>
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100dvh', background: '#0a0a0a', padding: '48px 16px 24px' }}>
      <div style={{ maxWidth: 400, margin: '0 auto' }}>
        {/* Header */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: 32 }}>
          <div style={{ width: 56, height: 56, borderRadius: 18, background: 'rgba(0,175,185,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
            <Watch size={28} color="#00afb9" />
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: '#f0f0f0', margin: 0 }}>Connect Garmin</h1>
          <p style={{ fontSize: 13, color: '#555', margin: '4px 0 0', textAlign: 'center' }}>Enter your Garmin Connect login to start syncing health data</p>
        </div>

        {/* Security note */}
        <div style={{ display: 'flex', gap: 10, padding: '12px 14px', background: 'rgba(0,175,185,0.06)', border: '1px solid rgba(0,175,185,0.2)', borderRadius: 12, marginBottom: 20 }}>
          <Shield size={16} color="#00afb9" style={{ flexShrink: 0, marginTop: 1 }} />
          <p style={{ fontSize: 12, color: '#888', margin: 0, lineHeight: 1.6 }}>
            Your password is encrypted with AES-256 and stored securely. It is only used to sync your health data — never shared.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <label style={{ fontSize: 12, color: '#666', fontWeight: 500 }}>Garmin Connect Email</label>
          <FieldRow icon={Mail} type="email" placeholder="you@email.com" value={garminEmail} onChange={setGarminEmail} />

          <label style={{ fontSize: 12, color: '#666', fontWeight: 500, marginTop: 4 }}>Garmin Connect Password</label>
          <FieldRow icon={Lock} type="password" placeholder="Your Garmin password" value={garminPassword} onChange={setGarminPassword} />

          {error && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 10 }}>
              <AlertCircle size={14} color="#ef4444" />
              <span style={{ fontSize: 13, color: '#ef4444' }}>{error}</span>
            </div>
          )}

          <button type="submit" disabled={loading || !garminEmail || !garminPassword} style={{
            marginTop: 8, padding: '13px', borderRadius: 12, border: 'none',
            background: garminEmail && garminPassword && !loading ? '#00afb9' : '#1e1e1e',
            color: garminEmail && garminPassword && !loading ? '#fff' : '#555',
            fontSize: 15, fontWeight: 600, cursor: garminEmail && garminPassword && !loading ? 'pointer' : 'default',
            transition: 'background 0.15s, color 0.15s',
          }}>
            {loading ? 'Saving…' : 'Save & Start Syncing'}
          </button>
        </form>

        <button onClick={() => router.push('/')} style={{
          marginTop: 14, width: '100%', padding: '12px', borderRadius: 12, border: '1px solid #2a2a2a',
          background: 'transparent', color: '#555', fontSize: 14, cursor: 'pointer',
        }}>
          Skip for now
        </button>
      </div>
    </div>
  )
}

function FieldRow({ icon: Icon, type, placeholder, value, onChange }: {
  icon: any; type: string; placeholder: string; value: string; onChange: (v: string) => void
}) {
  return (
    <div style={{ position: 'relative' }}>
      <div style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}>
        <Icon size={16} color="#555" />
      </div>
      <input
        type={type} placeholder={placeholder} value={value}
        onChange={e => onChange(e.target.value)} required
        style={{
          width: '100%', padding: '13px 14px 13px 42px', boxSizing: 'border-box',
          background: '#141414', border: '1px solid #2a2a2a', borderRadius: 12,
          color: '#f0f0f0', fontSize: 14, outline: 'none', fontFamily: 'inherit',
        }}
      />
    </div>
  )
}
