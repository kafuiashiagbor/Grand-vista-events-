-- Grand Vista Events Centre: initial schema
-- Run this once in the Supabase SQL editor (or with `supabase db push`).
--
-- Design notes
-- * Everything is normalised: a booking points at a client and an event type,
--   and the spaces, vendors, inventory and payments for a booking live in
--   their own tables.
-- * Payment status is never typed in by hand. It is worked out from the
--   payments recorded against a booking (see the booking_overview view).
-- * Double bookings are blocked by the database itself, with an exclusion
--   constraint on booking_spaces, so two admins can never book the same space
--   for overlapping times even if they click "save" at the same moment.
-- * Only signed-in admins (rows in public.admins) can read or write anything.

create extension if not exists btree_gist with schema extensions;

-- ---------------------------------------------------------------------------
-- Admins and access control
-- ---------------------------------------------------------------------------

create table public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  full_name  text,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins a where a.user_id = auth.uid());
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- Keep updated_at fresh on any table that has it.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Lookups: spaces and event types
-- ---------------------------------------------------------------------------

create type public.space_kind as enum ('hall', 'outdoor', 'room');

create table public.spaces (
  id           uuid primary key default gen_random_uuid(),
  name         text not null unique,
  kind         public.space_kind not null,
  base_price   numeric(12, 2) check (base_price >= 0), -- GHC; null = not priced yet
  capacity     integer check (capacity > 0),            -- guests; null = not set yet
  is_active    boolean not null default true,
  notes        text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create trigger spaces_touch before update on public.spaces
  for each row execute function public.touch_updated_at();

create table public.event_types (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Directory: clients and vendors
-- ---------------------------------------------------------------------------

create table public.clients (
  id            uuid primary key default gen_random_uuid(),
  full_name     text not null,
  phone         text not null,
  email         text,
  organisation  text,
  notes         text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index clients_name_idx on public.clients (lower(full_name));
create index clients_phone_idx on public.clients (phone);
create trigger clients_touch before update on public.clients
  for each row execute function public.touch_updated_at();

create table public.vendors (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  service         text not null,  -- e.g. Catering, Decor, DJ, Photography
  contact_person  text,
  phone           text,
  email           text,
  notes           text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index vendors_name_idx on public.vendors (lower(name));
create trigger vendors_touch before update on public.vendors
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Bookings
-- ---------------------------------------------------------------------------

create type public.booking_status as enum ('tentative', 'confirmed', 'completed', 'cancelled');

create table public.bookings (
  id                uuid primary key default gen_random_uuid(),
  booking_no        bigint generated always as identity unique,
  client_id         uuid not null references public.clients (id) on delete restrict,
  event_type_id     uuid not null references public.event_types (id) on delete restrict,
  title             text,
  starts_at         timestamptz not null,
  ends_at           timestamptz not null,
  guest_count       integer check (guest_count > 0),
  total_price       numeric(12, 2) not null check (total_price >= 0),
  deposit_required  numeric(12, 2) not null default 0 check (deposit_required >= 0),
  status            public.booking_status not null default 'tentative',
  notes             text,
  google_event_id   text,
  created_by        uuid references auth.users (id) on delete set null default auth.uid(),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint bookings_time_order check (ends_at > starts_at),
  constraint bookings_deposit_le_price check (deposit_required <= total_price)
);

create index bookings_starts_at_idx on public.bookings (starts_at);
create index bookings_client_idx on public.bookings (client_id);
create trigger bookings_touch before update on public.bookings
  for each row execute function public.touch_updated_at();

-- Which spaces a booking uses. The booking's time range and whether it is
-- cancelled are copied here by triggers so the exclusion constraint can see
-- them; never set `during` or `is_blocking` yourself.
create table public.booking_spaces (
  booking_id   uuid not null references public.bookings (id) on delete cascade,
  space_id     uuid not null references public.spaces (id) on delete restrict,
  price        numeric(12, 2) check (price >= 0),
  during       tstzrange not null,
  is_blocking  boolean not null default true,
  primary key (booking_id, space_id),
  constraint booking_spaces_no_double_booking
    exclude using gist (space_id with =, during with &&) where (is_blocking)
);

create index booking_spaces_space_idx on public.booking_spaces (space_id);

create or replace function public.booking_spaces_fill_from_booking()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  b public.bookings;
begin
  select * into b from public.bookings where id = new.booking_id;
  new.during := tstzrange(b.starts_at, b.ends_at, '[)');
  new.is_blocking := b.status <> 'cancelled';
  return new;
end;
$$;

create trigger booking_spaces_fill
  before insert or update on public.booking_spaces
  for each row execute function public.booking_spaces_fill_from_booking();

create or replace function public.bookings_sync_spaces()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  update public.booking_spaces
     set during = tstzrange(new.starts_at, new.ends_at, '[)'),
         is_blocking = new.status <> 'cancelled'
   where booking_id = new.id;
  -- Re-run the inventory check (see check_inventory_available) for the new
  -- times or status by touching this booking's allocations.
  update public.booking_inventory
     set quantity = quantity
   where booking_id = new.id;
  return new;
end;
$$;

create trigger bookings_sync_spaces
  after update of starts_at, ends_at, status on public.bookings
  for each row execute function public.bookings_sync_spaces();

-- Vendors working at a booking.
create table public.booking_vendors (
  booking_id  uuid not null references public.bookings (id) on delete cascade,
  vendor_id   uuid not null references public.vendors (id) on delete restrict,
  role        text,                                   -- what they are doing at this event
  fee         numeric(12, 2) check (fee >= 0),
  primary key (booking_id, vendor_id)
);

create index booking_vendors_vendor_idx on public.booking_vendors (vendor_id);

-- Money received (or refunded) for a booking.
create type public.payment_kind as enum ('deposit', 'balance', 'other', 'refund');
create type public.payment_method as enum ('cash', 'mobile_money', 'bank_transfer', 'card', 'cheque');

create table public.payments (
  id          uuid primary key default gen_random_uuid(),
  booking_id  uuid not null references public.bookings (id) on delete cascade,
  amount      numeric(12, 2) not null check (amount > 0), -- always positive; refunds use kind = 'refund'
  kind        public.payment_kind not null default 'deposit',
  method      public.payment_method not null default 'cash',
  paid_on     date not null default current_date,
  reference   text,
  notes       text,
  created_by  uuid references auth.users (id) on delete set null default auth.uid(),
  created_at  timestamptz not null default now()
);

create index payments_booking_idx on public.payments (booking_id);
create index payments_paid_on_idx on public.payments (paid_on);

-- ---------------------------------------------------------------------------
-- Inventory
-- ---------------------------------------------------------------------------

create table public.inventory_items (
  id              uuid primary key default gen_random_uuid(),
  name            text not null unique,
  unit            text not null default 'pcs',
  total_quantity  integer not null default 0 check (total_quantity >= 0),
  notes           text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create trigger inventory_items_touch before update on public.inventory_items
  for each row execute function public.touch_updated_at();

-- Every change to stock is logged here; a trigger applies it to total_quantity.
create table public.inventory_adjustments (
  id          uuid primary key default gen_random_uuid(),
  item_id     uuid not null references public.inventory_items (id) on delete cascade,
  change      integer not null check (change <> 0),
  reason      text not null,
  created_by  uuid references auth.users (id) on delete set null default auth.uid(),
  created_at  timestamptz not null default now()
);

create index inventory_adjustments_item_idx on public.inventory_adjustments (item_id, created_at desc);

create or replace function public.apply_inventory_adjustment()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  update public.inventory_items
     set total_quantity = total_quantity + new.change
   where id = new.item_id;
  return new;
end;
$$;

create trigger inventory_adjustments_apply
  after insert on public.inventory_adjustments
  for each row execute function public.apply_inventory_adjustment();

-- Items set aside for a booking.
create table public.booking_inventory (
  booking_id  uuid not null references public.bookings (id) on delete cascade,
  item_id     uuid not null references public.inventory_items (id) on delete restrict,
  quantity    integer not null check (quantity > 0),
  primary key (booking_id, item_id)
);

create index booking_inventory_item_idx on public.booking_inventory (item_id);

-- Refuse to promise more of an item than we own across overlapping bookings.
create or replace function public.check_inventory_available()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  owned     integer;
  promised  integer;
  b         public.bookings;
  item_name text;
begin
  -- Lock the item row so two simultaneous allocations can't both pass.
  select total_quantity, name into owned, item_name
    from public.inventory_items where id = new.item_id for update;

  select * into b from public.bookings where id = new.booking_id;
  if b.status = 'cancelled' then
    return new;
  end if;

  select coalesce(sum(bi.quantity), 0) into promised
    from public.booking_inventory bi
    join public.bookings ob on ob.id = bi.booking_id
   where bi.item_id = new.item_id
     and bi.booking_id <> new.booking_id
     and ob.status <> 'cancelled'
     and tstzrange(ob.starts_at, ob.ends_at, '[)') && tstzrange(b.starts_at, b.ends_at, '[)');

  if promised + new.quantity > owned then
    raise exception 'Only % % available for this time (we own %, % already set aside for other bookings)',
      greatest(owned - promised, 0), item_name, owned, promised
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger booking_inventory_check
  before insert or update on public.booking_inventory
  for each row execute function public.check_inventory_available();

-- ---------------------------------------------------------------------------
-- Incidents
-- ---------------------------------------------------------------------------

create type public.incident_type as enum ('damage', 'injury', 'complaint');
create type public.incident_status as enum ('open', 'resolved');

create table public.incidents (
  id                 uuid primary key default gen_random_uuid(),
  type               public.incident_type not null,
  title              text not null,
  description        text,
  occurred_at        timestamptz not null default now(),
  booking_id         uuid references public.bookings (id) on delete set null,  -- optional
  space_id           uuid references public.spaces (id) on delete set null,
  inventory_item_id  uuid references public.inventory_items (id) on delete set null,
  quantity_affected  integer check (quantity_affected > 0),
  estimated_cost     numeric(12, 2) check (estimated_cost >= 0),
  reported_by        text,
  status             public.incident_status not null default 'open',
  resolution         text,
  resolved_at        timestamptz,
  created_by         uuid references auth.users (id) on delete set null default auth.uid(),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create index incidents_booking_idx on public.incidents (booking_id);
create index incidents_occurred_idx on public.incidents (occurred_at desc);
create trigger incidents_touch before update on public.incidents
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Views used by the app and reports
-- ---------------------------------------------------------------------------

create view public.booking_overview
with (security_invoker = true)
as
select
  b.id,
  b.booking_no,
  b.title,
  b.starts_at,
  b.ends_at,
  b.guest_count,
  b.total_price,
  b.deposit_required,
  b.status,
  b.notes,
  b.google_event_id,
  b.created_at,
  b.client_id,
  c.full_name   as client_name,
  c.phone       as client_phone,
  b.event_type_id,
  et.name       as event_type,
  coalesce(sp.space_names, '') as space_names,
  coalesce(pay.amount_paid, 0) as amount_paid,
  b.total_price - coalesce(pay.amount_paid, 0) as balance_due,
  case
    when coalesce(pay.amount_paid, 0) <= 0 then 'unpaid'
    when coalesce(pay.amount_paid, 0) >= b.total_price then 'paid'
    when coalesce(pay.amount_paid, 0) >= b.deposit_required and b.deposit_required > 0 then 'deposit_paid'
    else 'part_paid'
  end as payment_status
from public.bookings b
join public.clients c on c.id = b.client_id
join public.event_types et on et.id = b.event_type_id
left join lateral (
  select string_agg(s.name, ', ' order by s.name) as space_names
    from public.booking_spaces bs
    join public.spaces s on s.id = bs.space_id
   where bs.booking_id = b.id
) sp on true
left join lateral (
  select sum(case when p.kind = 'refund' then -p.amount else p.amount end) as amount_paid
    from public.payments p
   where p.booking_id = b.id
) pay on true;

-- ---------------------------------------------------------------------------
-- save_booking: create or update a booking and its spaces in one transaction
-- ---------------------------------------------------------------------------
-- Runs with the caller's permissions (security invoker), so row level
-- security still applies. If any chosen space is already taken for that time
-- the whole save is rolled back.

create or replace function public.save_booking(
  p_id                uuid,
  p_client_id         uuid,
  p_event_type_id     uuid,
  p_title             text,
  p_starts_at         timestamptz,
  p_ends_at           timestamptz,
  p_guest_count       integer,
  p_total_price       numeric,
  p_deposit_required  numeric,
  p_status            public.booking_status,
  p_notes             text,
  p_space_ids         uuid[]
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid := p_id;
begin
  if coalesce(array_length(p_space_ids, 1), 0) = 0 then
    raise exception 'Choose at least one space.' using errcode = 'P0001';
  end if;

  if v_id is null then
    insert into public.bookings (client_id, event_type_id, title, starts_at, ends_at, guest_count,
                                 total_price, deposit_required, status, notes)
    values (p_client_id, p_event_type_id, p_title, p_starts_at, p_ends_at, p_guest_count,
            p_total_price, p_deposit_required, p_status, p_notes)
    returning id into v_id;
  else
    -- Drop spaces that were unticked first, so they don't clash on the new times.
    delete from public.booking_spaces
     where booking_id = v_id and not (space_id = any (p_space_ids));

    update public.bookings
       set client_id = p_client_id,
           event_type_id = p_event_type_id,
           title = p_title,
           starts_at = p_starts_at,
           ends_at = p_ends_at,
           guest_count = p_guest_count,
           total_price = p_total_price,
           deposit_required = p_deposit_required,
           status = p_status,
           notes = p_notes
     where id = v_id;
    if not found then
      raise exception 'Booking not found.' using errcode = 'P0001';
    end if;
  end if;

  insert into public.booking_spaces (booking_id, space_id, price, during)
  select v_id, s.id, s.base_price, tstzrange(p_starts_at, p_ends_at, '[)')
    from public.spaces s
   where s.id = any (p_space_ids)
  on conflict (booking_id, space_id) do nothing;

  return v_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Row level security: only admins, for everything
-- ---------------------------------------------------------------------------

alter table public.admins enable row level security;
create policy "admins can see admins" on public.admins
  for select to authenticated using (public.is_admin());

do $$
declare
  t text;
begin
  foreach t in array array[
    'spaces', 'event_types', 'clients', 'vendors', 'bookings', 'booking_spaces',
    'booking_vendors', 'payments', 'inventory_items', 'inventory_adjustments',
    'booking_inventory', 'incidents'
  ]
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy "admins have full access" on public.%I for all to authenticated '
      'using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Starting data
-- ---------------------------------------------------------------------------

insert into public.spaces (name, kind, base_price, notes) values
  ('Indoor Hall',   'hall',    22000, null),
  ('Outdoor Space', 'outdoor', 10000, null),
  ('Dressing Room', 'room',    null,  'Pricing to be decided'),
  ('Meeting Room',  'room',    null,  'Pricing to be decided'),
  ('Kitchen',       'room',    null,  'Pricing to be decided');

insert into public.event_types (name) values
  ('Wedding'), ('Engagement'), ('Funeral'), ('Birthday'), ('Corporate'),
  ('Conference'), ('Church Programme'), ('Concert'), ('Party'), ('Other');

insert into public.inventory_items (name, unit) values
  ('Table cloths',  'pcs'),
  ('Square tables', 'pcs'),
  ('Round tables',  'pcs'),
  ('Chairs',        'pcs');
