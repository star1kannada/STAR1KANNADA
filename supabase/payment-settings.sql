-- STAR1 KANNADA: QR CODE & BANK DETAILS (managed from /admin/payments/)
-- Run this whole file once in Supabase → SQL Editor, after admin-all-in-one.sql.
-- Safe to re-run: it never overwrites details you have already saved from the admin panel.

begin;

-- 1. One-row settings table (id is always 1).
create table if not exists public.payment_settings (
  id smallint primary key default 1 check (id = 1),
  upi_id text not null,
  payee_name text not null,
  qr_url text not null default '/donations/upi-qr.png',
  qr_path text,
  bank_name text not null default '',
  account_name text not null default '',
  account_number text not null default '' check (account_number ~ '^[0-9]{0,20}$'),
  ifsc text not null default '' check (ifsc = '' or ifsc ~ '^[A-Z]{4}0[A-Z0-9]{6}$'),
  branch text not null default '',
  entry_gate_enabled boolean not null default true,
  entry_min_amount numeric(10,2) not null default 5 check (entry_min_amount between 1 and 100000),
  entry_repeat text not null default 'visit' check (entry_repeat in ('visit','daily','once')),
  updated_at timestamptz not null default now()
);

-- Added later: how often visitors see the popup (safe if the table already exists).
alter table public.payment_settings add column if not exists entry_repeat text not null default 'visit';
alter table public.payment_settings drop constraint if exists payment_settings_entry_repeat_check;
alter table public.payment_settings add constraint payment_settings_entry_repeat_check check (entry_repeat in ('visit','daily','once'));

-- 2. Starting values = the details currently shown on the website.
insert into public.payment_settings
  (id, upi_id, payee_name, qr_url, bank_name, account_name, account_number, ifsc, entry_gate_enabled, entry_min_amount)
values
  (1, '9164399231@hdfc', 'RAASAA KA AND KALA SAMSKRUTI CT', '/donations/upi-qr.png',
   'HDFC BANK', 'RAASAA KANNADA AND KALA SAMSKRUTI CHARITABLE TRUST (R)', '50200067213120', 'HDFC0002011', true, 5)
on conflict (id) do nothing;

-- 3. Security: everyone can READ (the donate page shows these publicly);
--    only accounts with the admin role can change them.
alter table public.payment_settings enable row level security;
revoke all on table public.payment_settings from anon, authenticated;
grant select on table public.payment_settings to anon, authenticated;
grant insert, update on table public.payment_settings to authenticated;
grant all on table public.payment_settings to service_role;

drop policy if exists payment_settings_read on public.payment_settings;
create policy payment_settings_read on public.payment_settings
  for select to anon, authenticated using (true);

drop policy if exists payment_settings_admin_insert on public.payment_settings;
create policy payment_settings_admin_insert on public.payment_settings
  for insert to authenticated with check ((select private.is_admin()));

drop policy if exists payment_settings_admin_update on public.payment_settings;
create policy payment_settings_admin_update on public.payment_settings
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

-- 4. Allow admins to upload the QR image into site-media/payments/.
drop policy if exists cms_media_upload on storage.objects;
create policy cms_media_upload on storage.objects for insert to authenticated with check (
  bucket_id = 'site-media' and (select private.is_admin())
  and (storage.foldername(name))[1] in ('events','banners','gallery','partners','news','payments')
);
drop policy if exists cms_media_update on storage.objects;
create policy cms_media_update on storage.objects for update to authenticated
  using (bucket_id = 'site-media' and (select private.is_admin()))
  with check (bucket_id = 'site-media' and (select private.is_admin())
    and (storage.foldername(name))[1] in ('events','banners','gallery','partners','news','payments'));

commit;

-- Check it worked:
-- select * from public.payment_settings;
