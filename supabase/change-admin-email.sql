-- STAR1 KANNADA: CHANGE THE ADMIN SIGN-IN EMAIL
-- Run in Supabase → SQL Editor (as the project owner).
--
-- 1. Click Run. You should see:  NOTICE: Admin email changed from ... to ...
-- 2. Sign out of the admin panel and sign in with the NEW email (same password).
--
-- old_email can stay empty: the script then finds your admin account automatically
-- (it only does this when there is exactly ONE admin account).
-- The password and admin role are kept. Nothing on the public website changes.

do $$
declare
  old_email text := lower(trim(''));                     -- optional: current sign-in email ('' = find the admin automatically)
  new_email text := lower(trim('admin@starone.com'));    -- <-- new sign-in email
  uid uuid;
  admins int;
begin
  if new_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'New email "%" does not look valid.', new_email;
  end if;

  if old_email = '' then
    select count(*) into admins from auth.users where raw_app_meta_data->>'role' = 'admin';
    if admins = 0 then
      raise exception 'No admin account found. Run the list query at the bottom and put the current email in old_email.';
    elsif admins > 1 then
      raise exception 'There are % admin accounts. Run the list query at the bottom and put the one to change in old_email.', admins;
    end if;
    select id, lower(email) into uid, old_email from auth.users where raw_app_meta_data->>'role' = 'admin';
  else
    select id into uid from auth.users where lower(email) = old_email;
  end if;
  if uid is null then
    raise exception 'No user found with email "%". Check the spelling (see the list query at the bottom).', old_email;
  end if;
  if old_email = new_email then
    raise notice 'The admin email is already %. Nothing to change.', new_email;
    return;
  end if;

  if exists (select 1 from auth.users where lower(email) = new_email and id <> uid) then
    raise exception 'Another account already uses "%".', new_email;
  end if;

  -- Sign-in email (marked confirmed so no verification email is needed).
  update auth.users
     set email = new_email,
         email_confirmed_at = coalesce(email_confirmed_at, now()),
         email_change = '',
         email_change_token_new = '',
         email_change_token_current = '',
         email_change_confirm_status = 0,
         updated_at = now()
   where id = uid;

  -- The email/password identity keeps its own copy of the email.
  update auth.identities
     set identity_data = coalesce(identity_data, '{}'::jsonb) || jsonb_build_object('email', new_email),
         provider_id = case when lower(provider_id) = old_email then new_email else provider_id end,
         updated_at = now()
   where user_id = uid and provider = 'email';

  raise notice 'Admin email changed from % to % (user id %).', old_email, new_email, uid;
end $$;

-- Check the result / list all admin accounts:
-- select id, email, email_confirmed_at, raw_app_meta_data->>'role' as role, last_sign_in_at
--   from auth.users order by created_at;
