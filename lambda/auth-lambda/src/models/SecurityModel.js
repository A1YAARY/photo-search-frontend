import { db } from "./config/db.js";

export const SecurityModel = {
  async isIpBlocked(ip) {
    const row = await db("blocked_ips")
      .where({ ip })
      .andWhere((q) => q.whereNull("blocked_until").orWhere("blocked_until", ">", db.fn.now()))
      .first();
    return Boolean(row);
  },

  async blockIp(ip, reason, minutes) {
    // Never downgrade a permanent block (blocked_until NULL) to a temporary one.
    await db.raw(
      `INSERT INTO blocked_ips (ip, reason, blocked_until)
       VALUES (?, ?, now() + (? || ' minutes')::interval)
       ON CONFLICT (ip) DO UPDATE
         SET reason = EXCLUDED.reason,
             blocked_until = CASE WHEN blocked_ips.blocked_until IS NULL THEN NULL
                                  ELSE EXCLUDED.blocked_until END`,
      [ip, reason, String(minutes)]
    );
  },

  async recordFailure({ ip, email, kind }) {
    await db("auth_attempts").insert({ ip, email: email ? email.toLowerCase() : null, kind });
  },

  async countRecentByIp(ip, minutes) {
    const [{ count }] = await db("auth_attempts")
      .where({ ip })
      .andWhereRaw("created_at > now() - (? || ' minutes')::interval", [String(minutes)])
      .count();
    return Number(count);
  },

  async countRecentByEmail(email, minutes) {
    const [{ count }] = await db("auth_attempts")
      .where({ email: email.toLowerCase() })
      .andWhereRaw("created_at > now() - (? || ' minutes')::interval", [String(minutes)])
      .count();
    return Number(count);
  },

  /** A correct login clears the email's failure streak so legit users aren't locked out. */
  async clearEmailFailures(email) {
    await db("auth_attempts").where({ email: email.toLowerCase() }).del();
  },

  async purgeOldAttempts() {
    await db("auth_attempts").whereRaw("created_at < now() - interval '1 day'").del();
  },
};
