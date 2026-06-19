#!/usr/bin/env python3
"""
Multi-user Garmin → Neon PostgreSQL sync.
Reads all users with Garmin credentials from the DB and syncs each one.
Designed to run as a GitHub Actions cron job.
"""
import os, sys, json, base64, datetime, tempfile, traceback
import psycopg2
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

try:
    from garminconnect import Garmin
except ImportError:
    os.system(f"{sys.executable} -m pip install garminconnect python-dotenv psycopg2-binary cryptography")
    from garminconnect import Garmin

DB_URL = os.getenv("DATABASE_URL_UNPOOLED") or os.getenv("DATABASE_URL")
ENCRYPTION_KEY = os.getenv("GARMIN_ENCRYPTION_KEY")

days_back = int(sys.argv[1]) if len(sys.argv) > 1 else 7


def decrypt_password(encrypted_b64: str) -> str:
    key = bytes.fromhex(ENCRYPTION_KEY)
    raw = base64.b64decode(encrypted_b64)
    iv, tag, ciphertext = raw[:12], raw[12:28], raw[28:]
    aesgcm = AESGCM(key)
    return aesgcm.decrypt(iv, ciphertext + tag, None).decode()


def get_db():
    return psycopg2.connect(DB_URL)


def upsert(cur, table, conflict_cols, row: dict):
    cols = list(row.keys())
    vals = list(row.values())
    phs = ["%s"] * len(vals)
    conflict = ", ".join(conflict_cols)
    updates = ", ".join(f"{c}=EXCLUDED.{c}" for c in cols if c not in conflict_cols)
    sql = f"""
        INSERT INTO {table} ({",".join(cols)})
        VALUES ({",".join(phs)})
        ON CONFLICT ({conflict}) DO UPDATE SET {updates}
    """
    cur.execute(sql, vals)


def login_garmin(user: dict, token_dir: str) -> Garmin:
    email = user["garmin_email"]
    password = decrypt_password(user["garmin_password_encrypted"])
    client = Garmin(email=email, password=password, is_cn=False)

    if user.get("garmin_tokens"):
        try:
            client.garth.loads(user["garmin_tokens"])
            client.display_name  # quick check that session is valid
            print(f"  Restored session from stored tokens")
            return client
        except Exception:
            print(f"  Stored tokens expired, re-authenticating…")

    client.login()
    return client


def save_tokens(cur, user_id: str, client: Garmin):
    tokens = client.garth.dumps()
    cur.execute(
        "UPDATE users SET garmin_tokens = %s, last_sync_at = NOW() WHERE id = %s",
        (tokens, user_id)
    )


def sync_daily(client, cur, user_id: str, date: datetime.date):
    d = date.isoformat()
    try:
        stats = client.get_stats(d)
        row = {
            "user_id": user_id, "date": d,
            "total_steps": stats.get("totalSteps"),
            "total_distance_meters": stats.get("totalDistanceMeters"),
            "total_calories": stats.get("totalKilocalories"),
            "active_calories": stats.get("activeKilocalories"),
            "resting_heart_rate": stats.get("restingHeartRate"),
            "max_heart_rate": stats.get("maxHeartRate"),
            "avg_stress_level": stats.get("averageStressLevel"),
            "body_battery_high": stats.get("bodyBatteryHighestValue"),
            "body_battery_low": stats.get("bodyBatteryLowestValue"),
        }
        upsert(cur, "daily_stats", ["user_id", "date"], {k: v for k, v in row.items() if v is not None})
        print(f"    ✓ Daily stats {d}")
    except Exception as e:
        print(f"    ✗ Daily stats {d}: {e}")


def sync_heart_rate(client, cur, user_id: str, date: datetime.date):
    d = date.isoformat()
    try:
        data = client.get_heart_rates(d)
        entries = data.get("heartRateValues") or []
        rows = [(user_id, datetime.datetime.utcfromtimestamp(ts_ms / 1000).isoformat(), hr)
                for ts_ms, hr in entries if hr is not None]
        if rows:
            cur.executemany(
                "INSERT INTO heart_rate_intraday (user_id, ts, heart_rate) VALUES (%s, %s, %s) ON CONFLICT (user_id, ts) DO NOTHING",
                rows
            )
            print(f"    ✓ Heart rate {d}: {len(rows)} points")
    except Exception as e:
        print(f"    ✗ Heart rate {d}: {e}")


def sync_steps(client, cur, user_id: str, date: datetime.date):
    d = date.isoformat()
    try:
        data = client.get_steps_data(d)
        rows = [(user_id, entry["startGMT"], entry["steps"])
                for entry in (data or [])
                if entry.get("startGMT") and entry.get("steps") is not None]
        if rows:
            cur.executemany(
                "INSERT INTO steps_intraday (user_id, ts, steps) VALUES (%s, %s, %s) ON CONFLICT (user_id, ts) DO NOTHING",
                rows
            )
            print(f"    ✓ Steps {d}: {len(rows)} points")
    except Exception as e:
        print(f"    ✗ Steps {d}: {e}")


def sync_stress(client, cur, user_id: str, date: datetime.date):
    d = date.isoformat()
    try:
        data = client.get_stress_data(d)
        entries = data.get("stressValuesArray") or []
        bb_map = {int(e[0]): e[1] for e in (data.get("bodyBatteryValuesArray") or []) if e[1] is not None}
        rows = []
        for entry in entries:
            ts_ms, stress = entry[0], entry[1]
            if stress is None or stress < 0:
                continue
            ts = datetime.datetime.utcfromtimestamp(ts_ms / 1000).isoformat()
            rows.append((user_id, ts, stress, bb_map.get(int(ts_ms))))
        if rows:
            cur.executemany(
                "INSERT INTO stress_intraday (user_id, ts, stress_level, body_battery) VALUES (%s, %s, %s, %s) ON CONFLICT (user_id, ts) DO NOTHING",
                rows
            )
            print(f"    ✓ Stress/BB {d}: {len(rows)} points")
    except Exception as e:
        print(f"    ✗ Stress {d}: {e}")


def sync_sleep(client, cur, user_id: str, date: datetime.date):
    d = date.isoformat()
    try:
        data = client.get_sleep_data(d)
        s = data.get("dailySleepDTO") or {}
        if not s:
            return
        row = {
            "user_id": user_id, "date": d,
            "sleep_start": s.get("sleepStartTimestampGMT") and datetime.datetime.utcfromtimestamp(s["sleepStartTimestampGMT"] / 1000).isoformat(),
            "sleep_end": s.get("sleepEndTimestampGMT") and datetime.datetime.utcfromtimestamp(s["sleepEndTimestampGMT"] / 1000).isoformat(),
            "total_sleep_minutes": s.get("sleepTimeSeconds") and s["sleepTimeSeconds"] // 60,
            "deep_sleep_minutes": s.get("deepSleepSeconds") and s["deepSleepSeconds"] // 60,
            "light_sleep_minutes": s.get("lightSleepSeconds") and s["lightSleepSeconds"] // 60,
            "rem_sleep_minutes": s.get("remSleepSeconds") and s["remSleepSeconds"] // 60,
            "awake_minutes": s.get("awakeSleepSeconds") and s["awakeSleepSeconds"] // 60,
            "sleep_score": s.get("sleepScores", {}).get("overall", {}).get("value"),
            "avg_spo2": s.get("averageSpO2Value"),
            "avg_breathing_rate": s.get("averageRespirationValue"),
            "avg_hrv": s.get("avgSleepStress"),
        }
        upsert(cur, "sleep_summary", ["user_id", "date"], {k: v for k, v in row.items() if v is not None})
        print(f"    ✓ Sleep {d}")
    except Exception as e:
        print(f"    ✗ Sleep {d}: {e}")


def sync_activities(client, cur, user_id: str):
    try:
        acts = client.get_activities(0, 20)
        for a in acts:
            row = {
                "user_id": user_id,
                "activity_id": a.get("activityId"),
                "start_time": a.get("startTimeGMT"),
                "activity_type": a.get("activityType", {}).get("typeKey"),
                "name": a.get("activityName"),
                "duration_seconds": a.get("duration") and int(a["duration"]),
                "distance_meters": a.get("distance"),
                "calories": a.get("calories"),
                "avg_heart_rate": a.get("averageHR"),
                "max_heart_rate": a.get("maxHR"),
                "avg_speed": a.get("averageSpeed"),
                "training_effect": a.get("aerobicTrainingEffect"),
            }
            if row["activity_id"]:
                upsert(cur, "activities", ["user_id", "activity_id"], {k: v for k, v in row.items() if v is not None})
        print(f"    ✓ Activities: {len(acts)} synced")
    except Exception as e:
        print(f"    ✗ Activities: {e}")


def sync_user(user: dict, db):
    user_id = user["id"]
    email = user["email"]
    print(f"\n👤 Syncing user: {email}")

    cur = db.cursor()
    try:
        with tempfile.TemporaryDirectory() as token_dir:
            client = login_garmin(user, token_dir)

        today = datetime.date.today()
        for i in range(days_back):
            date = today - datetime.timedelta(days=i)
            print(f"  📅 {date}")
            sync_daily(client, cur, user_id, date)
            sync_heart_rate(client, cur, user_id, date)
            sync_steps(client, cur, user_id, date)
            sync_stress(client, cur, user_id, date)
            sync_sleep(client, cur, user_id, date)

        sync_activities(client, cur, user_id)
        save_tokens(cur, user_id, client)
        db.commit()
        print(f"  ✅ Done for {email}")
    except Exception as e:
        db.rollback()
        print(f"  ❌ Failed for {email}: {e}")
        traceback.print_exc()
    finally:
        cur.close()


def main():
    print(f"Garmin multi-user sync ({days_back} days back)")
    db = get_db()
    cur = db.cursor()
    cur.execute("SELECT id, email, garmin_email, garmin_password_encrypted, garmin_tokens FROM users WHERE garmin_email IS NOT NULL AND garmin_password_encrypted IS NOT NULL")
    users = [dict(zip(["id", "email", "garmin_email", "garmin_password_encrypted", "garmin_tokens"], row)) for row in cur.fetchall()]
    cur.close()

    if not users:
        print("No users with Garmin credentials found.")
        return

    print(f"Found {len(users)} user(s) to sync")
    for user in users:
        sync_user(user, db)

    db.close()
    print("\n✅ All syncs complete")


if __name__ == "__main__":
    main()
