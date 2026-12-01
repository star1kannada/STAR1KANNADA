-- STAR1 KANNADA: RESET THE ADMIN PASSWORD (when you cannot sign in)
-- Run in Supabase → SQL Editor (as the project owner).
--
-- 1. Put the admin email and the NEW password on the two lines marked <-- EDIT.
-- 2. Click Run. You should see:  NOTICE: Password reset for ...
-- 3. Sign in at /admin/login/ with that email and password.
-- 4. Put the placeholder back before saving/committing this file — never commit a real password.
--
-- Also confirms the email and makes sure the account has the admin role.

do $$
declare
  admin_email  text := lower(trim('admin@starone.com'));   -- <-- EDIT: admin sign-in email
  new_password text := 'NEW_PASSWORD_HERE';                -- <-- EDIT: new password (10+ chars, letter, number, symbol)
  uid uuid;
begin
  if new_password = 'NEW_PASSWORD_HERE' or length(new_password) < 10 then
    raise exception 'Set new_password to your new password (at least 10 characters) before running.';
  end if;

  select id into uid from auth.users where lower(email) = admin_email;
  if uid is null then
    raise exception 'No user with email "%". Run the list query at the bottom to see the real email.', admin_email;
  end if;

  update auth.users
     set encrypted_password = extensions.crypt(new_password, extensions.gen_salt('bf')),
         email_confirmed_at = coalesce(email_confirmed_at, now()),
         raw_app_meta_data  = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb,
         banned_until = null,
         updated_at = now()
   where id = uid;

  raise notice 'Password reset for % (user id %). Sign in at /admin/login/.', admin_email, uid;
end $$;

-- See which accounts exist (use this if the email is not found):
-- select id, email, email_confirmed_at, raw_app_meta_data->>'role' as role, last_sign_in_at
--   from auth.users order by created_at;
