import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { getVerifiedUser, serverError } from '@/lib/api'

export async function GET() {
  try {
    const supabase = await createClient()

    // Hidden products are left out for customers; admins and co-admins get
    // them too so Inventory can show them again. The storefront and POS
    // filter them out on their side.
    const user = await getVerifiedUser(supabase)
    let includeHidden = false
    if (user) {
      const { data: profile } = await supabase.from('users').select('role').eq('id', user.id).single()
      includeHidden = profile?.role === 'admin' || profile?.role === 'staff'
    }

    // Same order as the server-rendered home page, so the live list doesn't
    // reshuffle when it replaces the prerendered one.
    let query = supabase.from('products').select('*').order('name')
    if (!includeHidden) query = query.eq('hidden', false)

    const { data, error } = await query

    if (error) throw error

    return NextResponse.json({ products: data })
  } catch (error) {
    return serverError('products', error, "Couldn't load products.")
  }
}
