/**
 * Sends one email through Resend's HTTP API (https://resend.com/docs/api-reference/emails/send-email).
 * Needs RESEND_API_KEY and EMAIL_FROM. Without them, local development prints the email to
 * the server log instead, and production reports it as not sent.
 */
export function emailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export async function sendEmail(message: { to: string; subject: string; text: string; html: string }): Promise<boolean> {
  if (!emailConfigured()) {
    if (process.env.NODE_ENV !== "production") {
      console.info(`[email not configured] To: ${message.to}\nSubject: ${message.subject}\n\n${message.text}`);
      return true;
    }
    console.error("Email not sent: set RESEND_API_KEY and EMAIL_FROM.");
    return false;
  }
  const replyTo = process.env.SUPPORT_EMAIL?.trim();
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [message.to], subject: message.subject, text: message.text, html: message.html, ...(replyTo ? { reply_to: replyTo } : {}) }),
  });
  if (!res.ok) console.error("Email send failed", res.status, (await res.text()).slice(0, 300));
  return res.ok;
}
