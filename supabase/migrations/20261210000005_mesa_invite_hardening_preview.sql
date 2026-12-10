-- Código más largo (10 caracteres hex ≈ 40 bits) para que no se pueda adivinar.
create or replace function mesa.create_invite(p_role text default 'editor', p_reciprocal boolean default false)
returns text language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); c text;
begin
  if me is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  if p_role not in ('editor','viewer') then raise exception 'invalid role' using errcode = '22023'; end if;
  c := 'MESA-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
  insert into mesa.invites (code, owner_id, role, reciprocal) values (c, me, p_role, p_reciprocal);
  return c;
end $$;

-- Vista previa de una invitación vigente: quién invita, rol y tamaño de su colección.
create or replace function mesa.invite_preview(p_code text)
returns table (owner_name text, role text, restaurants integer, reciprocal boolean)
language sql stable security definer set search_path = '' as $$
  select coalesce(nullif(p.display_name, ''), 'Alguien'), i.role,
         (select count(*)::int from mesa.restaurants r where r.owner_id = i.owner_id),
         i.reciprocal
  from mesa.invites i left join mesa.profiles p on p.id = i.owner_id
  where i.code = upper(trim(p_code)) and i.used_by is null and i.expires_at > now()
$$;
revoke all on function mesa.invite_preview(text) from public, anon;
grant execute on function mesa.invite_preview(text) to authenticated;
