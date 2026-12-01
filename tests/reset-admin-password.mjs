import {PGlite} from '@electric-sql/pglite';
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const db=new PGlite({extensions:{pgcrypto}});
await db.exec(`create schema extensions;create extension pgcrypto schema extensions;create schema auth;
create table auth.users(id uuid primary key,email text,encrypted_password text,email_confirmed_at timestamptz,raw_app_meta_data jsonb,banned_until timestamptz,updated_at timestamptz,last_sign_in_at timestamptz,created_at timestamptz default now());
insert into auth.users(id,email,encrypted_password,raw_app_meta_data) values('11111111-1111-4111-8111-111111111111','admin@starone.com','old','{"provider":"email"}');`);
const sql=await readFile(new URL('../supabase/reset-admin-password.sql',import.meta.url),'utf8');
await assert.rejects(db.exec(sql),/Set new_password/);                       // placeholder refused
await assert.rejects(db.exec(sql.replace("'admin@starone.com'","'nobody@x.com'").replace("'NEW_PASSWORD_HERE'","'Test-pass#2026'")),/No user/);
await db.exec(sql.replace("'NEW_PASSWORD_HERE'","'Test-pass#2026'"));
const u=(await db.query(`select encrypted_password,email_confirmed_at,raw_app_meta_data from auth.users`)).rows[0];
assert.match(u.encrypted_password,/^\$2[aby]\$/);                              // bcrypt, as Supabase Auth expects
assert.equal((await db.query(`select extensions.crypt('Test-pass#2026',$1)=$1 as ok`,[u.encrypted_password])).rows[0].ok,true);
assert.ok(u.email_confirmed_at);assert.equal(u.raw_app_meta_data.role,'admin');assert.equal(u.raw_app_meta_data.provider,'email');
console.log('reset-admin-password ok');
