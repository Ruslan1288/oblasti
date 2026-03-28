import { Pool } from 'pg';
import { OutageWindow, DeviceToken } from '../models/outage';

export class OutageRepository {
  constructor(private pool: Pool) {}

  async getWindowsByGroup(groupNumber: number, subgroup: string | null, date: string): Promise<OutageWindow[]> {
    const { rows } = await this.pool.query<OutageWindow>(
      `SELECT id, group_number AS "groupNumber", subgroup, date,
              start_time AS "startTime", end_time AS "endTime", type, created_at AS "createdAt"
       FROM outage_windows
       WHERE group_number = $1 AND ($2::text IS NULL OR subgroup = $2) AND date = $3
       ORDER BY start_time`,
      [groupNumber, subgroup, date]
    );
    return rows;
  }

  async resolveGroupByAddress(street: string, house: number): Promise<{ groupNumber: number; subgroup: string | null } | null> {
    const { rows } = await this.pool.query(
      `SELECT group_number AS "groupNumber", subgroup
       FROM outage_groups
       WHERE street_name ILIKE $1
         AND house_from <= $2
         AND (house_to IS NULL OR house_to >= $2)
         AND (is_even IS NULL OR is_even = ($2 % 2 = 0))
       LIMIT 1`,
      [street, house]
    );
    return rows[0] ?? null;
  }

  async upsertWindows(windows: Omit<OutageWindow, 'id' | 'createdAt'>[]): Promise<number> {
    if (windows.length === 0) return 0;
    let upserted = 0;
    for (const w of windows) {
      const result = await this.pool.query(
        `INSERT INTO outage_windows (group_number, subgroup, date, start_time, end_time, type)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (group_number, subgroup, date, start_time) DO UPDATE
         SET end_time = EXCLUDED.end_time, type = EXCLUDED.type`,
        [w.groupNumber, w.subgroup, w.date, w.startTime, w.endTime, w.type]
      );
      upserted += result.rowCount ?? 0;
    }
    return upserted;
  }

  async logScrape(success: boolean, rowsUpserted: number | null, errorMsg: string | null, rawHtml: string | null): Promise<void> {
    await this.pool.query(
      `INSERT INTO outage_scrape_log (success, rows_upserted, error_msg, raw_html) VALUES ($1, $2, $3, $4)`,
      [success, rowsUpserted, errorMsg, rawHtml]
    );
  }

  // Tokens
  async registerToken(token: string, platform: string, groupNumber: number, subgroup: string | null, reminderMinutes: number): Promise<void> {
    await this.pool.query(
      `INSERT INTO outage_device_tokens (token, platform, group_number, subgroup, reminder_minutes_before)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (token) DO UPDATE SET
         platform = EXCLUDED.platform,
         group_number = EXCLUDED.group_number,
         subgroup = EXCLUDED.subgroup,
         reminder_minutes_before = EXCLUDED.reminder_minutes_before`,
      [token, platform, groupNumber, subgroup, reminderMinutes]
    );
  }

  async unregisterToken(token: string): Promise<void> {
    await this.pool.query('DELETE FROM outage_device_tokens WHERE token = $1', [token]);
  }

  // Знаходимо токени, чиє наступне відключення починається рівно через reminder_minutes_before хвилин
  async findTokensDueForReminder(): Promise<(DeviceToken & { startTime: string; date: string })[]> {
    const { rows } = await this.pool.query(
      `SELECT t.token, t.platform, t.group_number AS "groupNumber", t.subgroup,
              t.reminder_minutes_before AS "reminderMinutesBefore", t.registered_at AS "registeredAt",
              w.start_time AS "startTime", w.date
       FROM outage_device_tokens t
       JOIN outage_windows w ON w.group_number = t.group_number
         AND (t.subgroup IS NULL OR w.subgroup = t.subgroup)
       WHERE w.date = CURRENT_DATE
         AND w.type = 'definite'
         AND (w.start_time::interval - (t.reminder_minutes_before || ' minutes')::interval)
             BETWEEN (NOW() AT TIME ZONE 'Europe/Kyiv')::time
                 AND ((NOW() AT TIME ZONE 'Europe/Kyiv') + INTERVAL '1 minute')::time`
    );
    return rows;
  }
}
