import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdmin, serverError } from '@/lib/api'
import { PAYMENT_QR_IMAGE, PAYMENT_QR_SETTING, isAllowedPaymentQrUrl } from '@/lib/payment'

// Admins only — co-admins can't change where customers send money.
const bodySchema = z.object({ url: z.string().trim().min(1).max(1000) })

export async function PUT(req: NextRequest) {
  try {
    const admin = await requireAdmin()
    if ('response' in admin) return admin.response
    const { supabase, user } = admin

    const parsed = bodySchema.safeParse(await req.json().catch(() => null))
    if (!parsed.success || !isAllowedPaymentQrUrl(parsed.data.url)) {
      return NextResponse.json({ error: 'Upload the QR photo first, then save.' }, { status: 400 })
    }

    const { error } = await supabase.from('shop_settings').upsert({
      key: PAYMENT_QR_SETTING,
      value: parsed.data.url,
      updated_at: new Date().toISOString(),
      updated_by: user.id,
    })
    if (error) throw error

    return NextResponse.json({ url: parsed.data.url })
  } catch (error) {
    return serverError('admin/settings', error, "Couldn't save the QR. Please try again.")
  }
}

// Back to the QR that ships with the site.
export async function DELETE() {
  try {
    const admin = await requireAdmin()
    if ('response' in admin) return admin.response

    const { error } = await admin.supabase.from('shop_settings').delete().eq('key', PAYMENT_QR_SETTING)
    if (error) throw error

    return NextResponse.json({ url: PAYMENT_QR_IMAGE })
  } catch (error) {
    return serverError('admin/settings', error, "Couldn't reset the QR. Please try again.")
  }
}
