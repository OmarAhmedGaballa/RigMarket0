import 'server-only'

export class MailError extends Error {}

type Mail = { to: string; subject: string; text: string; html: string }

const RESEND_API_URL = 'https://api.resend.com/emails'

export function mailConfigured() {
  return Boolean(process.env.RESEND_API_KEY)
}

export async function sendMail(mail: Mail) {
  const apiKey = process.env.RESEND_API_KEY?.trim()
  if (!apiKey) {
    throw new MailError('RESEND_API_KEY is not set')
  }

  const fromAddress =
    process.env.EMAIL_FROM?.trim() ||
    process.env.RESEND_FROM?.trim() ||
    'noreply@rigmarket.store'
  const fromName = process.env.EMAIL_FROM_NAME?.trim() || 'RigMarket'
  const from = fromAddress.includes('<')
    ? fromAddress
    : `${fromName} <${fromAddress}>`

  const res = await fetch(RESEND_API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [mail.to],
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
    }),
  })

  if (!res.ok) {
    const details = await res.text().catch(() => '')
    throw new MailError(
      `Resend error (${res.status}): ${details || res.statusText}`
    )
  }

  return res.json()
}

/** The verification email (bilingual so it works for every customer). */
export function verificationEmail(code: string, minutes: number) {
  const subject = `${code} is your RigMarket verification code · رمز التحقق`
  const text = [
    `Your RigMarket verification code is: ${code}`,
    `It expires in ${minutes} minutes. If you did not create an account, ignore this email.`,
    '',
    `رمز التحقق الخاص بك في RigMarket: ${code}`,
    `ينتهي خلال ${minutes} دقائق. إذا لم تقم بإنشاء حساب تجاهل هذه الرسالة.`,
  ].join('\n')
  const html = `<!doctype html><html><body style="margin:0;background:#f4f5f7;padding:24px;font-family:Arial,Helvetica,sans-serif;color:#16181d">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="440" cellpadding="0" cellspacing="0" style="max-width:440px;background:#ffffff;border-radius:12px;padding:28px">
<tr><td style="font-size:18px;font-weight:700">RigMarket</td></tr>
<tr><td style="padding-top:16px;font-size:15px;line-height:1.6">Your verification code<br><span dir="rtl" style="color:#555">رمز التحقق الخاص بك</span></td></tr>
<tr><td align="center" style="padding:20px 0"><div style="display:inline-block;letter-spacing:8px;font-size:32px;font-weight:700;background:#f0f2f5;border-radius:10px;padding:14px 22px;font-family:Consolas,Menlo,monospace">${code}</div></td></tr>
<tr><td style="font-size:13px;color:#555;line-height:1.6">Expires in ${minutes} minutes. If you didn't create an account, you can ignore this email.<br><span dir="rtl">ينتهي خلال ${minutes} دقائق. إذا لم تقم بإنشاء حساب فتجاهل هذه الرسالة.</span></td></tr>
</table></td></tr></table></body></html>`
  return { subject, text, html }
}