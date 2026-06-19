'use client'
import { useEffect, useState } from 'react'
import { useSession, signOut } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { User, Watch, LogOut, RefreshCw, CheckCircle, AlertCircle, ChevronRight, Shield } from 'lucide-react'
import BottomNav from '@/components/BottomNav'

export default function ProfilePage() {
  const { data: session, update } = useSession()
  const router = useRouter()
  const [syncStatus, setSyncStatus] = useState<{ lastSyncAt: string | null; garminEmail: string | null } | null>(null)
  const [loadingStatus, setLoadingStatus] = useState(true)
  const [disconnecting, setDisconnecting] = useState(false)

  useEffect(() => {
    fetch('/api/profile').then(r => r.json()).then(d => {
      setSyncStatus(d)
      setLoadingStatus(false)
    }).catch(() => setLoadingStatus(false))
  }, [])

  async function disconnect() {
    if (!confirm('Disconnect your Garmin account? Your health data will remain.')) return
    setDisconnecting(true)
    await fetch('/api/garmin-setup', { method: 'DELETE' })
    await update()
    setSyncStatus(s => s ? { ...s, garminEmail: null } : null)
    setDisconnecting(false)
  }

  const garminConnected = !!syncStatus?.garminEmail
  const lastSync = syncStatus?.lastSyncAt ? new Date(syncStatus.lastSyncAt).toLocaleString() : null

  return (
    <div style={{ minHeight: '100dvh', background: '#0a0a0a', paddingBottom: 90 }}>
      {/* Header */}
      <div style={{
        padding: '56px 16px 16px',
        paddingTop: 'calc(env(safe-area-inset-top, 0px) + 16px)',
        background: '#141414', borderBottom: '1px solid #2a2a2a', marginBottom: 16,
      }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, margin: 0, color: '#f0f0f0' }}>Profile</h1>
      </div>

      <div style={{ padding: '0 16px' }}>
        {/* Account card */}
        <Card>
          <Row icon={User} color="#00afb9" label="Account" value={session?.user?.email ?? '—'} />
          {session?.user?.name && <Row icon={User} color="#8b5cf6" label="Name" value={session.user.name} />}
        </Card>

        {/* Garmin connection */}
        <Card>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <Watch size={18} color="#00afb9" />
            <span style={{ fontSize: 14, fontWeight: 600, color: '#f0f0f0' }}>Garmin Connect</span>
          </div>

          {loadingStatus ? (
            <p style={{ fontSize: 13, color: '#555', margin: 0 }}>Loading…</p>
          ) : garminConnected ? (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                <CheckCircle size={14} color="#22c55e" />
                <span style={{ fontSize: 13, color: '#22c55e', fontWeight: 500 }}>Connected</span>
                <span style={{ fontSize: 12, color: '#555', marginLeft: 4 }}>{syncStatus?.garminEmail}</span>
              </div>
              {lastSync && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                  <RefreshCw size={12} color="#555" />
                  <span style={{ fontSize: 12, color: '#555' }}>Last sync: {lastSync}</span>
                </div>
              )}
              <button onClick={disconnect} disabled={disconnecting} style={{
                padding: '9px 14px', borderRadius: 10, border: '1px solid rgba(239,68,68,0.3)',
                background: 'rgba(239,68,68,0.08)', color: '#ef4444', fontSize: 13,
                cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6,
              }}>
                <AlertCircle size={14} />
                {disconnecting ? 'Disconnecting…' : 'Disconnect Garmin'}
              </button>
            </>
          ) : (
            <>
              <p style={{ fontSize: 13, color: '#666', margin: '0 0 14px', lineHeight: 1.6 }}>
                Connect your Garmin account to start syncing health data automatically.
              </p>
              <button onClick={() => router.push('/onboarding')} style={{
                padding: '10px 16px', borderRadius: 10, border: 'none',
                background: '#00afb9', color: '#fff', fontSize: 13, fontWeight: 600,
                cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6,
              }}>
                Connect Garmin <ChevronRight size={14} />
              </button>
            </>
          )}
        </Card>

        {/* Privacy note */}
        <div style={{ display: 'flex', gap: 10, padding: '12px 14px', background: 'rgba(0,175,185,0.04)', border: '1px solid #1e1e1e', borderRadius: 12, marginBottom: 16 }}>
          <Shield size={14} color="#555" style={{ flexShrink: 0, marginTop: 1 }} />
          <p style={{ fontSize: 12, color: '#555', margin: 0, lineHeight: 1.6 }}>
            Your data syncs every 30 min via an encrypted background job. Garmin credentials are AES-256 encrypted at rest.
          </p>
        </div>

        {/* Sign out */}
        <button onClick={() => signOut({ callbackUrl: '/login' })} style={{
          width: '100%', padding: '13px', borderRadius: 12, border: '1px solid #2a2a2a',
          background: 'transparent', color: '#888', fontSize: 14, fontWeight: 500,
          cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
        }}>
          <LogOut size={16} />
          Sign out
        </button>
      </div>

      <BottomNav />
    </div>
  )
}

function Card({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ background: '#141414', border: '1px solid #2a2a2a', borderRadius: 16, padding: '14px 16px', marginBottom: 12 }}>
      {children}
    </div>
  )
}

function Row({ icon: Icon, color, label, value }: { icon: any; color: string; label: string; value: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '6px 0' }}>
      <Icon size={16} color={color} />
      <div>
        <div style={{ fontSize: 11, color: '#555' }}>{label}</div>
        <div style={{ fontSize: 13, color: '#e0e0e0', marginTop: 1 }}>{value}</div>
      </div>
    </div>
  )
}
