import {PGlite} from '@electric-sql/pglite';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';

const db=new PGlite();
await db.exec(`create schema auth;
create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,email_change text,email_change_token_new text,email_change_token_current text,email_change_confirm_status smallint,updated_at timestamptz,raw_app_meta_data jsonb,last_sign_in_at timestamptz,created_at timestamptz default now());
create table auth.identities(id uuid primary key default gen_random_uuid(),user_id uuid,provider text,provider_id text,identity_data jsonb,updated_at timestamptz);
insert into auth.users(id,email,raw_app_meta_data) values('11111111-1111-4111-8111-111111111111','old@star1.test','{"role":"admin"}'),('22222222-2222-4222-8222-222222222222','taken@star1.test','{}');
insert into auth.identities(user_id,provider,provider_id,identity_data) values('11111111-1111-4111-8111-111111111111','email','11111111-1111-4111-8111-111111111111','{"email":"old@star1.test","sub":"x"}');`);
const sql=await readFile(new URL('../supabase/change-admin-email.sql',import.meta.url),'utf8');
const run=(o,n)=>db.exec(sql.replace("lower(trim(''))",`lower(trim('${o}'))`).replace("'admin@starone.com'",`'${n}'`));
await assert.rejects(run('nobody@star1.test','x@star1.test'));
await assert.rejects(run('old@star1.test','taken@star1.test'));
await assert.rejects(run('old@star1.test','not-an-email'));
await run(' OLD@star1.test ','New.Admin@star1.test');
const u=(await db.query("select * from auth.users where id='11111111-1111-4111-8111-111111111111'")).rows[0];
assert.equal(u.email,'new.admin@star1.test');assert.ok(u.email_confirmed_at);assert.equal(u.raw_app_meta_data.role,'admin');
const i=(await db.query('select * from auth.identities')).rows[0];
assert.equal(i.identity_data.email,'new.admin@star1.test');assert.equal(i.identity_data.sub,'x');assert.equal(i.provider_id,'11111111-1111-4111-8111-111111111111');
// Default file (no edits): finds the single admin automatically and sets admin@starone.com.
await db.exec(sql);
assert.equal((await db.query("select email from auth.users where id='11111111-1111-4111-8111-111111111111'")).rows[0].email,'admin@starone.com');
assert.equal((await db.query('select identity_data from auth.identities')).rows[0].identity_data.email,'admin@starone.com');
await db.exec(sql); // re-running is a no-op
// Two admins + no old_email -> refuses to guess.
await db.exec(`update auth.users set raw_app_meta_data='{"role":"admin"}' where email='taken@star1.test'`);
await assert.rejects(db.exec(sql.replace("'admin@starone.com'","'other@starone.com'")));
console.log('change-admin-email ok');
