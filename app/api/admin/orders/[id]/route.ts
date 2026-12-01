import { NextRequest, NextResponse, after } from 'next/server'
import { z } from 'zod'
import { sendOrderReceipt } from '@/lib/email/send-receipt'
import { createAdminClient } from '@/lib/supabase/admin'
import { requireAdmin, serverError } from '@/lib/api'

const statusSchema = z
  .object({
    status: z.enum(['pending', 'processing', 'out_for_delivery', 'completed', 'cancelled']),
    // Why the customer cancelled; required when cancelling.
    reason: z.string().trim().max(500).optional(),
  })
  .refine(body => body.status !== 'cancelled' || Boolean(body.reason), {
    message: 'Please give the reason for the cancellation.',
  })

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const admin = await requireAdmin()
    if ('response' in admin) return admin.response

    const parsed = statusSchema.safeParse(await req.json().catch(() => null))
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Unknown order status.' },
        { status: 400 }
      )
    }

    // Cancelling puts the order's stock back in the same transaction
    // (supabase/migrations/0016_order_status_and_walk_ins.sql).
    const adminClient = createAdminClient()
    const { data, error } = await adminClient.rpc('set_order_status', {
      p_order_id: id,
      p_status: parsed.data.status,
    })

    if (error?.message === 'ORDER_NOT_FOUND') {
      return NextResponse.json({ error: 'Order not found.' }, { status: 404 })
    }
    if (error?.message === 'NOT_DELIVERY') {
      return NextResponse.json(
        { error: 'Only delivery orders can be marked out for delivery.' },
        { status: 400 }
      )
    }
    if (error?.message === 'ORDER_CLOSED') {
      return NextResponse.json(
        { error: 'This order is already completed or cancelled and can no longer change.' },
        { status: 409 }
      )
    }
    if (error) throw error

    if (parsed.data.status === 'cancelled') {
      // The order is already cancelled; a failed note shouldn't undo that.
      const { error: reasonError } = await adminClient
        .from('orders')
        .update({ cancel_reason: parsed.data.reason })
        .eq('id', id)
      if (reasonError) console.error(`[admin/orders] couldn't save reason for ${id}:`, reasonError.message)
    }

    // Email the receipt without blocking the admin UI. sendOrderReceipt is
    // idempotent, so a repeated request won't re-send.
    if (data?.status === 'completed') {
      after(() => sendOrderReceipt(id))
    }

    return NextResponse.json({ order: data })
  } catch (error) {
    return serverError('admin/orders', error, "Couldn't update the order. Please try again.")
  }
}
