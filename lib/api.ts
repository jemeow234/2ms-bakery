import { NextResponse } from 'next/server'
import type { User } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'

type ServerSupabase = Awaited<ReturnType<typeof createClient>>

export interface AdminContext {
  supabase: ServerSupabase
  user: User
  profile: { role: 'admin' | 'staff'; name: string }
}

/**
 * The signed-in user, but only once this session's sign-in email code has
 * been entered (supabase/migrations/0026_login_verification.sql). A session
 * that has only passed the password step counts as signed out here.
 */
export async function getVerifiedUser(supabase: ServerSupabase): Promise<User | null> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const { data: verified } = await supabase.rpc('session_verified')
  return verified === true ? user : null
}

/**
 * Resolves the signed-in admin for an /api/admin route, or the 401/403
 * response to send instead:
 *
 *   const admin = await requireAdmin()
 *   if ('response' in admin) return admin.response
 *
 * Pass { allowStaff: true } to let co-admins in too; today they only use the
 * POS (via /api/orders), so every /api/admin route is the admin's alone.
 */
export async function requireAdmin(
  options: { allowStaff?: boolean } = {}
): Promise<AdminContext | { response: NextResponse }> {
  const supabase = await createClient()
  const user = await getVerifiedUser(supabase)

  if (!user) {
    return { response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) }
  }

  const { data: profile } = await supabase
    .from('users')
    .select('role, name')
    .eq('id', user.id)
    .single()

  const allowed = profile?.role === 'admin' || (options.allowStaff === true && profile?.role === 'staff')
  if (!profile || !allowed) {
    return { response: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) }
  }

  return { supabase, user, profile: { role: profile.role, name: profile.name } }
}

/**
 * Logs the real error for the server logs and answers with a message that is
 * safe to show — database errors name tables, columns and constraints.
 */
export function serverError(
  scope: string,
  error: unknown,
  message = 'Something went wrong. Please try again.'
): NextResponse {
  console.error(`[${scope}]`, error)
  return NextResponse.json({ error: message }, { status: 500 })
}

/** A file extension safe to put in a storage path; falls back to the MIME type. */
export function safeImageExtension(file: File): string {
  const fromName = file.name.split('.').pop()?.toLowerCase() ?? ''
  if (/^[a-z0-9]{1,5}$/.test(fromName)) return fromName
  return file.type.split('/')[1]?.replace(/[^a-z0-9]/g, '').slice(0, 5) || 'img'
}
