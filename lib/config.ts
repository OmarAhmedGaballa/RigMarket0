// Central place for store-wide settings.

/** WhatsApp customer service. Shown exactly like this to customers. */
export const SUPPORT_WHATSAPP_DISPLAY = '01288800855'
/** Same number in international format (Egypt +20) for wa.me links. */
export const SUPPORT_WHATSAPP_INTL = '201288800855'

export function whatsappLink(text?: string) {
  const base = `https://wa.me/${SUPPORT_WHATSAPP_INTL}`
  return text ? `${base}?text=${encodeURIComponent(text)}` : base
}

/**
 * Opens Gmail's compose window in the browser (works without a mail app set up on the device).
 * A plain mailto: link silently does nothing on many computers, so it is not used for the buttons.
 */
/** Turns a local Egyptian number (01xxxxxxxxx) or a 00/+ international one into digits for wa.me. */
export function toIntlPhone(raw: string) {
  const d = raw.replace(/\D/g, '')
  if (d.startsWith('00')) return d.slice(2)
  if (d.startsWith('0')) return `20${d.slice(1)}`
  return d
}

/** WhatsApp chat with any customer or seller (used from the admin pages). */
export function whatsappTo(phone: string, text?: string) {
  const base = `https://wa.me/${toIntlPhone(phone)}`
  return text ? `${base}?text=${encodeURIComponent(text)}` : base
}

export function emailLink(subject?: string) {
  const base = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(SUPPORT_EMAIL)}`
  return subject ? `${base}&su=${encodeURIComponent(subject)}` : base
}

/** All prices are stored as whole numbers in this currency. */
export const CURRENCY = 'EGP'

export const MAX_PRICE = 10_000_000
export const MAX_STOCK = 999
export const MAX_CART_LINES = 30
export const MAX_QTY_PER_LINE = 99

/** Uploads are stored in the database; keep them small. */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const

/** Customer service + legal contact email. Shown on /privacy, /terms and /data-deletion. */
export const SUPPORT_EMAIL = 'rigmarket0@gmail.com'
