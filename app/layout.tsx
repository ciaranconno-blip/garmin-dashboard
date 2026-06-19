import type { Metadata, Viewport } from 'next'
import './globals.css'
import SessionWrapper from '@/components/SessionWrapper'

export const metadata: Metadata = {
  title: 'Garmin AI Coach',
  description: 'Your personal Garmin health dashboard with AI fitness coach',
  manifest: '/manifest.json',
  appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: 'Garmin AI' },
}

export const viewport: Viewport = {
  themeColor: '#00afb9',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="apple-touch-icon" href="/icon-192.png" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
      </head>
      <body>
        <SessionWrapper>
          {children}
        </SessionWrapper>
        <script dangerouslySetInnerHTML={{
          __html: `if('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js')`
        }} />
      </body>
    </html>
  )
}
