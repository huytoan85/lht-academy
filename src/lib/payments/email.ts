export type EmailEventType =
  | "order_created"
  | "payment_confirmed"
  | "entitlement_granted"
  | "membership_expiring_soon"
  | "membership_expired";

interface SendEmailPayload {
  to: string;
  subject: string;
  html: string;
  event: EmailEventType;
}

/**
 * Transactional email adapter (Resend-ready).
 * Only called server-side after verified order/payment events.
 * Safely no-ops if RESEND_API_KEY is not configured yet.
 */
export async function sendTransactionalEmail(payload: SendEmailPayload) {
  const apiKey = process.env.RESEND_API_KEY;
  const fromEmail =
    process.env.RESEND_FROM_EMAIL || "LHT ACADEMY <no-reply@toanleacademy.vn>";

  if (!apiKey) {
    console.info(
      `[EmailAdapter:unconfigured] event=${payload.event} to=${payload.to} subject="${payload.subject}"`
    );
    return { sent: false, reason: "RESEND_API_KEY not configured" };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [payload.to],
        subject: payload.subject,
        html: payload.html,
      }),
    });

    return { sent: res.ok };
  } catch (err) {
    console.error("[EmailAdapter:error]", err);
    return { sent: false };
  }
}
