import nodemailer from "nodemailer";
import { env } from "../Config/env.js";

let transporter = null;

// Koneksi SMTP dibuat sekali, hanya jika SMTP_HOST diisi.
const getTransporter = () => {
  if (!env.smtp.host) return null;
  transporter ??= nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.secure,
    auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined,
  });
  return transporter;
};

// Kirim email. Mengembalikan { sent: false } jika SMTP belum diatur (tidak melempar error).
export const sendMail = async ({ to, subject, text, html }) => {
  const mailer = getTransporter();
  if (!mailer) return { sent: false };

  await mailer.sendMail({ from: env.smtp.from, to, subject, text, html });
  return { sent: true };
};
