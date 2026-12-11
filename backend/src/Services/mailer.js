import { env } from "../Config/env.js";

// Kirim email via Brevo HTTPS API (lolos blokir port SMTP di server cloud seperti Railway).
export const sendMail = async ({ to, subject, text, html }) => {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) return { sent: false };

  // Ekstrak nama & email dari MAIL_FROM (misal: "GameRecycle <irghy230@gmail.com>")
  const rawFrom = env.smtp.from || "GameRecycle <irghy230@gmail.com>";
  const match = rawFrom.match(/^(.*?)\s*<(.+?)>$/);
  const sender = match
    ? { name: match[1].replace(/^["']|["']$/g, "").trim(), email: match[2].trim() }
    : { name: "GameRecycle", email: rawFrom.trim() };

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      accept: "application/json",
      "api-key": apiKey,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      sender,
      to: [{ email: to }],
      subject,
      htmlContent: html || undefined,
      textContent: text || undefined,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Brevo API error (${response.status}): ${errText}`);
  }

  return { sent: true };
};
