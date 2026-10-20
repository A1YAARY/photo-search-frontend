import { SESClient, SendEmailCommand } from "@aws-sdk/client-ses";
import { config } from "./constants/default_values.js";
import { AppError } from "./errorhandlers/AppError.js";

const ses = new SESClient({ region: config.awsRegion });

export async function sendOtpEmail(to, code) {
  if (config.otpDevLog) {
    console.log(`[OTP_DEV_LOG] code for ${to}: ${code}`);
    return;
  }
  if (!config.sesFromEmail) throw new AppError("Email delivery is not configured.", 500);

  const minutes = config.otpTtlMinutes;
  try {
    await ses.send(
      new SendEmailCommand({
        Source: config.sesFromEmail,
        Destination: { ToAddresses: [to] },
        Message: {
          Subject: { Data: `${code} is your Eventpix verification code`, Charset: "UTF-8" },
          Body: {
            Text: {
              Charset: "UTF-8",
              Data: `Your Eventpix verification code is ${code}.\n\nIt expires in ${minutes} minutes. If you didn't try to sign in, you can ignore this email, but consider changing your password.`,
            },
            Html: {
              Charset: "UTF-8",
              Data: `<div style="font-family:sans-serif;max-width:420px;margin:auto">
  <p>Your Eventpix verification code is</p>
  <p style="font-size:32px;font-weight:700;letter-spacing:8px">${code}</p>
  <p style="color:#666">It expires in ${minutes} minutes. If you didn't try to sign in, you can ignore this email, but consider changing your password.</p>
</div>`,
            },
          },
        },
      })
    );
  } catch (err) {
    console.error("[SES] send failed", err);
    throw new AppError("Could not send the verification email. Please try again.", 502);
  }
}
