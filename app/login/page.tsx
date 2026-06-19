'use client'
import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Activity, Mail, Lock, AlertCircle } from 'lucide-react'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    const res = await signIn('credentials', { email, password, redirect: false })
    setLoading(false)
    if (res?.error) {
      setError('Invalid email or password')
    } else {
      router.push('/')
      router.refresh()
    }
  }

  return (
    <div style={{ minHeight: '100dvh', background: '#0a0a0a', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px 16px' }}>
      <div style={{ width: '100%', maxWidth: 360 }}>
        {/* Logo */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: 32 }}>
          <div style={{ width: 56, height: 56, borderRadius: 18, background: 'rgba(0,175,185,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
            <Activity size={28} color="#00afb9" />
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: '#f0f0f0', margin: 0 }}>Garmin AI Coach</h1>
          <p style={{ fontSize: 13, color: '#555', margin: '4px 0 0' }}>Sign in to your dashboard</p>
        </div>

        {/* Form */}
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Field icon={Mail} type="email" placeholder="Email" value={email} onChange={setEmail} />
          <Field icon={Lock} type="password" placeholder="Password" value={password} onChange={setPassword} />

          {error && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 10 }}>
              <AlertCircle size={14} color="#ef4444" />
              <span style={{ fontSize: 13, color: '#ef4444' }}>{error}</span>
            </div>
          )}

          <button type="submit" disabled={loading || !email || !password} style={{
            marginTop: 4, padding: '13px', borderRadius: 12, border: 'none',
            background: email && password && !loading ? '#00afb9' : '#1e1e1e',
            color: email && password && !loading ? '#fff' : '#555',
            fontSize: 15, fontWeight: 600, cursor: email && password && !loading ? 'pointer' : 'default',
            transition: 'background 0.15s, color 0.15s',
          }}>
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: 20, fontSize: 13, color: '#555' }}>
          Don&apos;t have an account?{' '}
          <Link href="/register" style={{ color: '#00afb9', textDecoration: 'none' }}>Create one</Link>
        </p>
      </div>
    </div>
  )
}

function Field({ icon: Icon, type, placeholder, value, onChange }: {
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
