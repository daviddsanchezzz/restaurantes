-- Importación masiva (p. ej. desde Apple Notes). Corre como el usuario: respeta RLS.
create or replace function mesa.import_restaurants(p_items jsonb)
returns integer language plpgsql set search_path = '' as $$
declare n integer;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'p_items must be a json array' using errcode = '22023';
  end if;
  if jsonb_array_length(p_items) > 500 then
    raise exception 'too many items (max 500)' using errcode = '22023';
  end if;

  with src as (
    select nullif(trim(x->>'name'), '')     as name,
           nullif(trim(x->>'city'), '')     as city,
           nullif(trim(x->>'cuisine'), '')  as cuisine,
           nullif(trim(x->>'notes'), '')    as notes,
           nullif(trim(x->>'maps_url'), '') as maps_url,
           nullif(trim(x->>'source'), '')   as source
    from jsonb_array_elements(p_items) x
  ), uniq as (
    select distinct on (lower(name), coalesce(lower(city), '')) *
    from src where name is not null
    order by lower(name), coalesce(lower(city), '')
  ), ins as (
    insert into mesa.restaurants (name, city, cuisine, notes, maps_url, source)
    select u.name, u.city, u.cuisine, u.notes, u.maps_url, coalesce(u.source, 'importado')
    from uniq u
    where not exists (
      select 1 from mesa.restaurants r
      where r.owner_id = (select auth.uid())
        and lower(r.name) = lower(u.name)
        and coalesce(lower(r.city), '') = coalesce(lower(u.city), '')
    )
    returning 1
  )
  select count(*) into n from ins;
  return n;
end $$;

-- Borrado de cuenta: elimina el usuario y, en cascada, todo lo suyo en mesa.
-- (Las fotos del Storage las borra antes la app a través de la API de Storage.)
create or replace function mesa.delete_account()
returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid());
begin
  if me is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  delete from auth.users where id = me;
end $$;

revoke all on function mesa.import_restaurants(jsonb), mesa.delete_account() from public, anon;
grant execute on function mesa.import_restaurants(jsonb), mesa.delete_account() to authenticated;
