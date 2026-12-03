// supabase/tests/rls.test.mjs
// Runs the migration in an in-memory Postgres (PGlite) with Supabase auth stubs and checks
// RLS isolation, RPC validation and the XP anti-cheat cap. Run: npm run test:db
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
const db = new PGlite();
const q = (s, p) => db.query(s, p);
const ex = (s) => db.exec(s);
// Supabase stubs
await ex(`
create role anon nologin; create role authenticated nologin;
create schema auth;
create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
`);
await ex(readFileSync(new URL('../migrations/20261203000000_core.sql', import.meta.url),'utf8'));
await ex(`grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;`);
const A='11111111-1111-1111-1111-111111111111', B='22222222-2222-2222-2222-222222222222';
await ex(`insert into auth.users values ('${A}','a@x.com'),('${B}','b@x.com')`);
let pass=0, fail=0;
const check=(name, cond)=>{ if(cond){pass++;console.log('PASS',name)} else {fail++;console.log('FAIL',name)} };
async function as(role, uid, fn){ await ex(`reset role; select set_config('request.jwt.claim.sub','${uid??''}',false); set role ${role};`); try { return await fn(); } finally { await ex('reset role'); } }
async function expectErr(fn, re){ try{ await fn(); return false;}catch(e){ return re.test(e.message);} }

// A creates community
const c = await as('authenticated', A, ()=>q(`select * from create_community('Sakarya Yazılım','sakarya-yazilim','desc')`));
check('A creates community', c.rows[0].slug==='sakarya-yazilim');
const cid=c.rows[0].id;
check('limit 1 community', await as('authenticated',A,()=>expectErr(()=>q(`select create_community('İkinci','ikinci-top',null)`),/community_limit_reached/)));
check('anon cannot create', await as('anon',null,()=>expectErr(()=>q(`select create_community('X','xxx-y',null)`),/permission denied/)));
check('bad slug rejected', await as('authenticated',B,()=>expectErr(()=>q(`select create_community('Bad','-bad',null)`),/check constraint/)));
check('duplicate slug 23505', await as('authenticated',B,()=>expectErr(()=>q(`select create_community('Dup','sakarya-yazilim',null)`),/duplicate key/)));
// owner membership
const mem = await as('authenticated',A,()=>q(`select role from community_members where community_id=$1`,[cid]));
check('owner membership', mem.rows[0]?.role==='owner');
// direct insert into communities blocked
check('direct community insert blocked', await as('authenticated',B,()=>expectErr(()=>q(`insert into communities(owner_id,slug,name) values ('${B}','bbb-c','Bbb')`),/row-level security/)));
// anon join
const j = await as('anon',null,()=>q(`select submit_join_request('sakarya-yazilim','Ayşe Kaya','Ayse@x.com',null,true) r`));
check('anon join ok', j.rows[0].r===true);
const j2 = await as('anon',null,()=>q(`select submit_join_request('sakarya-yazilim','Ayşe Kaya','ayse@x.com',null,true) r`));
check('duplicate join silently ok', j2.rows[0].r===true);
check('join without consent fails', await as('anon',null,()=>expectErr(()=>q(`select submit_join_request('sakarya-yazilim','Ali','ali@x.com',null,false)`),/consent_required/)));
check('join bad email fails', await as('anon',null,()=>expectErr(()=>q(`select submit_join_request('sakarya-yazilim','Ali','ali-at-x',null,true)`),/invalid_email/)));
// anon cannot read contacts / public communities readable
const anonContacts = await as('anon',null,()=>q(`select count(*)::int n from contacts`));
check('anon sees 0 contacts', anonContacts.rows[0].n===0);
const anonComm = await as('anon',null,()=>q(`select count(*)::int n from communities`));
check('anon reads public community', anonComm.rows[0].n===1);
// A sees 1 contact, B sees none
const aC = await as('authenticated',A,()=>q(`select id, email, stage from contacts`));
check('A sees 1 contact (dedup, lowercased)', aC.rows.length===1 && aC.rows[0].email==='ayse@x.com');
const bC = await as('authenticated',B,()=>q(`select count(*)::int n from contacts`));
check('B isolated from A contacts', bC.rows[0].n===0);
check('B cannot insert into A community', await as('authenticated',B,()=>expectErr(()=>q(`insert into contacts(community_id, full_name) values ($1,'Hack')`,[cid]),/row-level security/)));
const bUpd = await as('authenticated',B,()=>q(`update contacts set stage='team' where community_id=$1`,[cid]));
check('B update affects 0 rows', bUpd.affectedRows===0);
// XP
const contactId=aC.rows[0].id;
await as('authenticated',A,()=>q(`update contacts set stage='member' where id=$1`,[contactId]));
await as('authenticated',A,()=>q(`update contacts set stage='lead' where id=$1`,[contactId])); // backward: no xp
const xp = await as('authenticated',A,()=>q(`select community_xp($1) x`,[cid]));
// 50 created + 5 join(owner credited) + 10 advance = 65
check('XP = 65', xp.rows[0].x===65);
check('xp direct insert blocked', await as('authenticated',A,()=>expectErr(()=>q(`insert into xp_events(community_id,user_id,action,points) values ($1,'${A}','hack',500)`,[cid]),/row-level security|permission/)));
check('award_xp not callable', await as('authenticated',A,()=>expectErr(()=>q(`select award_xp($1,'${A}','hack',500)`,[cid]),/permission denied/)));
// cap: 25 forward moves via toggling
for(let i=0;i<25;i++){ await as('authenticated',A,()=>q(`update contacts set stage='lead' where id=$1`,[contactId])); await as('authenticated',A,()=>q(`update contacts set stage='member' where id=$1`,[contactId])); }
const xp2 = await as('authenticated',A,()=>q(`select count(*)::int n from xp_events where action='stage_advanced'`));
check('stage_advanced capped at 20/day', xp2.rows[0].n===20);
// owner cannot be demoted / members policies
check('admin cannot change owner row', (await as('authenticated',A,()=>q(`update community_members set role='member' where community_id=$1 and user_id='${A}'`,[cid]))).affectedRows===0);
await as('authenticated',A,()=>q(`insert into community_members(community_id,user_id,role) values ($1,'${B}','member')`,[cid]));
const bSeesComm = await as('authenticated',B,()=>q(`select count(*)::int n from contacts`));
check('plain member still cannot read contacts', bSeesComm.rows[0].n===0);
check('cannot insert second owner', await as('authenticated',A,()=>expectErr(()=>q(`insert into community_members(community_id,user_id,role) values ($1,'${B}','owner') on conflict do nothing`,[cid]),/row-level security/)));
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail?1:0);
