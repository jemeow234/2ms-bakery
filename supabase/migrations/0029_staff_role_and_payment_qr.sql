-- 1. A "staff" (co-admin) role: may ring up POS walk-in sales and read the
--    reports, nothing else. Only an admin can grant it (guard_user_role).
-- 2. shop_settings: the payment QR shown at checkout, changeable by admins.
-- Apply with: npx supabase db push --remote (linked project nucodgvijjzkajllazxt).

-- ---------------------------------------------------------------------------
-- 1. staff role
-- ---------------------------------------------------------------------------

-- 0000 declared the check inline, so look its name up rather than guess it.
do $$
declare
  v_name text;
begin
  for v_name in
    select con.conname
      from pg_constraint con
     where con.conrelid = 'public.users'::regclass
       and con.contype = 'c'
       and pg_get_constraintdef(con.oid) ilike '%role%'
  loop
    execute format('alter table public.users drop constraint %I', v_name);
  end loop;
end;
$$;

alter table public.users
  add constraint users_role_check
  check (role in ('user', 'staff', 'admin'));

-- Admin or staff, on a verified session (like is_admin() since 0026).
create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.users where id = auth.uid() and role in ('admin', 'staff')
  ) and public.session_verified();
$$;

-- The reports read every order, its items and the inventory log. Staff get
-- read access only; every write stays behind is_admin(). The names are 0000's
-- so 0015's policy list still matches.
drop policy if exists "orders read own or admin" on public.orders;
create policy "orders read own or admin" on public.orders
  for select to authenticated
  using (user_id = auth.uid() or public.is_staff());

drop policy if exists "order items read via order" on public.order_items;
create policy "order items read via order" on public.order_items
  for select to authenticated
  using (
    public.is_staff()
    or exists (
      select 1 from public.orders o
      where o.id = order_id and o.user_id = auth.uid()
    )
  );

drop policy if exists "inventory logs staff read" on public.inventory_logs;
create policy "inventory logs staff read" on public.inventory_logs
  for select to authenticated
  using (public.is_staff());

-- ---------------------------------------------------------------------------
-- 2. shop_settings
-- ---------------------------------------------------------------------------

create table if not exists public.shop_settings (
  key        text primary key,
  value      text not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.users(id) on delete set null
);

alter table public.shop_settings enable row level security;

drop policy if exists "shop settings read all" on public.shop_settings;
create policy "shop settings read all" on public.shop_settings
  for select to anon, authenticated
  using (true);

drop policy if exists "shop settings admin write" on public.shop_settings;
create policy "shop settings admin write" on public.shop_settings
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());
