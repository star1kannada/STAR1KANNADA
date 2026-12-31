-- STAR1 KANNADA: ADD THE NEWS SECTION
-- Run this whole file once in the Supabase SQL Editor of an existing project.
-- Requires the earlier admin setup (admin-all-in-one.sql). Safe to run again; existing content is kept.
begin;
create table if not exists public.news (
 id uuid primary key default gen_random_uuid(), slug text not null unique,
 title_en text not null default '', title_kn text not null default '',
 summary_en text not null default '', summary_kn text not null default '',
 body_en text not null default '', body_kn text not null default '',
 category_label_en text not null default '', category_label_kn text not null default '',
 image_url text not null, image_path text, published_at timestamptz not null default now(),
 sort_order integer not null default 0, is_published boolean not null default false,
 created_at timestamptz not null default now(),
 check(title_en<>'' or title_kn<>'')
);
-- Story page details: reporter and photo caption. Adds them to an existing news table too.
alter table public.news add column if not exists author_en text not null default '';
alter table public.news add column if not exists author_kn text not null default '';
alter table public.news add column if not exists author_bio_en text not null default '';
alter table public.news add column if not exists author_bio_kn text not null default '';
alter table public.news add column if not exists caption_en text not null default '';
alter table public.news add column if not exists caption_kn text not null default '';

alter table public.news enable row level security;
revoke all on table public.news from anon,authenticated;
grant select on table public.news to anon,authenticated;
grant insert,update,delete on table public.news to authenticated;
grant all on table public.news to service_role;
drop policy if exists published_read on public.news;
create policy published_read on public.news for select to anon,authenticated using(is_published=true);
drop policy if exists admin_manage on public.news;
create policy admin_manage on public.news for all to authenticated using((select private.is_admin())) with check((select private.is_admin()));
create index if not exists news_published_order_idx on public.news(is_published,sort_order);

-- Allow admins to upload news photos into site-media/news/.
drop policy if exists cms_media_upload on storage.objects;
create policy cms_media_upload on storage.objects for insert to authenticated with check(
 bucket_id='site-media' and (select private.is_admin()) and (storage.foldername(name))[1] in ('events','banners','gallery','partners','news','payments')
);
drop policy if exists cms_media_update on storage.objects;
create policy cms_media_update on storage.objects for update to authenticated
using(bucket_id='site-media' and (select private.is_admin()))
with check(bucket_id='site-media' and (select private.is_admin()) and (storage.foldername(name))[1] in ('events','banners','gallery','partners','news','payments'));
commit;
