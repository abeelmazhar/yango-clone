import nodemailer from 'nodemailer'
import { env } from './env'

let transporter: nodemailer.Transporter | null = null

function getTransporter() {
  if (transporter) return transporter
  if (!env.SMTP_HOST || !env.SMTP_PORT || !env.SMTP_USER || !env.SMTP_PASS) return null
  transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
  })
  return transporter
}

export async function sendEmail(to: string, subject: string, text: string) {
  const tx = getTransporter()
  if (!tx) {
    console.log('[notify:email:fallback]', { to, subject, text })
    return
  }
  await tx.sendMail({ from: env.SMTP_FROM, to, subject, text })
}


