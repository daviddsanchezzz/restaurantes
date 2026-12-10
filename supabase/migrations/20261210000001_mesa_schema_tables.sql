-- Mesa: esquema, tablas, índices y triggers.
create extension if not exists pg_trgm with schema extensions;
create extension if not exists unaccent with schema extensions;

create schema if not exists mesa;

create or replace function mesa.f_unaccent(t text)
returns text language sql immutable parallel safe set search_path = ''
as $$ select extensions.unaccent('extensions.unaccent'::regdictionary, t) $$;

create table mesa.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  avatar_url text,
  created_at timestamptz not null default now()
);

create table mesa.restaurants (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  name text not null check (length(trim(name)) > 0),
  city text, country text, address text,
  lat double precision check (lat between -90 and 90),
  lng double precision check (lng between -180 and 180),
  maps_url text, website text, phone text,
  cuisine text,
  tags text[] not null default '{}',
  price smallint check (price between 1 and 4),
  notes text, source text,
  status text not null default 'pendiente' check (status in ('pendiente','visitado','descartado')),
  search text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table mesa.visits (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references mesa.restaurants(id) on delete cascade,
  visited_on date not null default current_date,
  comment text,
  dishes text[] not null default '{}',
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table mesa.ratings (
  id uuid primary key default gen_random_uuid(),
  visit_id uuid not null references mesa.visits(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  score numeric(2,1) not null check (score between 0.5 and 5 and score * 2 = round(score * 2)),
  food smallint check (food between 1 and 5),
  ambience smallint check (ambience between 1 and 5),
  price_value smallint check (price_value between 1 and 5),
  created_at timestamptz not null default now(),
  unique (visit_id, user_id)
);

create table mesa.visit_photos (
  id uuid primary key default gen_random_uuid(),
  visit_id uuid not null references mesa.visits(id) on delete cascade,
  path text not null,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table mesa.shares (
  owner_id uuid not null references auth.users(id) on delete cascade,
  member_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('editor','viewer')),
  created_at timestamptz not null default now(),
  primary key (owner_id, member_id),
  check (owner_id <> member_id)
);

create table mesa.invites (
  code text primary key,
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  role text not null check (role in ('editor','viewer')),
  reciprocal boolean not null default false,
  expires_at timestamptz not null default now() + interval '7 days',
  used_by uuid references auth.users(id) on delete set null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create index restaurants_owner_city_idx on mesa.restaurants (owner_id, city);
create index restaurants_owner_status_idx on mesa.restaurants (owner_id, status);
create index restaurants_search_trgm_idx on mesa.restaurants using gin (search extensions.gin_trgm_ops);
create index visits_restaurant_idx on mesa.visits (restaurant_id);
create index ratings_visit_idx on mesa.ratings (visit_id);
create index ratings_user_idx on mesa.ratings (user_id);
create index visit_photos_visit_idx on mesa.visit_photos (visit_id);
create index shares_member_idx on mesa.shares (member_id);
create index invites_owner_idx on mesa.invites (owner_id);

create or replace function mesa.restaurants_before_write()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.search := mesa.f_unaccent(lower(concat_ws(' ', new.name, new.city, new.country, new.cuisine, array_to_string(new.tags, ' '), new.address)));
  new.updated_at := now();
  return new;
end $$;

create trigger restaurants_before_write
before insert or update on mesa.restaurants
for each row execute function mesa.restaurants_before_write();

create or replace function mesa.visits_after_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update mesa.restaurants set status = 'visitado' where id = new.restaurant_id and status <> 'visitado';
  return new;
end $$;

create trigger visits_after_insert
after insert on mesa.visits
for each row execute function mesa.visits_after_insert();

create or replace function mesa.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into mesa.profiles (id, display_name)
  values (new.id, coalesce(nullif(new.raw_user_meta_data->>'name',''), split_part(coalesce(new.email,''), '@', 1)))
  on conflict (id) do nothing;
  return new;
end $$;

create trigger mesa_on_auth_user_created
after insert on auth.users
for each row execute function mesa.handle_new_user();
