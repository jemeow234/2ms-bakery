import type { User } from '@/lib/types'

// Staff (co-admins) run the till, handle orders and read the reports;
// everything else in the admin panel is the owner's. The API routes enforce the same split.
export const STAFF_ADMIN_PATHS = ['/admin/pos', '/admin/orders', '/admin/reports'] as const

export const ROLE_LABELS: Record<User['role'], string> = {
  user: 'User',
  staff: 'Co-admin',
  admin: 'Admin',
}

/** Admin or staff: may open the admin panel at all. */
export function isStaffRole(role: User['role'] | undefined | null): boolean {
  return role === 'admin' || role === 'staff'
}

/** Whether this role may open the given /admin page. */
export function canOpenAdminPath(role: User['role'] | undefined | null, pathname: string): boolean {
  if (role === 'admin') return true
  if (role !== 'staff') return false
  return STAFF_ADMIN_PATHS.some(path => pathname === path || pathname.startsWith(`${path}/`))
}

/** Where a role lands after signing in to the admin panel. */
export function adminHomeFor(role: User['role'] | undefined | null): string {
  return role === 'staff' ? '/admin/pos' : '/admin'
}
