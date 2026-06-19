import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { neon } from '@neondatabase/serverless'

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const sql = neon(process.env.DATABASE_URL!)
  const [user] = await sql`SELECT garmin_email, last_sync_at FROM users WHERE id = ${session.user.id}`
  return NextResponse.json({
    garminEmail: user?.garmin_email ?? null,
    lastSyncAt: user?.last_sync_at ?? null,
  })
}
