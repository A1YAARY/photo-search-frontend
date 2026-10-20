import { SecurityModel } from "../../models/SecurityModel.js";
import { AppError } from "../../errorhandlers/AppError.js";
import { config } from "../../constants/default_values.js";

class SecurityManager {
  /** Throws if this IP is blocked or the targeted email is locked out. Call before any credential check. */
  async assertAllowed(ip, email) {
    if (await SecurityModel.isIpBlocked(ip)) {
      throw new AppError("Too many failed attempts from your network. Please try again later.", 403);
    }
    if (email && (await SecurityModel.countRecentByEmail(email, config.ipFailureWindowMinutes)) >= config.emailFailureLimit) {
      throw new AppError("Too many failed attempts for this account. Please try again later.", 429);
    }
  }

  /** Record a failed password/OTP attempt and block the IP once it crosses the limit. */
  async recordFailure(ip, email, kind) {
    await SecurityModel.recordFailure({ ip, email, kind });

    const failures = await SecurityModel.countRecentByIp(ip, config.ipFailureWindowMinutes);
    if (failures >= config.ipFailureLimit) {
      await SecurityModel.blockIp(ip, `${failures} failed ${kind} attempts`, config.ipBlockMinutes);
    }

    if (Math.random() < 0.02) await SecurityModel.purgeOldAttempts();
  }

  async recordSuccess(email) {
    await SecurityModel.clearEmailFailures(email);
  }
}

export const securityManager = new SecurityManager();
