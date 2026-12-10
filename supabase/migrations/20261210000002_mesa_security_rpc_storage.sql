-- Mesa: helpers de acceso, RLS, permisos, vista, invitaciones y Storage.
create or replace function mesa.can_view(p_owner uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_owner = (select auth.uid())
      or exists (select 1 from mesa.shares s where s.owner_id = p_owner and s.member_id = (select auth.uid()))
$$;

create or replace function mesa.can_edit(p_owner uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_owner = (select auth.uid())
      or exists (select 1 from mesa.shares s where s.owner_id = p_owner and s.member_id = (select auth.uid()) and s.role = 'editor')
$$;

create or replace function mesa.restaurant_owner(p_id uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select owner_id from mesa.restaurants where id = p_id
$$;

create or replace function mesa.visit_owner(p_id uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select r.owner_id from mesa.visits v join mesa.restaurants r on r.id = v.restaurant_id where v.id = p_id
$$;

revoke all on function mesa.can_view(uuid), mesa.can_edit(uuid), mesa.restaurant_owner(uuid), mesa.visit_owner(uuid) from public, anon;
grant execute on function mesa.can_view(uuid), mesa.can_edit(uuid), mesa.restaurant_owner(uuid), mesa.visit_owner(uuid) to authenticated;

alter table mesa.profiles enable row level security;
alter table mesa.restaurants enable row level security;
alter table mesa.visits enable row level security;
alter table mesa.ratings enable row level security;
alter table mesa.visit_photos enable row level security;
alter table mesa.shares enable row level security;
alter table mesa.invites enable row level security;

create policy profiles_select on mesa.profiles for select to authenticated using (
  id = (select auth.uid())
  or exists (select 1 from mesa.shares s where (s.owner_id = profiles.id and s.member_id = (select auth.uid())) or (s.member_id = profiles.id and s.owner_id = (select auth.uid())))
);
create policy profiles_insert on mesa.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy profiles_update on mesa.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy restaurants_select on mesa.restaurants for select to authenticated using (mesa.can_view(owner_id));
create policy restaurants_insert on mesa.restaurants for insert to authenticated with check (mesa.can_edit(owner_id) and created_by = (select auth.uid()));
create policy restaurants_update on mesa.restaurants for update to authenticated using (mesa.can_edit(owner_id)) with check (mesa.can_edit(owner_id));
create policy restaurants_delete on mesa.restaurants for delete to authenticated using (owner_id = (select auth.uid()));

create policy visits_select on mesa.visits for select to authenticated using (mesa.can_view(mesa.restaurant_owner(restaurant_id)));
create policy visits_insert on mesa.visits for insert to authenticated with check (mesa.can_edit(mesa.restaurant_owner(restaurant_id)) and created_by = (select auth.uid()));
create policy visits_update on mesa.visits for update to authenticated using (mesa.can_edit(mesa.restaurant_owner(restaurant_id))) with check (mesa.can_edit(mesa.restaurant_owner(restaurant_id)));
create policy visits_delete on mesa.visits for delete to authenticated using (mesa.can_edit(mesa.restaurant_owner(restaurant_id)));

create policy ratings_select on mesa.ratings for select to authenticated using (mesa.can_view(mesa.visit_owner(visit_id)));
create policy ratings_insert on mesa.ratings for insert to authenticated with check (user_id = (select auth.uid()) and mesa.can_edit(mesa.visit_owner(visit_id)));
create policy ratings_update on mesa.ratings for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and mesa.can_edit(mesa.visit_owner(visit_id)));
create policy ratings_delete on mesa.ratings for delete to authenticated using (user_id = (select auth.uid()));

create policy photos_select on mesa.visit_photos for select to authenticated using (mesa.can_view(mesa.visit_owner(visit_id)));
create policy photos_insert on mesa.visit_photos for insert to authenticated with check (mesa.can_edit(mesa.visit_owner(visit_id)) and created_by = (select auth.uid()));
create policy photos_delete on mesa.visit_photos for delete to authenticated using (mesa.can_edit(mesa.visit_owner(visit_id)));

create policy shares_select on mesa.shares for select to authenticated using (owner_id = (select auth.uid()) or member_id = (select auth.uid()));
create policy shares_update on mesa.shares for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy shares_delete on mesa.shares for delete to authenticated using (owner_id = (select auth.uid()) or member_id = (select auth.uid()));

create policy invites_select on mesa.invites for select to authenticated using (owner_id = (select auth.uid()));
create policy invites_insert on mesa.invites for insert to authenticated with check (owner_id = (select auth.uid()));
create policy invites_delete on mesa.invites for delete to authenticated using (owner_id = (select auth.uid()));

grant usage on schema mesa to authenticated;
grant select, insert, update on mesa.profiles to authenticated;
grant select, insert, update, delete on mesa.restaurants, mesa.visits, mesa.ratings to authenticated;
grant select, insert, delete on mesa.visit_photos to authenticated;
grant select, update, delete on mesa.shares to authenticated;
grant select, insert, delete on mesa.invites to authenticated;

create view mesa.restaurants_overview with (security_invoker = true) as
select r.*, s.avg_score, s.visits_count, s.last_visit
from mesa.restaurants r
left join lateral (
  select round(avg(rt.score), 1) as avg_score, count(distinct v.id) as visits_count, max(v.visited_on) as last_visit
  from mesa.visits v left join mesa.ratings rt on rt.visit_id = v.id
  where v.restaurant_id = r.id
) s on true;
grant select on mesa.restaurants_overview to authenticated;

create or replace function mesa.create_invite(p_role text default 'editor', p_reciprocal boolean default false)
returns text language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); c text;
begin
  if me is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  if p_role not in ('editor','viewer') then raise exception 'invalid role' using errcode = '22023'; end if;
  c := 'MESA-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
  insert into mesa.invites (code, owner_id, role, reciprocal) values (c, me, p_role, p_reciprocal);
  return c;
end $$;

create or replace function mesa.accept_invite(p_code text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); inv mesa.invites;
begin
  if me is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  select * into inv from mesa.invites where code = upper(trim(p_code)) and used_by is null and expires_at > now() for update;
  if not found then raise exception 'invalid_or_expired_invite' using errcode = 'P0002'; end if;
  if inv.owner_id = me then raise exception 'own_invite' using errcode = 'P0001'; end if;
  insert into mesa.shares (owner_id, member_id, role) values (inv.owner_id, me, inv.role)
    on conflict (owner_id, member_id) do update set role = excluded.role;
  if inv.reciprocal then
    insert into mesa.shares (owner_id, member_id, role) values (me, inv.owner_id, inv.role)
      on conflict (owner_id, member_id) do update set role = excluded.role;
  end if;
  update mesa.invites set used_by = me, used_at = now() where code = inv.code;
  return inv.owner_id;
end $$;

revoke all on function mesa.create_invite(text, boolean), mesa.accept_invite(text) from public, anon;
grant execute on function mesa.create_invite(text, boolean), mesa.accept_invite(text) to authenticated;

-- Fotos: bucket privado, ruta {owner_id}/{restaurant_id}/{archivo}
insert into storage.buckets (id, name, public) values ('mesa-photos', 'mesa-photos', false) on conflict (id) do nothing;

create policy mesa_photos_select on storage.objects for select to authenticated using (
  bucket_id = 'mesa-photos' and (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$' and mesa.can_view(((storage.foldername(name))[1])::uuid));
create policy mesa_photos_insert on storage.objects for insert to authenticated with check (
  bucket_id = 'mesa-photos' and (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$' and mesa.can_edit(((storage.foldername(name))[1])::uuid));
create policy mesa_photos_delete on storage.objects for delete to authenticated using (
  bucket_id = 'mesa-photos' and (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$' and mesa.can_edit(((storage.foldername(name))[1])::uuid));
