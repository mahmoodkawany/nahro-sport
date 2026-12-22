-- Codes typed or pasted on phones can carry hidden direction marks, other dash characters
-- or Arabic-Indic digits: compare letters and digits only.
create or replace function public.normalise_code(p text)
returns text language sql immutable set search_path = '' as $$
  select regexp_replace(upper(translate(coalesce(p, ''), '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', '01234567890123456789')), '[^A-Z0-9]', '', 'g');
$$;
revoke execute on function public.normalise_code(text) from public, anon, authenticated;

create or replace function public.setup_owner(p_key text, p_email text, p_password text, p_name text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_email text := lower(trim(coalesce(p_email, ''))); v_uid uuid;
begin
  lock table public.admin_users in exclusive mode;
  if exists (select 1 from public.admin_users) then raise exception 'already_setup'; end if;
  if not exists (select 1 from public.setup_key where public.normalise_code(key) = public.normalise_code(p_key)) then raise exception 'invalid_setup_key'; end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'invalid_email'; end if;
  v_uid := public._upsert_staff_account(v_email, p_password, left(trim(coalesce(p_name, '')), 80));
  insert into public.admin_users (user_id, email, display_name, role_id)
  values (v_uid, v_email, left(trim(coalesce(p_name, '')), 80), 'owner');
  delete from public.setup_key where key is not null; -- the API refuses DELETE without WHERE
  return true;
end $$;
revoke execute on function public.setup_owner(text, text, text, text) from public;
grant execute on function public.setup_owner(text, text, text, text) to anon, authenticated;

create or replace function public.join_staff(p_email text, p_code text, p_password text, p_name text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
  v_inv public.admin_invites;
  v_uid uuid;
  v_name text;
begin
  select * into v_inv from public.admin_invites where email = v_email for update;
  if not found or v_inv.expires_at < now() then raise exception 'invalid_invite'; end if;
  if v_inv.attempts >= 5 then raise exception 'invite_locked'; end if;
  if v_inv.code <> public.normalise_code(p_code) then
    update public.admin_invites set attempts = attempts + 1 where email = v_email;
    return 'wrong_code';
  end if;
  v_name := coalesce(nullif(left(trim(coalesce(p_name, '')), 80), ''), v_inv.display_name);
  v_uid := public._upsert_staff_account(v_email, p_password, v_name);
  insert into public.admin_users (user_id, email, display_name, role_id)
  values (v_uid, v_email, v_name, v_inv.role_id)
  on conflict (user_id) do update
    set is_active = true,
        display_name = excluded.display_name,
        role_id = case when v_inv.kind = 'invite' then excluded.role_id else public.admin_users.role_id end;
  delete from public.admin_invites where email = v_email;
  return 'ok';
end $$;
revoke execute on function public.join_staff(text, text, text, text) from public;
grant execute on function public.join_staff(text, text, text, text) to anon, authenticated;
