'use client'

import { useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { useAuth } from '@/context/auth-context'
import { AdminMobileBar, AdminSidebar } from '@/components/admin/admin-sidebar'
import { adminHomeFor, canOpenAdminPath, isStaffRole } from '@/lib/roles'

// The server layout has already checked the role on page load; this catches
// signing out (or losing admin) while a page is open, and keeps co-admins on
// the pages they may use (the API routes refuse them everything else).
export function AdminShell({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth()
  const router = useRouter()
  const pathname = usePathname()
  const allowedHere = canOpenAdminPath(user?.role, pathname)

  useEffect(() => {
    if (isLoading) return
    if (!user || !isStaffRole(user.role)) {
      router.push('/login')
    } else if (!allowedHere) {
      router.replace(adminHomeFor(user.role))
    }
  }, [user, isLoading, allowedHere, router])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    )
  }

  if (!user || !allowedHere) {
    return null
  }

  // The store comes from the root layout; mounting a second one here would
  // fetch everything twice and split admin data from the storefront's.
  return (
    <div className="min-h-screen bg-background md:flex">
      <AdminSidebar />
      <div className="flex-1 min-w-0 md:ml-64">
        <AdminMobileBar />
        <main className="p-4 md:p-8">
          {children}
        </main>
      </div>
    </div>
  )
}
