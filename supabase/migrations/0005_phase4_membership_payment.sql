-- ============================================================================
-- TOÀN LÊ ACADEMY - Phase 4: Membership Plans, Orders, Payments & Subscriptions
-- Migration: 0005_phase4_membership_payment.sql
-- ============================================================================

-- 1. MEMBERSHIP PLANS (Configurable by ADMIN, no hardcoded prices)
create table if not exists public.membership_plans (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code in ('FREE', 'BASIC', 'PREMIUM')),
  name text not null,
  description text not null default '',
  price_vnd integer not null default 0 check (price_vnd >= 0),
  billing_cycle text not null default 'yearly' check (billing_cycle in ('monthly', 'quarterly', 'yearly', 'lifetime')),
  duration_days integer check (duration_days is null or duration_days > 0),
  features jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_membership_plans_updated_at on public.membership_plans;
create trigger trg_membership_plans_updated_at
  before update on public.membership_plans
  for each row execute function public.set_updated_at();

insert into public.membership_plans (code, name, description, price_vnd, billing_cycle, duration_days, features, sort_order) values
  (
    'FREE',
    'Gói FREE',
    'Đăng ký miễn phí để trải nghiệm các khóa học nền tảng và quản lý hồ sơ cá nhân.',
    0,
    'lifetime',
    null,
    '["Đăng ký tài khoản miễn phí", "Truy cập các khóa học miễn phí", "Quản lý hồ sơ cá nhân"]'::jsonb,
    1
  ),
  (
    'BASIC',
    'Gói BASIC',
    'Truy cập thư viện khóa học BASIC, theo dõi tiến độ và tải tài liệu được cho phép.',
    1490000,
    'yearly',
    365,
    '["Truy cập các khóa học thuộc thư viện BASIC", "Theo dõi tiến độ học tập chi tiết", "Tải tài liệu thực hành được cấp quyền", "Thời hạn thành viên 12 tháng"]'::jsonb,
    2
  ),
  (
    'PREMIUM',
    'Gói PREMIUM',
    'Toàn quyền truy cập thư viện khóa học BASIC & PREMIUM cùng tài liệu và chuyên đề nâng cao.',
    3490000,
    'yearly',
    365,
    '["Truy cập toàn bộ khóa học BASIC và PREMIUM", "Truy cập tài liệu chuyên sâu", "Tham gia các chuyên đề dành cho thành viên cao cấp", "Thời hạn thành viên 12 tháng"]'::jsonb,
    3
  )
on conflict (code) do nothing;

-- 2. PLAN COURSE ACCESS
create table if not exists public.plan_course_access (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.membership_plans(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(plan_id, course_id)
);

create index if not exists idx_plan_course_access_plan on public.plan_course_access(plan_id);
create index if not exists idx_plan_course_access_course on public.plan_course_access(course_id);

-- 3. COUPONS
create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  discount_type text not null check (discount_type in ('percent', 'fixed')),
  discount_value integer not null check (discount_value > 0),
  applies_to text not null default 'all' check (applies_to in ('all', 'course', 'membership')),
  max_uses integer check (max_uses is null or max_uses > 0),
  used_count integer not null default 0 check (used_count >= 0),
  min_order_vnd integer not null default 0 check (min_order_vnd >= 0),
  expires_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_coupons_updated_at on public.coupons;
create trigger trg_coupons_updated_at
  before update on public.coupons
  for each row execute function public.set_updated_at();

-- 4. ORDERS
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique,
  user_id uuid not null references public.profiles(id) on delete cascade,
  idempotency_key text not null unique,
  order_type text not null check (order_type in ('course', 'membership')),
  coupon_id uuid references public.coupons(id) on delete set null,
  subtotal_vnd integer not null check (subtotal_vnd >= 0),
  discount_vnd integer not null default 0 check (discount_vnd >= 0),
  total_vnd integer not null check (total_vnd >= 0),
  payment_method text not null check (payment_method in ('vietqr', 'payos', 'vnpay', 'free')),
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'cancelled', 'refunded', 'expired')),
  expires_at timestamptz,
  paid_at timestamptz,
  cancelled_at timestamptz,
  refunded_at timestamptz,
  buyer_name text not null,
  buyer_email text not null,
  buyer_phone text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_orders_user_created on public.orders(user_id, created_at desc);
create index if not exists idx_orders_status on public.orders(status);

drop trigger if exists trg_orders_updated_at on public.orders;
create trigger trg_orders_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

-- 5. ORDER ITEMS
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  item_type text not null check (item_type in ('course', 'membership')),
  course_id uuid references public.courses(id) on delete set null,
  plan_id uuid references public.membership_plans(id) on delete set null,
  item_name text not null,
  unit_price_vnd integer not null check (unit_price_vnd >= 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_order_items_order_id on public.order_items(order_id);

-- 6. PAYMENTS
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null check (provider in ('vietqr', 'payos', 'vnpay', 'manual')),
  provider_transaction_id text unique,
  amount_vnd integer not null check (amount_vnd >= 0),
  status text not null default 'pending' check (status in ('pending', 'submitted', 'succeeded', 'failed', 'refunded')),
  transfer_content text,
  qr_payload text,
  proof_note text,
  verified_by uuid references public.profiles(id) on delete set null,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_payments_order_id on public.payments(order_id);
create index if not exists idx_payments_user_id on public.payments(user_id);

drop trigger if exists trg_payments_updated_at on public.payments;
create trigger trg_payments_updated_at
  before update on public.payments
  for each row execute function public.set_updated_at();

-- 7. SUBSCRIPTIONS
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  plan_id uuid not null references public.membership_plans(id) on delete restrict,
  order_id uuid references public.orders(id) on delete set null,
  status text not null default 'active' check (status in ('active', 'expired', 'cancelled', 'revoked')),
  starts_at timestamptz not null default now(),
  expires_at timestamptz,
  granted_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_subscriptions_user_status on public.subscriptions(user_id, status);
create index if not exists idx_subscriptions_expires_at on public.subscriptions(expires_at);

drop trigger if exists trg_subscriptions_updated_at on public.subscriptions;
create trigger trg_subscriptions_updated_at
  before update on public.subscriptions
  for each row execute function public.set_updated_at();

-- 8. PAYMENT EVENTS (Webhook idempotency & audit trail)
create table if not exists public.payment_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  event_id text not null unique,
  order_id uuid references public.orders(id) on delete set null,
  event_type text not null,
  signature_valid boolean not null default false,
  processed boolean not null default false,
  payload jsonb not null default '{}'::jsonb,
  error_message text,
  created_at timestamptz not null default now()
);

create index if not exists idx_payment_events_order_id on public.payment_events(order_id);

-- 9. UNIFIED ENTITLEMENT HELPER (Enrollments + Active Subscriptions + Plan Course Access)
create or replace function private.has_active_enrollment(p_user_id uuid, p_course_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    exists (
      select 1
      from public.enrollments e
      where e.user_id = p_user_id
        and e.course_id = p_course_id
        and e.status = 'active'
        and (e.expires_at is null or e.expires_at > now())
    )
    or exists (
      select 1
      from public.subscriptions s
      join public.plan_course_access pca on pca.plan_id = s.plan_id
      where s.user_id = p_user_id
        and pca.course_id = p_course_id
        and s.status = 'active'
        and (s.expires_at is null or s.expires_at > now())
    );
$$;

-- 10. ROW LEVEL SECURITY (RLS)
alter table public.membership_plans enable row level security;
alter table public.plan_course_access enable row level security;
alter table public.coupons enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.subscriptions enable row level security;
alter table public.payment_events enable row level security;

-- membership_plans & plan_course_access
create policy "membership_plans_select" on public.membership_plans
  for select to anon, authenticated
  using (is_active = true or private.is_admin());

create policy "membership_plans_admin_write" on public.membership_plans
  for all to authenticated
  using (private.is_admin())
  with check (private.is_admin());

create policy "plan_course_access_select" on public.plan_course_access
  for select to anon, authenticated
  using (true);

create policy "plan_course_access_admin_write" on public.plan_course_access
  for all to authenticated
  using (private.is_admin())
  with check (private.is_admin());

-- coupons: admin only
create policy "coupons_admin_all" on public.coupons
  for all to authenticated
  using (private.is_admin())
  with check (private.is_admin());

-- orders: student reads own & inserts ONLY pending; admin updates
create policy "orders_select_own_or_admin" on public.orders
  for select to authenticated
  using (user_id = (select auth.uid()) or private.is_admin());

create policy "orders_insert_pending_own" on public.orders
  for insert to authenticated
  with check (
    private.is_admin()
    or (
      user_id = (select auth.uid())
      and status = 'pending'
      and paid_at is null
    )
  );

create policy "orders_update_own_cancel_or_admin" on public.orders
  for update to authenticated
  using (
    private.is_admin()
    or (user_id = (select auth.uid()) and status = 'pending')
  )
  with check (
    private.is_admin()
    or (user_id = (select auth.uid()) and status = 'cancelled')
  );

-- order_items
create policy "order_items_select_own_or_admin" on public.order_items
  for select to authenticated
  using (
    private.is_admin()
    or exists (
      select 1 from public.orders o
      where o.id = order_id and o.user_id = (select auth.uid())
    )
  );

create policy "order_items_insert_own_pending" on public.order_items
  for insert to authenticated
  with check (
    private.is_admin()
    or exists (
      select 1 from public.orders o
      where o.id = order_id and o.user_id = (select auth.uid()) and o.status = 'pending'
    )
  );

-- payments: student reads own & inserts pending; student can update proof_note -> submitted ONLY
create policy "payments_select_own_or_admin" on public.payments
  for select to authenticated
  using (user_id = (select auth.uid()) or private.is_admin());

create policy "payments_insert_pending_own" on public.payments
  for insert to authenticated
  with check (
    private.is_admin()
    or (
      user_id = (select auth.uid())
      and status = 'pending'
      and verified_by is null
      and verified_at is null
    )
  );

create policy "payments_update_submit_or_admin" on public.payments
  for update to authenticated
  using (
    private.is_admin()
    or (user_id = (select auth.uid()) and status in ('pending', 'submitted'))
  )
  with check (
    private.is_admin()
    or (
      user_id = (select auth.uid())
      and status = 'submitted'
      and verified_by is null
      and verified_at is null
    )
  );

-- subscriptions: student reads own & can insert ONLY FREE plan; admin manages all
create policy "subscriptions_select_own_or_admin" on public.subscriptions
  for select to authenticated
  using (user_id = (select auth.uid()) or private.is_admin());

create policy "subscriptions_insert_free_or_admin" on public.subscriptions
  for insert to authenticated
  with check (
    private.is_admin()
    or (
      user_id = (select auth.uid())
      and status = 'active'
      and granted_by is null
      and order_id is null
      and exists (
        select 1 from public.membership_plans mp
        where mp.id = plan_id and mp.code = 'FREE' and mp.price_vnd = 0 and mp.is_active = true
      )
    )
  );

create policy "subscriptions_admin_update" on public.subscriptions
  for update to authenticated
  using (private.is_admin())
  with check (private.is_admin());

-- payment_events: admin only
create policy "payment_events_admin_all" on public.payment_events
  for all to authenticated
  using (private.is_admin())
  with check (private.is_admin());

-- 11. GRANT API ROLE PRIVILEGES
grant select on public.membership_plans to anon, authenticated;
grant insert, update, delete on public.membership_plans to authenticated;

grant select on public.plan_course_access to anon, authenticated;
grant insert, delete on public.plan_course_access to authenticated;

grant select, insert, update, delete on public.coupons to authenticated;
grant select, insert, update on public.orders to authenticated;
grant select, insert on public.order_items to authenticated;
grant select, insert, update on public.payments to authenticated;
grant select, insert, update on public.subscriptions to authenticated;
grant select, insert on public.payment_events to authenticated;
