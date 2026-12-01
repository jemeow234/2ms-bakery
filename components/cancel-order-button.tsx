'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, XCircle } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useStore } from '@/context/store-context'
import { shortOrderNumber } from '@/lib/orders'

const MAX_REASON = 500

// Renders only for the signed-in customer's own pending order: the store holds
// just their orders, so someone else opening the tracking link sees nothing.
// The cancel API enforces the same rule, and requires a reason.
export function CancelOrderButton({ orderId, onCancelled }: { orderId: string; onCancelled?: () => void }) {
  const { orders, cancelOrder } = useStore()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [showError, setShowError] = useState(false)
  const [isCancelling, setIsCancelling] = useState(false)

  const order = orders.find(o => o.id === orderId)
  if (order?.status !== 'pending') return null

  const trimmed = reason.trim()
  const reasonId = `cancel-reason-${orderId}`
  const errorId = `${reasonId}-error`

  const handleOpenChange = (next: boolean) => {
    if (isCancelling) return
    setOpen(next)
    if (!next) {
      setReason('')
      setShowError(false)
    }
  }

  const handleCancel = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!trimmed) {
      setShowError(true)
      return
    }

    setIsCancelling(true)
    const { ok, error } = await cancelOrder(orderId, trimmed)
    setIsCancelling(false)

    if (ok) {
      setOpen(false)
      toast.success('Your order was cancelled.')
      // The tracking page reads the order on the server.
      router.refresh()
      onCancelled?.()
    } else {
      toast.error(error || "We couldn't cancel your order. Please try again.")
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setOpen(true)}
        className="text-destructive hover:text-destructive gap-2"
      >
        <XCircle className="h-4 w-4" />
        Cancel order
      </Button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent>
          <form onSubmit={handleCancel} className="space-y-4">
            <DialogHeader>
              <DialogTitle>Cancel order #{shortOrderNumber(orderId)}?</DialogTitle>
              <DialogDescription>
                {order.paymentMethod === 'gcash'
                  ? "You paid by GCash — we'll contact you about your refund."
                  : 'This can’t be undone.'}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-2">
              <Label htmlFor={reasonId}>
                Reason for cancelling <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id={reasonId}
                value={reason}
                onChange={e => {
                  setReason(e.target.value)
                  if (e.target.value.trim()) setShowError(false)
                }}
                maxLength={MAX_REASON}
                rows={4}
                required
                placeholder="e.g. I ordered the wrong item"
                aria-invalid={showError}
                aria-describedby={showError ? errorId : undefined}
                autoFocus
              />
              <div className="flex justify-between text-xs">
                <span id={errorId} className="text-destructive">
                  {showError ? 'Please tell us why you are cancelling.' : ''}
                </span>
                <span className="text-muted-foreground">{reason.length}/{MAX_REASON}</span>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" disabled={isCancelling} onClick={() => handleOpenChange(false)}>
                Keep order
              </Button>
              <Button type="submit" variant="destructive" disabled={isCancelling || !trimmed} className="gap-2">
                {isCancelling && <Loader2 className="h-4 w-4 animate-spin" />}
                Cancel order
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
