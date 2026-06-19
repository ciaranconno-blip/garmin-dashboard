import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import { auth } from '@/lib/auth'
import { neon } from '@neondatabase/serverless'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

async function getHealthContext(userId: string) {
  try {
    const sql = neon(process.env.DATABASE_URL!)
    const [today] = await sql`SELECT * FROM daily_stats WHERE user_id = ${userId} ORDER BY date DESC LIMIT 1`
    const [sleep] = await sql`SELECT * FROM sleep_summary WHERE user_id = ${userId} ORDER BY date DESC LIMIT 1`
    const weekly = await sql`SELECT date, total_steps, resting_heart_rate, sleep_score, avg_stress_level, body_battery_high FROM daily_stats WHERE user_id = ${userId} ORDER BY date DESC LIMIT 7`
    const activities = await sql`SELECT activity_type, name, duration_seconds, distance_meters, calories, avg_heart_rate, start_time FROM activities WHERE user_id = ${userId} ORDER BY start_time DESC LIMIT 5`
    const [hrv] = await sql`SELECT ROUND(AVG(hrv_value)::numeric, 1) as avg_hrv FROM hrv_intraday WHERE user_id = ${userId} AND ts > NOW() - INTERVAL '24 hours'`
    return { today, sleep, weekly, activities, hrv }
  } catch {
    return null
  }
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { messages } = await req.json()
  const healthData = await getHealthContext(session.user.id)

  const systemPrompt = `You are an expert AI fitness coach with access to the user's real Garmin health data.
Be conversational, encouraging, and specific — always reference their actual numbers.
Keep responses concise (2-4 paragraphs max). Use emojis sparingly.

${healthData ? `## Today's Health Data
- Steps: ${healthData.today?.total_steps?.toLocaleString() ?? 'N/A'}
- Resting HR: ${healthData.today?.resting_heart_rate ?? 'N/A'} bpm
- Calories: ${healthData.today?.total_calories ?? 'N/A'} kcal
- Stress: ${healthData.today?.avg_stress_level ?? 'N/A'}/100
- Body Battery: ${healthData.today?.body_battery_high ?? 'N/A'}%

## Last Night's Sleep
- Duration: ${healthData.sleep?.total_sleep_minutes ? Math.round(healthData.sleep.total_sleep_minutes / 60 * 10) / 10 + 'h' : 'N/A'}
- Deep sleep: ${healthData.sleep?.deep_sleep_minutes ?? 'N/A'} min
- REM: ${healthData.sleep?.rem_sleep_minutes ?? 'N/A'} min
- Sleep score: ${healthData.sleep?.sleep_score ?? 'N/A'}
- SpO2: ${healthData.sleep?.avg_spo2 ?? 'N/A'}%

## HRV (last 24h avg): ${healthData.hrv?.avg_hrv ?? 'N/A'} ms

## 7-Day Trend
${healthData.weekly?.map((d: any) => `${d.date}: ${d.total_steps} steps, HR ${d.resting_heart_rate} bpm, sleep score ${d.sleep_score}`).join('\n')}

## Recent Activities
${healthData.activities?.map((a: any) => `${a.activity_type} - ${Math.round(a.duration_seconds / 60)} min, ${a.calories} cal, avg HR ${a.avg_heart_rate}`).join('\n')}`
  : 'No health data available yet — encourage the user to complete the Garmin sync setup.'}

Provide personalised coaching based on this data.`

  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    async start(controller) {
      const response = await client.messages.stream({
        model: 'claude-sonnet-4-6',
        max_tokens: 1024,
        system: systemPrompt,
        messages,
      })
      for await (const chunk of response) {
        if (chunk.type === 'content_block_delta' && chunk.delta.type === 'text_delta') {
          controller.enqueue(encoder.encode(chunk.delta.text))
        }
      }
      controller.close()
    },
  })

  return new NextResponse(stream, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'X-Content-Type-Options': 'nosniff' },
  })
}
