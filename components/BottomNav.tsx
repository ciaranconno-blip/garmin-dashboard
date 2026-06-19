'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Activity, MessageCircle, BarChart2, UserCircle } from 'lucide-react'

const tabs = [
  { href: '/', icon: Activity, label: 'Dashboard' },
  { href: '/metrics', icon: BarChart2, label: 'Metrics' },
  { href: '/chat', icon: MessageCircle, label: 'AI Coach' },
  { href: '/profile', icon: UserCircle, label: 'Profile' },
]

export default function BottomNav() {
  const path = usePathname()
  return (
    <nav style={{
      position: 'fixed', bottom: 0, left: 0, right: 0,
      background: 'rgba(20,20,20,0.95)', backdropFilter: 'blur(12px)',
      borderTop: '1px solid #2a2a2a', display: 'flex',
      paddingBottom: 'env(safe-area-inset-bottom)',
      zIndex: 50,
    }}>
      {tabs.map(({ href, icon: Icon, label }) => {
        const active = path === href
        return (
          <Link key={href} href={href} style={{
            flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center',
            padding: '10px 0 6px', gap: 4, textDecoration: 'none',
            color: active ? '#00afb9' : '#666',
            transition: 'color 0.15s',
            fontSize: 10, fontWeight: active ? 600 : 400,
          }}>
            <Icon size={21} />
            {label}
          </Link>
        )
      })}
    </nav>
  )
}
