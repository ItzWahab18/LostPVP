-- LOSTPVP store schema. Paste into Supabase > SQL Editor and click Run. Safe to re-run.
-- Every table has RLS on and NO policies: browsers (anon / logged-in keys) can read and write
-- nothing directly. All access goes through the Next.js server using the service role key.

create table if not exists admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists categories (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  description text not null default '',
  icon text not null default 'package',
  position int not null default 0,
  visible boolean not null default true
);

create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  tebex_id bigint unique not null,
  tebex_name text not null,
  category_id uuid references categories(id) on delete set null,
  published boolean not null default false,
  featured boolean not null default false,
  gift_card boolean not null default false,
  ends_at timestamptz,
  perks text[] not null default '{}',
  position int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  player text,
  edition text check (edition in ('java','bedrock')),
  basket_ident text,
  transaction_id text unique,
  status text not null default 'pending'
    check (status in ('pending','paid','declined','disputed','refunded','chargeback')),
  amount numeric(12,2),
  currency text,
  email text,
  payment_method text,
  items jsonb not null default '[]',
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index if not exists orders_user on orders(user_id);
create index if not exists orders_email on orders(lower(email));
create index if not exists orders_status on orders(status, paid_at desc);

create table if not exists webhook_events (
  id text primary key,
  type text not null,
  transaction_id text,
  received_at timestamptz not null default now()
);

create table if not exists tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  email text not null,
  topic text not null check (topic in ('delivery','payment','refund','other')),
  subject text not null check (char_length(subject) between 3 and 140),
  transaction_id text,
  status text not null default 'open' check (status in ('open','answered','closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists ticket_messages (
  id bigint generated always as identity primary key,
  ticket_id uuid not null references tickets(id) on delete cascade,
  from_staff boolean not null,
  body text not null check (char_length(body) between 1 and 5000),
  created_at timestamptz not null default now()
);

create table if not exists settings (
  id int primary key default 1 check (id = 1),
  data jsonb not null default '{}'
);
insert into settings (id) values (1) on conflict do nothing;

create table if not exists admin_log (
  id bigint generated always as identity primary key,
  actor text not null,
  action text not null,
  detail text not null default '',
  ok boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists rate_limits (
  key text primary key,
  hits int not null,
  resets_at timestamptz not null
);

alter table admins enable row level security;
alter table categories enable row level security;
alter table products enable row level security;
alter table orders enable row level security;
alter table webhook_events enable row level security;
alter table tickets enable row level security;
alter table ticket_messages enable row level security;
alter table settings enable row level security;
alter table admin_log enable row level security;
alter table rate_limits enable row level security;

insert into categories (slug, name, description, icon, position) values
  ('ranks',     'Ranks',                 'VIP, MVP, Elite, Legend and custom ranks', 'crown', 10),
  ('crates',    'Crates and keys',       'Crates, keys and mystery rewards',         'key', 20),
  ('currency',  'Coins, gems and tokens','In-game currency',                         'coins', 30),
  ('kits',      'Kits',                  'Survival, Lifesteal and PvP kits',         'backpack', 40),
  ('gear',      'Weapons and armor',     'Exclusive weapons and armor',              'swords', 50),
  ('pets',      'Pets and cosmetics',    'Pets, cosmetics and companions',           'paw', 60),
  ('effects',   'Effects and emotes',    'Kill effects, trails and emotes',          'sparkles', 70),
  ('bundles',   'Bundles and gift cards','Bundles and store gift cards',             'gift', 80),
  ('seasonal',  'Seasonal offers',       'Offers that come and go with the season',  'snowflake', 90)
on conflict (slug) do nothing;

-- Atomic fixed-window rate limiter. Returns true while under the limit.
create or replace function hit_rate_limit(p_key text, p_max int, p_seconds int)
returns boolean language plpgsql as $$
declare n int;
begin
  insert into rate_limits as r (key, hits, resets_at)
  values (p_key, 1, now() + make_interval(secs => p_seconds))
  on conflict (key) do update set
    hits = case when r.resets_at < now() then 1 else r.hits + 1 end,
    resets_at = case when r.resets_at < now() then excluded.resets_at else r.resets_at end
  returning hits into n;
  return n <= p_max;
end $$;

-- Applies one verified Tebex payment webhook, atomically and idempotently.
-- Returns 'duplicate', 'newly_paid' or 'ok'. Safe against retries and out-of-order delivery.
create or replace function apply_payment_event(
  p_event_id text, p_type text, p_txn text, p_order_id uuid,
  p_amount numeric, p_currency text, p_email text, p_player text,
  p_method text, p_items jsonb
) returns text language plpgsql as $$
declare o orders%rowtype; next_status text;
begin
  insert into webhook_events (id, type, transaction_id) values (p_event_id, p_type, p_txn)
  on conflict do nothing;
  if not found then return 'duplicate'; end if;

  perform pg_advisory_xact_lock(hashtext(p_txn));

  select * into o from orders where transaction_id = p_txn for update;
  if not found and p_order_id is not null then
    select * into o from orders
      where id = p_order_id and (transaction_id is null or status in ('pending','declined'))
      for update;
  end if;
  if o.id is null then
    insert into orders (player) values (p_player) returning * into o;
  end if;

  next_status := case p_type
    when 'payment.completed'      then case when o.status in ('pending','declined') then 'paid' end
    when 'payment.declined'       then case when o.status = 'pending' then 'declined' end
    when 'payment.refunded'       then 'refunded'
    when 'payment.dispute.opened' then case when o.status in ('pending','paid','declined') then 'disputed' end
    when 'payment.dispute.won'    then case when o.status in ('pending','disputed') then 'paid' end
    when 'payment.dispute.lost'   then case when o.status <> 'refunded' then 'chargeback' end
  end;

  update orders set
    transaction_id = p_txn,
    status = coalesce(next_status, o.status),
    amount = coalesce(p_amount, amount),
    currency = coalesce(p_currency, currency),
    email = coalesce(p_email, email),
    player = coalesce(p_player, player),
    payment_method = coalesce(p_method, payment_method),
    items = case when jsonb_array_length(coalesce(p_items, '[]')) > 0 then p_items else items end,
    paid_at = case when next_status = 'paid' then coalesce(paid_at, now()) else paid_at end
  where id = o.id;

  if next_status = 'paid' and p_type = 'payment.completed' then return 'newly_paid'; end if;
  return 'ok';
end $$;

-- Admin dashboard numbers.
create or replace function sales_by_day(p_days int)
returns table(day date, revenue numeric, orders bigint) language sql stable as $$
  select d::date, coalesce(sum(o.amount), 0), count(o.id)
  from generate_series((now() at time zone 'Asia/Kolkata')::date - (p_days - 1),
                       (now() at time zone 'Asia/Kolkata')::date, interval '1 day') d
  left join orders o on o.status = 'paid' and o.currency = 'INR'
    and (o.paid_at at time zone 'Asia/Kolkata')::date = d::date
  group by 1 order by 1
$$;

create or replace function best_sellers(p_limit int)
returns table(tebex_id bigint, sold bigint) language sql stable as $$
  select (i->>'id')::bigint, sum(coalesce((i->>'quantity')::int, 1))
  from orders, jsonb_array_elements(items) i
  where status = 'paid' and paid_at > now() - interval '90 days' and i->>'id' ~ '^\d+$'
  group by 1 order by 2 desc limit p_limit
$$;

-- Functions are for the server only.
revoke execute on function hit_rate_limit(text,int,int) from public, anon, authenticated;
revoke execute on function apply_payment_event(text,text,text,uuid,numeric,text,text,text,text,jsonb) from public, anon, authenticated;
revoke execute on function sales_by_day(int) from public, anon, authenticated;
revoke execute on function best_sellers(int) from public, anon, authenticated;
grant execute on function hit_rate_limit(text,int,int) to service_role;
grant execute on function apply_payment_event(text,text,text,uuid,numeric,text,text,text,text,jsonb) to service_role;
grant execute on function sales_by_day(int) to service_role;
grant execute on function best_sellers(int) to service_role;
