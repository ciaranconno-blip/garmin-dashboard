import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { encrypt } from '@/lib/crypto'
import { neon } from '@neondatabase/serverless'

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { garminEmail, garminPassword } = await req.json()
  if (!garminEmail || !garminPassword) {
    return NextResponse.json({ error: 'Garmin email and password required' }, { status: 400 })
  }

  const encrypted = encrypt(garminPassword)
  const sql = neon(process.env.DATABASE_URL!)
  await sql`
    UPDATE users
    SET garmin_email = ${garminEmail}, garmin_password_encrypted = ${encrypted}
    WHERE id = ${session.user.id}
  `

  return NextResponse.json({ ok: true })
}

export async function DELETE(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const sql = neon(process.env.DATABASE_URL!)
  await sql`
    UPDATE users
    SET garmin_email = NULL, garmin_password_encrypted = NULL, garmin_tokens = NULL
    WHERE id = ${session.user.id}
  `
  return NextResponse.json({ ok: true })
}
