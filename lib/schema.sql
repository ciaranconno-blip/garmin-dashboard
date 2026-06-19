CREATE EXTENSION IF NOT EXISTS "pgcrypto";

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
);

CREATE TABLE IF NOT EXISTS daily_stats (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  total_steps INTEGER,
  total_distance_meters FLOAT,
  total_calories INTEGER,
  active_calories INTEGER,
  resting_heart_rate INTEGER,
  max_heart_rate INTEGER,
  avg_stress_level INTEGER,
  body_battery_high INTEGER,
  body_battery_low INTEGER,
  sleep_score INTEGER,
  vo2_max FLOAT,
  fitness_age INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, date)
);

CREATE TABLE IF NOT EXISTS heart_rate_intraday (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  ts TIMESTAMPTZ NOT NULL,
  heart_rate INTEGER NOT NULL,
  UNIQUE(user_id, ts)
);

CREATE TABLE IF NOT EXISTS steps_intraday (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  ts TIMESTAMPTZ NOT NULL,
  steps INTEGER NOT NULL,
  UNIQUE(user_id, ts)
);

CREATE TABLE IF NOT EXISTS sleep_summary (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  sleep_start TIMESTAMPTZ,
  sleep_end TIMESTAMPTZ,
  total_sleep_minutes INTEGER,
  deep_sleep_minutes INTEGER,
  light_sleep_minutes INTEGER,
  rem_sleep_minutes INTEGER,
  awake_minutes INTEGER,
  sleep_score INTEGER,
  avg_spo2 FLOAT,
  avg_breathing_rate FLOAT,
  avg_hrv FLOAT,
  UNIQUE(user_id, date)
);

CREATE TABLE IF NOT EXISTS stress_intraday (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  ts TIMESTAMPTZ NOT NULL,
  stress_level INTEGER,
  body_battery FLOAT,
  UNIQUE(user_id, ts)
);

CREATE TABLE IF NOT EXISTS hrv_intraday (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  ts TIMESTAMPTZ NOT NULL,
  hrv_value FLOAT,
  UNIQUE(user_id, ts)
);

CREATE TABLE IF NOT EXISTS activities (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  activity_id BIGINT,
  start_time TIMESTAMPTZ,
  activity_type VARCHAR(100),
  name VARCHAR(255),
  duration_seconds INTEGER,
  distance_meters FLOAT,
  calories INTEGER,
  avg_heart_rate INTEGER,
  max_heart_rate INTEGER,
  avg_speed FLOAT,
  training_effect FLOAT,
  UNIQUE(user_id, activity_id)
);

CREATE TABLE IF NOT EXISTS breathing_rate (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  ts TIMESTAMPTZ NOT NULL,
  breaths_per_minute FLOAT,
  UNIQUE(user_id, ts)
);

CREATE INDEX IF NOT EXISTS idx_hr_uid_ts ON heart_rate_intraday(user_id, ts DESC);
CREATE INDEX IF NOT EXISTS idx_steps_uid_ts ON steps_intraday(user_id, ts DESC);
CREATE INDEX IF NOT EXISTS idx_stress_uid_ts ON stress_intraday(user_id, ts DESC);
CREATE INDEX IF NOT EXISTS idx_hrv_uid_ts ON hrv_intraday(user_id, ts DESC);
CREATE INDEX IF NOT EXISTS idx_daily_uid_date ON daily_stats(user_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_activities_uid ON activities(user_id, start_time DESC);
CREATE INDEX IF NOT EXISTS idx_sleep_uid_date ON sleep_summary(user_id, date DESC);
