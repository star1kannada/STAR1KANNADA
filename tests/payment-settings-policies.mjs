import {PGlite} from '@electric-sql/pglite';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const db=new PGlite();
await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create schema storage;
create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text,unique(bucket_id,name));
create function storage.foldername(name text) returns text[] language sql immutable as $$select (string_to_array(name,'/'))[1:array_length(string_to_array(name,'/'),1)-1]$$;
alter table storage.objects enable row level security;grant usage on schema auth,storage to anon,authenticated;grant execute on all functions in schema auth,storage to anon,authenticated;grant select,insert,update,delete on storage.objects to anon,authenticated;`);
await db.exec(await readFile(new URL('../supabase/admin-setup.sql',import.meta.url),'utf8'));
const sql=await readFile(new URL('../supabase/payment-settings.sql',import.meta.url),'utf8');await db.exec(sql);
async function deny(q){let rejected=false;try{const r=await db.query(q);rejected=r.affectedRows===0}catch{rejected=true}assert(rejected,'Expected rejection: '+q)}
const claims=c=>db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify(c)]);
// Public can read the seeded row but cannot change it.
await db.exec('set role anon');
const row=(await db.query('select * from public.payment_settings')).rows[0];assert.equal(row.upi_id,'9164399231@hdfc');assert.equal(row.ifsc,'HDFC0002011');assert.equal(row.entry_min_amount,'5.00');assert.equal(row.entry_repeat,'visit');
await deny("update public.payment_settings set upi_id='thief@bank'");
await deny("insert into storage.objects(bucket_id,name) values('site-media','payments/qr.png')");
// Signed-in non-admin cannot change it.
await db.exec('reset role;set role authenticated');await claims({app_metadata:{}});
await deny("update public.payment_settings set upi_id='thief@bank'");
await deny("insert into storage.objects(bucket_id,name) values('site-media','payments/qr.png')");
// Admin can update and upload the QR image; invalid IFSC / second row rejected.
await claims({app_metadata:{role:'admin'}});
assert.equal((await db.query("insert into public.payment_settings(id,upi_id,payee_name) values(1,'new@okaxis','New Name') on conflict(id) do update set upi_id=excluded.upi_id,payee_name=excluded.payee_name returning id")).rows.length,1);
await db.query("insert into storage.objects(bucket_id,name) values('site-media','payments/qr.png')");
await deny("update public.payment_settings set ifsc='bad'");await deny("update public.payment_settings set entry_repeat='weekly'");
assert.equal((await db.query("update public.payment_settings set entry_repeat='daily' returning id")).rows.length,1);
await deny("insert into public.payment_settings(id,upi_id,payee_name) values(2,'a@b','x')");
// Re-running the file keeps admin edits.
await db.exec('reset role');await db.exec(sql);
assert.equal((await db.query('select upi_id from public.payment_settings')).rows[0].upi_id,'new@okaxis');
console.log('payment settings policies ok');
