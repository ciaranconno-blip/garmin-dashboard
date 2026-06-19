import { NextResponse } from 'next/server'
import { neon } from '@neondatabase/serverless'
import fs from 'fs'
import path from 'path'

export async function POST() {
  try {
    const sql = neon(process.env.DATABASE_URL!)

    // Step 1: ensure pgcrypto and users table exist first (FK target for migrations)
    await sql.query(`CREATE EXTENSION IF NOT EXISTS "pgcrypto"`)
    await sql.query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        email VARCHAR(255) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        name VARCHAR(255),
        garmin_email VARCHAR(255),
        garmin_password_encrypted TEXT,
        garmin_tokens TEXT,
        last_sync_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ DEFAULT NOW()
      )
    `)

    // Step 2: add user_id to any pre-existing tables (idempotent)
    const tables = ['daily_stats', 'heart_rate_intraday', 'steps_intraday', 'sleep_summary',
                    'stress_intraday', 'hrv_intraday', 'activities', 'breathing_rate']
    for (const t of tables) {
      await sql.query(`ALTER TABLE IF EXISTS ${t} ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES users(id) ON DELETE CASCADE`)
    }

    // Step 3: drop old single-column unique constraints (replaced by per-user ones)
    const oldConstraints: [string, string][] = [
      ['daily_stats', 'daily_stats_date_key'],
      ['heart_rate_intraday', 'heart_rate_intraday_ts_key'],
      ['steps_intraday', 'steps_intraday_ts_key'],
      ['sleep_summary', 'sleep_summary_date_key'],
      ['stress_intraday', 'stress_intraday_ts_key'],
      ['hrv_intraday', 'hrv_intraday_ts_key'],
      ['activities', 'activities_activity_id_key'],
      ['breathing_rate', 'breathing_rate_ts_key'],
    ]
    for (const [table, constraint] of oldConstraints) {
      await sql.query(`ALTER TABLE IF EXISTS ${table} DROP CONSTRAINT IF EXISTS ${constraint}`)
    }

    // Step 4: run full schema.sql — creates remaining tables (skips existing), creates indexes
    const schema = fs.readFileSync(path.join(process.cwd(), 'lib/schema.sql'), 'utf-8')
    const statements = schema.split(';').map(s => s.trim()).filter(Boolean)
    for (const stmt of statements) {
      await sql.query(stmt)
    }

    return NextResponse.json({ ok: true, message: 'Schema created and migrated' })
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 })
  }
}
