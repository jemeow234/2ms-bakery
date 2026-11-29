// The bakery's InstaPay QR — scannable from GCash, Maya, or any bank app.
// The bundled one is the fallback; admins can upload a replacement from
// Admin → Settings, stored in public.shop_settings under PAYMENT_QR_SETTING.
export const PAYMENT_QR_IMAGE = '/images/payment-qr.png'
export const PAYMENT_QR_SETTING = 'payment_qr_url'

export const PAYMENT_PROOF_BUCKET = 'payment-proofs'
export const PAYMENT_PROOF_MAX_BYTES = 5 * 1024 * 1024

/**
 * Only the bundled image or a photo uploaded to this project's product-images
 * bucket may be shown as the payment QR — never an arbitrary link.
 */
export function isAllowedPaymentQrUrl(url: string): boolean {
  if (url === PAYMENT_QR_IMAGE) return true
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL
  if (!base) return false
  const prefix = new URL('/storage/v1/object/public/product-images/', base).href
  return url.startsWith(prefix) && !url.slice(prefix.length).includes('..')
}
