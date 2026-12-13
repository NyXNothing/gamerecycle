import { env } from "../Config/env.js";
import { sendMail } from "./mailer.js";

export const RESET_TOKEN_MINUTES = 60;

const escapeHtml = (text) =>
  String(text).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);

const COPY = {
  id: {
    subject: "Atur ulang kata sandi GameRecycle",
    greeting: (name) => `Halo ${name},`,
    intro: "Kami menerima permintaan untuk mengatur ulang kata sandi akun GameRecycle kamu. Klik tautan berikut untuk membuat kata sandi baru:",
    button: "Atur ulang kata sandi",
    expiry: `Tautan ini berlaku ${RESET_TOKEN_MINUTES} menit dan hanya bisa dipakai sekali.`,
    ignore: "Jika kamu tidak memintanya, abaikan email ini. Kata sandimu tidak akan berubah.",
  },
  en: {
    subject: "Reset your GameRecycle password",
    greeting: (name) => `Hi ${name},`,
    intro: "We received a request to reset the password of your GameRecycle account. Click the link below to choose a new password:",
    button: "Reset password",
    expiry: `This link is valid for ${RESET_TOKEN_MINUTES} minutes and can only be used once.`,
    ignore: "If you didn't request this, you can ignore this email. Your password will not change.",
  },
};

export const buildResetLink = (token) => `${env.publicUrl}/reset-password?token=${token}`;

// Kirim email reset. Jika SMTP belum diatur, tautan hanya dicetak di log bila MAIL_LOG_LINKS=true (khusus development).
export const sendPasswordResetEmail = async ({ to, name, token, lang }) => {
  const copy = COPY[lang] ?? COPY.id;
  const link = buildResetLink(token);

  const text = [copy.greeting(name), "", copy.intro, link, "", copy.expiry, copy.ignore].join("\n");
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;color:#0c0c0e">
      <h2 style="margin:0 0 16px">Game<span style="color:#d4a600">Recycle</span></h2>
      <p>${escapeHtml(copy.greeting(name))}</p>
      <p>${copy.intro}</p>
      <p><a href="${link}" style="display:inline-block;background:#f9c402;color:#0c0c0e;font-weight:bold;padding:12px 20px;border-radius:8px;text-decoration:none">${copy.button}</a></p>
      <p style="font-size:13px;color:#555">${copy.expiry}</p>
      <p style="font-size:13px;color:#555">${copy.ignore}</p>
      <p style="font-size:12px;color:#888;word-break:break-all">${link}</p>
    </div>`;

  const { sent } = await sendMail({ to, subject: copy.subject, text, html });

  if (!sent) {
    if (env.mailLogLinks) console.log(`[DEV] Tautan reset kata sandi untuk ${to}: ${link}`);
    else console.warn("SMTP belum diatur (SMTP_HOST), email reset kata sandi tidak terkirim.");
  }
};

export const sendVerificationEmail = async ({ to, name, token }) => {
  const verifyUrl = `${env.frontendUrl.split(",")[0].trim()}/verify-email?token=${token}`;
  const subject = "Verifikasi Email Akun GameRecycle";
  const text = `Halo ${name},\n\nKlik tautan berikut untuk memverifikasi dan mengaktifkan akun GameRecycle kamu:\n${verifyUrl}\n\nTautan berlaku selama 60 menit.`;
  const html = `
    <div style="font-family: sans-serif; max-width: 520px; margin: auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">
      <h2 style="margin-top: 0;">Verifikasi Email Kamu</h2>
      <p>Halo <strong>${name}</strong>,</p>
      <p>Terima kasih telah mendaftar di <strong>GameRecycle</strong>. Klik tombol di bawah ini untuk memverifikasi email dan mengaktifkan akunmu:</p>
      <p style="margin: 24px 0;">
        <a href="${verifyUrl}" style="background: #f59e0b; color: #111827; padding: 12px 20px; border-radius: 8px; text-decoration: none; font-weight: bold;">
          Verifikasi Email Sekarang
        </a>
      </p>
      <p style="color: #6b7280; font-size: 13px;">Tautan ini berlaku selama 60 menit. Jika kamu tidak merasa mendaftar, abaikan email ini.</p>
    </div>
  `;

  return sendMail({ to, subject, text, html });
};

