import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getVerifiedUser } from '@/lib/api'
import { isStaffRole } from '@/lib/roles'
import { AdminShell } from '@/components/admin/admin-shell'

export const metadata: Metadata = {
  title: 'Admin',
  robots: { index: false, follow: false },
}

// Checked on the server so customers never receive the admin pages. Co-admins
// (staff) get in too; AdminShell keeps them to POS and Reports. Layouts
// don't re-run on client-side navigation, so the data itself is still guarded
// by every /api/admin route.
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const user = await getVerifiedUser(supabase)

  if (!user) {
    redirect('/login')
  }

  const { data: profile } = await supabase
    .from('users')
    .select('role')
    .eq('id', user.id)
    .single()

  if (!isStaffRole(profile?.role)) {
    redirect('/')
  }

  return <AdminShell>{children}</AdminShell>
}
