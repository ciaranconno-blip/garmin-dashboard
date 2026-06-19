import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { neon } from '@neondatabase/serverless'

export async function POST(req: NextRequest) {
  const { email, password, name } = await req.json()

  if (!email || !password || password.length < 8) {
    return NextResponse.json({ error: 'Email and password (min 8 chars) required' }, { status: 400 })
  }

  const sql = neon(process.env.DATABASE_URL!)
  const existing = await sql`SELECT id FROM users WHERE email = ${email} LIMIT 1`
  if (existing.length) {
    return NextResponse.json({ error: 'Email already registered' }, { status: 409 })
  }

  const hash = await bcrypt.hash(password, 12)
  await sql`INSERT INTO users (email, password_hash, name) VALUES (${email}, ${hash}, ${name || null})`

  return NextResponse.json({ ok: true })
}
