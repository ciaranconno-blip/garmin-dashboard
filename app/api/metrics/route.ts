import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { neon } from '@neondatabase/serverless'

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const uid = session.user.id
  const { searchParams } = new URL(req.url)
  const type = searchParams.get('type') || 'daily'
  const days = parseInt(searchParams.get('days') || '7')
  const sql = neon(process.env.DATABASE_URL!)

  try {
    if (type === 'daily') {
      return NextResponse.json(await sql`SELECT * FROM daily_stats WHERE user_id = ${uid} ORDER BY date DESC LIMIT ${days}`)
    }
    if (type === 'heartrate') {
      return NextResponse.json(await sql`SELECT ts, heart_rate FROM heart_rate_intraday WHERE user_id = ${uid} AND ts > NOW() - INTERVAL '1 day' ORDER BY ts ASC`)
    }
    if (type === 'steps') {
      return NextResponse.json(await sql`SELECT ts, steps FROM steps_intraday WHERE user_id = ${uid} AND ts > NOW() - INTERVAL '1 day' ORDER BY ts ASC`)
    }
    if (type === 'stress') {
      return NextResponse.json(await sql`SELECT ts, stress_level, body_battery FROM stress_intraday WHERE user_id = ${uid} AND ts > NOW() - INTERVAL '1 day' ORDER BY ts ASC`)
    }
    if (type === 'sleep') {
      return NextResponse.json(await sql`SELECT * FROM sleep_summary WHERE user_id = ${uid} ORDER BY date DESC LIMIT ${days}`)
    }
    if (type === 'activities') {
      return NextResponse.json(await sql`SELECT * FROM activities WHERE user_id = ${uid} ORDER BY start_time DESC LIMIT 10`)
    }
    if (type === 'summary') {
      const [today] = await sql`SELECT * FROM daily_stats WHERE user_id = ${uid} ORDER BY date DESC LIMIT 1`
      const [sleep] = await sql`SELECT * FROM sleep_summary WHERE user_id = ${uid} ORDER BY date DESC LIMIT 1`
      const [hrv] = await sql`SELECT AVG(hrv_value) as avg_hrv FROM hrv_intraday WHERE user_id = ${uid} AND ts > NOW() - INTERVAL '1 day'`
      const weekly = await sql`SELECT * FROM daily_stats WHERE user_id = ${uid} ORDER BY date DESC LIMIT 7`
      return NextResponse.json({ today, sleep, hrv, weekly })
    }
    return NextResponse.json({ error: 'Unknown type' }, { status: 400 })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
