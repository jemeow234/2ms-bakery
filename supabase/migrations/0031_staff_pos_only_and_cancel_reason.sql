-- 1. Co-admins (staff) now only use the POS: take back the read access 0029
--    gave them to every order, order item and the inventory log. Walk-in sales
--    still go through /api/orders, which checks the role itself.
-- 2. orders.cancel_reason: the reason a customer gives when cancelling.
-- Apply with: npx supabase db push --remote (linked project nucodgvijjzkajllazxt).

-- ---------------------------------------------------------------------------
-- 1. staff back to POS only
-- ---------------------------------------------------------------------------

drop policy if exists "orders read own or admin" on public.orders;
create policy "orders read own or admin" on public.orders
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "order items read via order" on public.order_items;
create policy "order items read via order" on public.order_items
  for select to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.orders o
      where o.id = order_id and o.user_id = auth.uid()
    )
  );

-- "inventory logs admin" (0000) still covers admins.
drop policy if exists "inventory logs staff read" on public.inventory_logs;

-- ---------------------------------------------------------------------------
-- 2. cancellation reason
-- ---------------------------------------------------------------------------

alter table public.orders
  add column if not exists cancel_reason text
  check (cancel_reason is null or char_length(cancel_reason) <= 500);
