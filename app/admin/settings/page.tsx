'use client'

import { useEffect, useRef, useState } from 'react'
import { Loader2, QrCode, RotateCcw, Save } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PAYMENT_QR_IMAGE } from '@/lib/payment'

const MAX_BYTES = 5 * 1024 * 1024

// Admins only (co-admins are sent back to POS by AdminShell, and the API
// refuses them too).
export default function SettingsPage() {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [currentUrl, setCurrentUrl] = useState<string | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    fetch('/api/settings/payment-qr', { cache: 'no-store' })
      .then(res => (res.ok ? res.json() : null))
      .then(data => setCurrentUrl(typeof data?.url === 'string' ? data.url : PAYMENT_QR_IMAGE))
      .catch(() => setCurrentUrl(PAYMENT_QR_IMAGE))
  }, [])

  // Free the old preview's object URL when it changes or the page closes.
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview)
    }
  }, [preview])

  const clearSelection = () => {
    setFile(null)
    setPreview(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0]
    if (!picked) return
    if (!picked.type.startsWith('image/')) {
      toast.error('Choose an image file')
      return
    }
    if (picked.size > MAX_BYTES) {
      toast.error('Image must be smaller than 5MB')
      return
    }
    setFile(picked)
    setPreview(URL.createObjectURL(picked))
  }

  const handleSave = async () => {
    if (!file) return
    setIsSaving(true)
    try {
      const body = new FormData()
      body.append('file', file)
      const upload = await fetch('/api/admin/upload', { method: 'POST', body })
      const uploaded = await upload.json().catch(() => ({}))
      if (!upload.ok || !uploaded.url) {
        toast.error(uploaded.error || 'Image upload failed')
        return
      }

      const res = await fetch('/api/admin/settings/payment-qr', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: uploaded.url }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(data.error || "Couldn't save the QR. Please try again.")
        return
      }
      setCurrentUrl(data.url)
      clearSelection()
      toast.success('Payment QR updated. Customers will see it at checkout.')
    } catch (error) {
      console.error('[settings] Failed to save payment QR:', error)
      toast.error("Couldn't save the QR. Please try again.")
    } finally {
      setIsSaving(false)
    }
  }

  const handleReset = async () => {
    if (!window.confirm('Go back to the original payment QR that came with the site?')) return
    setIsSaving(true)
    try {
      const res = await fetch('/api/admin/settings/payment-qr', { method: 'DELETE' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(data.error || "Couldn't reset the QR. Please try again.")
        return
      }
      setCurrentUrl(data.url)
      toast.success('Payment QR reset to the original')
    } catch (error) {
      console.error('[settings] Failed to reset payment QR:', error)
      toast.error("Couldn't reset the QR. Please try again.")
    } finally {
      setIsSaving(false)
    }
  }

  const isCustom = currentUrl !== null && currentUrl !== PAYMENT_QR_IMAGE

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-foreground">Settings</h1>
        <p className="text-muted-foreground mt-1">Only admins can change these. Co-admins can&apos;t see this page.</p>
      </div>

      <section className="bg-card rounded-xl border border-border p-5 sm:p-6 space-y-5 max-w-3xl">
        <div className="flex items-start gap-3">
          <QrCode className="h-5 w-5 text-primary mt-0.5" />
          <div>
            <h2 className="font-semibold text-foreground">Payment QR (GCash / InstaPay)</h2>
            <p className="text-sm text-muted-foreground">
              The QR customers scan at checkout when they pay online for delivery or pick-up.
              Double-check the new QR before saving — payments go wherever it points.
            </p>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-6">
          <div className="space-y-2">
            <Label>Current QR</Label>
            <div className="rounded-lg border border-border bg-white p-2 w-fit">
              {currentUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={currentUrl} alt="Current payment QR" className="w-[200px] h-auto" />
              ) : (
                <div className="w-[200px] h-[200px] flex items-center justify-center">
                  <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                </div>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              {isCustom ? 'Uploaded by an admin' : 'Original QR that came with the site'}
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="payment-qr-file">New QR photo</Label>
            <Input
              id="payment-qr-file"
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleSelect}
              disabled={isSaving}
              className="bg-secondary"
            />
            {preview && (
              <div className="rounded-lg border border-border bg-white p-2 w-fit">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={preview} alt="New payment QR preview" className="w-[200px] h-auto" />
              </div>
            )}
            <div className="flex flex-wrap gap-2 pt-2">
              <Button onClick={handleSave} disabled={!file || isSaving} className="bg-primary hover:bg-primary/90">
                {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                Save new QR
              </Button>
              {preview && (
                <Button variant="ghost" onClick={clearSelection} disabled={isSaving}>
                  Cancel
                </Button>
              )}
              {isCustom && !preview && (
                <Button variant="outline" onClick={handleReset} disabled={isSaving}>
                  <RotateCcw className="h-4 w-4 mr-2" />
                  Use original QR
                </Button>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
