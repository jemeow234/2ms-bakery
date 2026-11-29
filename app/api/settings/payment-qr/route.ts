import { NextResponse } from 'next/server'
import { createPublicClient } from '@/lib/supabase/public'
import { PAYMENT_QR_IMAGE, PAYMENT_QR_SETTING, isAllowedPaymentQrUrl } from '@/lib/payment'

// The payment QR checkout shows. Falls back to the bundled image so checkout
// never shows an empty box if the setting can't be read.
export async function GET() {
  let url = PAYMENT_QR_IMAGE
  try {
    const { data } = await createPublicClient()
      .from('shop_settings')
      .select('value')
      .eq('key', PAYMENT_QR_SETTING)
      .maybeSingle()
    if (data?.value && isAllowedPaymentQrUrl(data.value)) url = data.value
  } catch (error) {
    console.error('[settings/payment-qr]', error)
  }
  return NextResponse.json({ url }, { headers: { 'Cache-Control': 'no-store' } })
}
