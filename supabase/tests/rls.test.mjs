// supabase/tests/rls.test.mjs
// Runs the migration in an in-memory Postgres (PGlite) with Supabase auth stubs and checks
// RLS isolation, RPC validation and the XP anti-cheat cap. Run: npm run test:db
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
const db = new PGlite();
const q = (s, p) => db.query(s, p);
const ex = (s) => db.exec(s);
// Supabase stubs
await ex(`
create role anon nologin; create role authenticated nologin;
create schema auth;
create table auth.users (id uuid primary key, email text, email_confirmed_at timestamptz, raw_user_meta_data jsonb);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
`);
const migrationsDir = new URL('../migrations/', import.meta.url);
for (const file of readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort()) {
  await ex(readFileSync(new URL(file, migrationsDir), 'utf8'));
}
await ex(`grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;`);
const A='11111111-1111-1111-1111-111111111111', B='22222222-2222-2222-2222-222222222222';
await ex(`insert into auth.users values ('${A}','a@x.com'),('${B}','b@x.com')`);
let pass=0, fail=0;
const check=(name, cond)=>{ if(cond){pass++;console.log('PASS',name)} else {fail++;console.log('FAIL',name)} };
async function as(role, uid, fn){ await ex(`reset role; select set_config('request.jwt.claim.sub','${uid??''}',false); set role ${role};`); try { return await fn(); } finally { await ex('reset role'); } }
async function expectErr(fn, re){ try{ await fn(); return false;}catch(e){ return re.test(e.message);} }

const ROOT='99999999-9999-9999-9999-999999999999';
await ex(`insert into auth.users (id,email,email_confirmed_at) values ('${ROOT}','root@x.com',now()) ; insert into platform_admins(user_id) values ('${ROOT}') on conflict do nothing`);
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
// ---------------- Approval (migration 7) ----------------
check('new community is pending', (await as('authenticated',A,()=>q(`select approval_status, is_public from communities where id=$1`,[cid]))).rows[0].approval_status==='pending');
check('pending hidden from anon', (await as('anon',null,()=>q(`select count(*)::int n from communities where id=$1`,[cid]))).rows[0].n===0);
check('admin reads pending community', (await as('authenticated',ROOT,()=>q(`select count(*)::int n from communities where id=$1`,[cid]))).rows[0].n===1);
check('other user cannot read pending', (await as('authenticated',B,()=>q(`select count(*)::int n from communities where id=$1`,[cid]))).rows[0].n===0);
check('pending teaser visible', (await as('anon',null,()=>q(`select name from community_teaser('sakarya-yazilim')`))).rows[0]?.name==='Sakarya Yazılım');
check('anon cannot join pending', await as('anon',null,()=>expectErr(()=>q(`select submit_join_request('sakarya-yazilim','Ali','ali@x.com',null,true)`),/community_not_found/)));
const selfApprove=(await as('authenticated',A,()=>q(`update communities set approval_status='approved', is_public=true where id=$1 returning approval_status, is_public`,[cid]))).rows[0];
check('owner cannot self-approve or publish', selfApprove.approval_status==='pending' && selfApprove.is_public===false);
check('non-admin approval RPC denied', await as('authenticated',A,()=>expectErr(()=>q(`select admin_set_community_approval($1,'approved')`,[cid]),/not_platform_admin/)));
check('admin notified of pending community', (await as('authenticated',ROOT,()=>q(`select count(*)::int n from notifications where kind='community_pending'`))).rows[0].n===1);
check('owner notified of submission', (await as('authenticated',A,()=>q(`select count(*)::int n from notifications where kind='community_submitted'`))).rows[0].n===1);
await as('authenticated',ROOT,()=>q(`select admin_set_community_approval($1,'approved')`,[cid]));
check('approved community public', (await as('anon',null,()=>q(`select is_public from communities where id=$1`,[cid]))).rows[0]?.is_public===true);
check('owner notified of approval', (await as('authenticated',A,()=>q(`select count(*)::int n from notifications where kind='community_approved'`))).rows[0].n===1);
check('teaser gone after approval', (await as('anon',null,()=>q(`select count(*)::int n from community_teaser('sakarya-yazilim')`))).rows[0].n===0);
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

// ---------------- Links ----------------
const ADM='33333333-3333-3333-3333-333333333333';
await ex(`insert into auth.users values ('${ADM}','admin@x.com'); insert into platform_admins(user_id) values ('${ADM}');`);
const addLink=(type,url,extra='')=>as('authenticated',A,()=>q(`insert into community_links(community_id,type,title,url,scope,country_code,city${extra?',status':''}) values ($1,'${type}','Link','${url}','local','TR','Sakarya'${extra?`,'${extra}'`:''}) returning id,status`,[cid]));
for (const [t,u] of [['telegram','https://t.me.evil.com/x'],['telegram','https://t.me@evil.com/x'],['whatsapp','http://chat.whatsapp.com/abc'],['youtube','https://youtube.com.evil.io/watch'],['website','javascript:alert(1)'],['website','https://user:pass@evil.com/'],['email','mailto:a@b.com?bcc=x@y.com'],['skool','https://evilskool.com/x']]) {
  check(`rejects ${t} ${u}`, await expectErr(()=>addLink(t,u),/check constraint/));
}
for (const [t,u] of [['telegram','https://t.me/sakaryayazilim'],['whatsapp','https://chat.whatsapp.com/AbC123'],['slack','https://join.slack.com/t/sakarya/shared_invite/zt-1'],['facebook','https://www.facebook.com/groups/123'],['skool','https://www.skool.com/sakarya'],['youtube','https://youtu.be/dQw4w9WgXcQ'],['email','mailto:info@sakarya.org'],['form','https://forms.gle/abc123'],['website','https://sakarya.org/hakkimizda']]) {
  check(`accepts ${t}`, (await addLink(t,u)).rows[0].status==='pending');
}
const forced = await addLink('website','https://ornek.com/','approved');
check('staff cannot self-approve on insert', forced.rows[0].status==='pending');
check('scope local requires city', await as('authenticated',A,()=>expectErr(()=>q(`insert into community_links(community_id,type,title,url,scope,country_code) values ($1,'website','X','https://a.com/','local','TR')`,[cid]),/scope_location/)));
const tg = (await as('authenticated',A,()=>q(`select id from community_links where type='telegram'`))).rows[0].id;
check('pending link hidden from anon', (await as('anon',null,()=>q(`select count(*)::int n from community_links`))).rows[0].n===0);
check('resolve pending link -> null', (await as('anon',null,()=>q(`select resolve_link($1) u`,[tg]))).rows[0].u===null);
check('staff cannot approve via update', (await as('authenticated',A,()=>q(`update community_links set status='approved' where id=$1 returning status`,[tg]))).rows[0].status==='pending');
check('non-admin review_link denied', await as('authenticated',A,()=>expectErr(()=>q(`select review_link($1,'approved',null)`,[tg]),/not_platform_admin/)));
const xpBefore=(await as('authenticated',A,()=>q(`select community_xp($1) x`,[cid]))).rows[0].x;
await as('authenticated',ADM,()=>q(`select review_link($1,'approved','ok')`,[tg]));
const xpAfter=(await as('authenticated',A,()=>q(`select community_xp($1) x`,[cid]))).rows[0].x;
check('approval awards +15 XP', xpAfter-xpBefore===15);
check('approved link visible to anon', (await as('anon',null,()=>q(`select count(*)::int n from community_links`))).rows[0].n===1);
check('resolve approved link -> url', (await as('anon',null,()=>q(`select resolve_link($1) u`,[tg]))).rows[0].u==='https://t.me/sakaryayazilim');
await as('anon',null,()=>q(`select resolve_link($1)`,[tg]));
check('clicks counted', (await as('authenticated',A,()=>q(`select clicks from link_clicks_daily where link_id=$1`,[tg]))).rows[0].clicks===2);
check('anon cannot read click stats', (await as('anon',null,()=>q(`select count(*)::int n from link_clicks_daily`))).rows[0].n===0);
const edited = await as('authenticated',A,()=>q(`update community_links set url='https://t.me/baskagrup' where id=$1 returning status, reviewed_at`,[tg]));
check('edit after approval -> back to pending', edited.rows[0].status==='pending' && edited.rows[0].reviewed_at===null);
check('edited link hidden again', (await as('anon',null,()=>q(`select count(*)::int n from community_links`))).rows[0].n===0);
check('other community staff cannot add link', await as('authenticated',B,()=>expectErr(()=>q(`insert into community_links(community_id,type,title,url,scope) values ($1,'website','X','https://a.com/','international')`,[cid]),/row-level security/)));
check('admin sees pending links', (await as('authenticated',ADM,()=>q(`select count(*)::int n from community_links where status='pending'`))).rows[0].n>=9);

// ---------------- Events ----------------
const ev = await as('authenticated',A,()=>q(`insert into events(community_id,title,starts_at) values ($1,'Haftalık buluşma', now() - interval '1 hour') returning id`,[cid]));
const evId=ev.rows[0].id;
await as('authenticated',A,()=>q(`insert into events(community_id,title,starts_at) values ($1,'Geçen hafta', now() - interval '7 days')`,[cid]));
await as('authenticated',A,()=>q(`insert into events(community_id,title,starts_at) values ($1,'İki hafta önce', now() - interval '14 days')`,[cid]));
check('streak = 3 weeks', (await as('authenticated',A,()=>q(`select community_streak($1) s`,[cid]))).rows[0].s===3);
await as('authenticated',A,()=>q(`insert into event_attendance(event_id,contact_id) values ($1,$2)`,[evId,contactId]));
check('attendance recorded', (await as('authenticated',A,()=>q(`select count(*)::int n from event_attendance`))).rows[0].n===1);
// B creates own community + contact, tries cross-community attendance
await ex(`insert into auth.users values ('44444444-4444-4444-4444-444444444444','c@x.com')`);
const C='44444444-4444-4444-4444-444444444444';
const cc=(await as('authenticated',C,()=>q(`select id from create_community('Diğer Topluluk','diger-topluluk',null)`))).rows[0].id;
const cContact=(await as('authenticated',C,()=>q(`insert into contacts(community_id,full_name) values ($1,'Veli') returning id`,[cc]))).rows[0].id;
check('C cannot attach own contact to A event', await as('authenticated',C,()=>expectErr(()=>q(`insert into event_attendance(event_id,contact_id) values ($1,$2)`,[evId,cContact]),/row-level security|cross_community/)));
check('A cannot attach C contact to A event', await as('authenticated',A,()=>expectErr(()=>q(`insert into event_attendance(event_id,contact_id) values ($1,$2)`,[evId,cContact]),/cross_community/)));
check('anon sees public events', (await as('anon',null,()=>q(`select count(*)::int n from events`))).rows[0].n===3);
check('anon cannot see attendance', (await as('anon',null,()=>q(`select count(*)::int n from event_attendance`))).rows[0].n===0);

// ---------------- Map pins + QR source ----------------
check('coords rejected on national link', await as('authenticated',A,()=>expectErr(()=>q(`insert into community_links(community_id,type,title,url,scope,country_code,lat,lng) values ($1,'website','X','https://a.com/','national','TR',40.7,30.4)`,[cid]),/coords_local/)));
check('lat without lng rejected', await as('authenticated',A,()=>expectErr(()=>q(`insert into community_links(community_id,type,title,url,scope,country_code,city,lat) values ($1,'website','X','https://a.com/','local','TR','Sakarya',40.7)`,[cid]),/coords_pair/)));
check('lat out of range rejected', await as('authenticated',A,()=>expectErr(()=>q(`insert into community_links(community_id,type,title,url,scope,country_code,city,lat,lng) values ($1,'website','X','https://a.com/','local','TR','Sakarya',95,30)`,[cid]),/check constraint/)));
const pin=(await as('authenticated',A,()=>q(`insert into community_links(community_id,type,title,url,scope,country_code,city,lat,lng) values ($1,'website','Pinli','https://pin.org/','local','TR','Sakarya',40.7569,30.3783) returning id`,[cid]))).rows[0].id;
await as('authenticated',ADM,()=>q(`select review_link($1,'approved',null)`,[pin]));
const moved=(await as('authenticated',A,()=>q(`update community_links set lat=41.0,lng=29.0 where id=$1 returning status`,[pin]))).rows[0].status;
check('moving approved pin -> pending', moved==='pending');
await as('anon',null,()=>q(`select submit_join_request('sakarya-yazilim','QR Kişi','qr@x.com',null,true,'qr')`));
await as('anon',null,()=>q(`select submit_join_request('sakarya-yazilim','Hacker','hk@x.com',null,true,'vip-admin')`));
const tags=(await as('authenticated',A,()=>q(`select email, tags from contacts where email in ('qr@x.com','hk@x.com') order by email`))).rows;
check('qr source tag stored', tags.find(r=>r.email==='qr@x.com')?.tags.includes('qr'));
check('unknown source tag ignored', JSON.stringify(tags.find(r=>r.email==='hk@x.com')?.tags)==='["katilim-formu"]');

// ---------------- Admin dashboard ----------------
const BOSS='55555555-5555-5555-5555-555555555555', FAKE='66666666-6666-6666-6666-666666666666';
await ex(`insert into auth.users (id,email) values ('${FAKE}','IZMGAMESTUDIOS@gmail.com')`);
check('unverified admin e-mail is NOT admin', (await q(`select count(*)::int n from platform_admins where user_id='${FAKE}'`)).rows[0].n===0);
await ex(`insert into auth.users (id,email,email_confirmed_at) values ('${BOSS}','izmgamestudios@gmail.com', now())`);
check('verified admin e-mail auto-granted', (await q(`select count(*)::int n from platform_admins where user_id='${BOSS}'`)).rows[0].n===1);
await ex(`update auth.users set email_confirmed_at = now() where id='${FAKE}'`);
check('admin granted when e-mail gets verified', (await q(`select count(*)::int n from platform_admins where user_id='${FAKE}'`)).rows[0].n===1);
check('non-admin admin_overview denied', await as('authenticated',A,()=>expectErr(()=>q(`select admin_overview()`),/not_platform_admin/)));
check('anon admin_overview denied', await as('anon',null,()=>expectErr(()=>q(`select admin_overview()`),/permission denied/)));
const ov=(await as('authenticated',BOSS,()=>q(`select admin_overview() o`))).rows[0].o;
check('overview counts all communities', ov.communities_total===2 && ov.contacts_total>=4 && Array.isArray(ov.weekly) && ov.weekly.length===8);
check('overview stage funnel', typeof ov.contacts_by_stage==='object' && Object.keys(ov.contacts_by_stage).length>0);
const rows=(await as('authenticated',BOSS,()=>q(`select * from admin_communities()`))).rows;
check('admin_communities lists owners', rows.length===2 && rows.some(r=>r.owner_email==='a@x.com'));
check('non-admin admin_communities denied', await as('authenticated',A,()=>expectErr(()=>q(`select * from admin_communities()`),/not_platform_admin/)));
await as('authenticated',BOSS,()=>q(`select admin_set_community_visibility($1,false)`,[cid]));
check('admin hid community', (await as('anon',null,()=>q(`select count(*)::int n from communities where id=$1`,[cid]))).rows[0].n===0);
check('hidden community join blocked', await as('anon',null,()=>expectErr(()=>q(`select submit_join_request('sakarya-yazilim','X Y','xy@x.com',null,true)`),/community_not_found/)));
check('non-admin visibility change denied', await as('authenticated',A,()=>expectErr(()=>q(`select admin_set_community_visibility($1,true)`,[cid]),/not_platform_admin/)));
await as('authenticated',BOSS,()=>q(`select admin_set_community_visibility($1,true)`,[cid]));
check('admin_emails table not readable by users', (await as('authenticated',A,()=>q(`select count(*)::int n from platform_admin_emails`))).rows[0].n===0);

// ---------------- Content, menu, membership ----------------
const addPost=(uid,kind,title,body,url)=>as('authenticated',uid,()=>q(`insert into community_posts(community_id,kind,title,body,media_url) values ($1,$2,$3,$4,$5) returning id,status`,[cid,kind,title,body,url]));
check('founder adds text post', (await addPost(A,'text','Merhaba','İlk duyurumuz burada.',null)).rows[0].status==='published');
check('founder adds image post', (await addPost(A,'image','Kahve buluşması',null,'https://images.example.com/kahve.jpg')).rows.length===1);
check('founder adds youtube video', (await addPost(A,'video','Demo günü',null,'https://www.youtube.com/watch?v=dQw4w9WgXcQ')).rows.length===1);
check('rejects javascript image url', await expectErr(()=>addPost(A,'image','x',null,'javascript:alert(1)'),/check constraint/));
check('rejects credentialed image url', await expectErr(()=>addPost(A,'image','x',null,'https://u:p@evil.com/a.png'),/check constraint/));
check('rejects non-embeddable video', await expectErr(()=>addPost(A,'video','x',null,'https://evil.com/watch?v=abcdefgh'),/check constraint/));
check('rejects video lookalike host', await expectErr(()=>addPost(A,'video','x',null,'https://youtube.com.evil.io/watch?v=abcdefgh'),/check constraint/));
check('other founder cannot post here', await expectErr(()=>addPost(C,'text','x','spam spam',null),/row-level security/));
check('cannot spoof created_by', await as('authenticated',A,()=>expectErr(()=>q(`insert into community_posts(community_id,kind,body,created_by) values ($1,'text','hey hey','${C}')`,[cid]),/row-level security/)));
check('anon reads published posts', (await as('anon',null,()=>q(`select count(*)::int n from community_posts`))).rows[0].n===3);
const pid=(await as('authenticated',A,()=>q(`select id from community_posts where kind='text'`))).rows[0].id;
await as('authenticated',BOSS,()=>q(`update community_posts set status='hidden' where id=$1`,[pid]));
check('platform admin hides post', (await as('anon',null,()=>q(`select count(*)::int n from community_posts`))).rows[0].n===2);
check('admin_posts lists all', (await as('authenticated',BOSS,()=>q(`select count(*)::int n from admin_posts()`))).rows[0].n===3);
check('non-admin admin_posts denied', await as('authenticated',A,()=>expectErr(()=>q(`select * from admin_posts()`),/not_platform_admin/)));
check('cover url validated', await as('authenticated',A,()=>expectErr(()=>q(`update communities set cover_url='http://x.com/a.jpg' where id=$1`,[cid]),/check constraint/)));
check('platform admin edits community about', (await as('authenticated',BOSS,()=>q(`update communities set about='Moderasyon notu' where id=$1 returning about`,[cid]))).rows.length===1);
// nav items
check('anon reads seeded menu', (await as('anon',null,()=>q(`select count(*)::int n from nav_items`))).rows[0].n===7);
check('non-admin cannot add menu item', await as('authenticated',A,()=>expectErr(()=>q(`insert into nav_items(group_label,title,href) values ('Keşfet','Spam','/x')`),/row-level security/)));
check('menu rejects protocol-relative href', await as('authenticated',BOSS,()=>expectErr(()=>q(`insert into nav_items(group_label,title,href) values ('Keşfet','Kötü','//evil.com')`),/check constraint/)));
check('menu rejects javascript href', await as('authenticated',BOSS,()=>expectErr(()=>q(`insert into nav_items(group_label,title,href) values ('Keşfet','Kötü','javascript:alert(1)')`),/check constraint/)));
check('admin adds menu item with image', (await as('authenticated',BOSS,()=>q(`insert into nav_items(group_label,title,href,image_url) values ('Öne çıkan','Sakarya','/c/sakarya-yazilim','https://cdn.example.com/s.png') returning id`))).rows.length===1);
await as('authenticated',BOSS,()=>q(`update nav_items set is_active=false where title='Sakarya'`));
check('inactive menu item hidden from anon', (await as('anon',null,()=>q(`select count(*)::int n from nav_items`))).rows[0].n===7);
// membership
const MEM='77777777-7777-7777-7777-777777777777';
await ex(`insert into auth.users (id,email,email_confirmed_at) values ('${MEM}','uye@x.com',now())`);
check('anon cannot join_community', await as('anon',null,()=>expectErr(()=>q(`select join_community('sakarya-yazilim')`),/permission denied/)));
check('member joins', (await as('authenticated',MEM,()=>q(`select join_community('sakarya-yazilim') r`))).rows[0].r==='member');
check('join is idempotent', (await as('authenticated',MEM,()=>q(`select join_community('sakarya-yazilim') r`))).rows[0].r==='member');
check('member contact created with consent', (await as('authenticated',A,()=>q(`select stage, source from contacts where email='uye@x.com'`))).rows[0]?.source==='account');
check('member sees own community', (await as('authenticated',MEM,()=>q(`select count(*)::int n from community_members where user_id='${MEM}'`))).rows[0].n===1);
check('member cannot read contacts', (await as('authenticated',MEM,()=>q(`select count(*)::int n from contacts`))).rows[0].n===0);
check('member cannot see hidden posts', (await as('authenticated',MEM,()=>q(`select count(*)::int n from community_posts where status='hidden'`))).rows[0].n===0);
check('founder sees hidden posts', (await as('authenticated',A,()=>q(`select count(*)::int n from community_posts where status='hidden'`))).rows[0].n===1);
check('member cannot post', await expectErr(()=>addPost(MEM,'text','x','merhaba dünya',null),/row-level security/));
await as('authenticated',MEM,()=>q(`select leave_community('sakarya-yazilim')`));
check('member left', (await as('authenticated',MEM,()=>q(`select count(*)::int n from community_members where user_id='${MEM}'`))).rows[0].n===0);
await as('authenticated',A,()=>q(`select leave_community('sakarya-yazilim')`));
check('owner cannot leave', (await as('authenticated',A,()=>q(`select role from community_members where user_id='${A}' and community_id=$1`,[cid]))).rows[0]?.role==='owner');

// ---------------- Trust & safety ----------------
check('owner cannot self-verify', (await as('authenticated',A,()=>q(`update communities set verified=true, is_official=true where id=$1 returning verified, is_official`,[cid]))).rows[0].verified===false);
check('owner cannot transfer ownership', (await as('authenticated',A,()=>q(`update communities set owner_id='${C}' where id=$1 returning owner_id`,[cid]))).rows[0].owner_id===A);
await as('authenticated',BOSS,()=>q(`select admin_set_community_verified($1,true)`,[cid]));
const ver=(await as('anon',null,()=>q(`select verified, verified_at from communities where id=$1`,[cid]))).rows[0];
check('admin gives orange badge', ver.verified===true && ver.verified_at!==null);
check('non-admin verify RPC denied', await as('authenticated',A,()=>expectErr(()=>q(`select admin_set_community_verified($1,false)`,[cid]),/not_platform_admin/)));
const listing=(await as('authenticated',BOSS,()=>q(`select * from admin_create_listing('Türk Eğitim Vakfı','tev','Resmi kayıt')`))).rows[0];
check('admin creates official verified listing', listing.is_official===true && listing.verified===true);
check('admin_communities has trust columns', (await as('authenticated',BOSS,()=>q(`select verified, is_official, open_reports from admin_communities() where slug='tev'`))).rows[0]?.is_official===true);
// link types
const addL=(type,url)=>as('authenticated',A,()=>q(`insert into community_links(community_id,type,title,url,scope) values ($1,'${type}','İletişim','${url}','international') returning id`,[cid]));
for (const [t,u] of [['phone','tel:+905551112233'],['instagram','https://www.instagram.com/toplulukkur'],['x','https://x.com/toplulukkur'],['linkedin','https://www.linkedin.com/company/toplulukkur'],['discord','https://discord.gg/abc123'],['tiktok','https://www.tiktok.com/@toplulukkur']]) {
  check(`accepts ${t}`, (await addL(t,u)).rows.length===1);
}
for (const [t,u] of [['phone','tel:5551112233'],['phone','javascript:alert(1)'],['instagram','https://instagram.com.evil.io/a'],['x','https://x.com/this_handle_is_way_too_long_for_x'],['discord','https://discord.gg.evil.com/abc']]) {
  check(`rejects ${t} ${u}`, await expectErr(()=>addL(t,u),/check constraint/));
}
// waiver
await as('authenticated',A,()=>q(`update communities set waiver_text='Etkinliklere kendi sorumluluğumda katılırım.', size_tier=16 where id=$1`,[cid]));
check('join form requires waiver when set', await as('anon',null,()=>expectErr(()=>q(`select submit_join_request('sakarya-yazilim','Wa Ver','wv@x.com',null,true)`),/waiver_required/)));
await as('anon',null,()=>q(`select submit_join_request('sakarya-yazilim','Wa Ver','wv@x.com',null,true,null,true)`));
check('waiver acceptance stored', (await as('authenticated',A,()=>q(`select waiver_accepted_at from contacts where email='wv@x.com'`))).rows[0].waiver_accepted_at!==null);
check('account join requires waiver', await as('authenticated',MEM,()=>expectErr(()=>q(`select join_community('sakarya-yazilim')`),/waiver_required/)));
check('account join with waiver', (await as('authenticated',MEM,()=>q(`select join_community('sakarya-yazilim', true) r`))).rows[0].r==='member');
check('size tier validated', await as('authenticated',A,()=>expectErr(()=>q(`update communities set size_tier=10 where id=$1`,[cid]),/check constraint/)));
// reports
check('anon submits report', (await as('anon',null,()=>q(`select submit_report('para_bagis','Etkinlikte katılımcılardan para istendi.','sakarya-yazilim','sikayet@x.com') r`))).rows[0].r===true);
check('report category validated', await as('anon',null,()=>expectErr(()=>q(`select submit_report('kotu','Uzun bir açıklama metni.',null,null)`),/check constraint/)));
check('anon cannot read reports', (await as('anon',null,()=>q(`select count(*)::int n from reports`))).rows[0].n===0);
check('founder cannot read reports', (await as('authenticated',A,()=>q(`select count(*)::int n from reports`))).rows[0].n===0);
check('admin reads reports', (await as('authenticated',BOSS,()=>q(`select count(*)::int n from reports`))).rows[0].n===1);
check('admin updates report status', (await as('authenticated',BOSS,()=>q(`update reports set status='reviewing' returning status`))).rows[0].status==='reviewing');
// ---------------- Notifications ----------------
check('staff notified of join request', (await as('authenticated',A,()=>q(`select count(*)::int n from notifications where kind='join_request'`))).rows[0].n>=1);
check('B cannot read A notifications', (await as('authenticated',B,()=>q(`select count(*)::int n from notifications where user_id='${A}'`))).rows[0].n===0);
check('anon reads no notifications', await as('anon',null,()=>expectErr(()=>q(`select count(*) from notifications`),/permission denied/)) || (await as('anon',null,()=>q(`select count(*)::int n from notifications`))).rows[0].n===0);
check('user cannot forge notification', await as('authenticated',A,()=>expectErr(()=>q(`insert into notifications(user_id,kind,title) values ('${B}','spam','Hacked')`),/permission denied|row-level security/)));
check('user cannot rewrite title', await as('authenticated',A,()=>expectErr(()=>q(`update notifications set title='x'`),/permission denied|notification_immutable/)));
check('notify_admins not callable', await as('authenticated',A,()=>expectErr(()=>q(`select notify_admins('x','x',null,null,null)`),/permission denied/)));
const marked=(await as('authenticated',A,()=>q(`select mark_notifications_read() n`))).rows[0].n;
check('mark all read', marked>=1 && (await as('authenticated',A,()=>q(`select count(*)::int n from notifications where read_at is null`))).rows[0].n===0);
await as('authenticated',A,()=>q(`insert into events(community_id,title,starts_at) values ($1,'Buluşma',now()+interval '2 days')`,[cid]));
check('member notified of new event', (await as('authenticated',MEM,()=>q(`select count(*)::int n from notifications where kind='event_created'`))).rows[0].n===1);
check('event creator not self-notified', (await as('authenticated',A,()=>q(`select count(*)::int n from notifications where kind='event_created'`))).rows[0].n===0);
check('admin notified of report', (await as('authenticated',BOSS,()=>q(`select count(*)::int n from notifications where kind='report_open'`))).rows[0].n>=1);
check('community coords must be paired', await as('authenticated',A,()=>expectErr(()=>q(`update communities set lat=40.7 where id=$1`,[cid]),/check constraint/)));
check('owner sets location', (await as('authenticated',A,()=>q(`update communities set city='Sakarya', country_code='TR', lat=40.78, lng=30.40 where id=$1 returning city`,[cid]))).rows[0].city==='Sakarya');
check('admin_communities exposes approval', (await as('authenticated',ROOT,()=>q(`select approval_status from admin_communities() where slug='sakarya-yazilim'`))).rows[0]?.approval_status==='approved');

// ---- accounts + password login (20261205010000) ----
const U1='55555555-5555-5555-5555-555555555551', U2='55555555-5555-5555-5555-555555555552', U3='55555555-5555-5555-5555-555555555553';
await ex(`insert into auth.users (id,email,raw_user_meta_data) values
  ('${U1}','ayse@x.com','{"username":"Ayse.K","display_name":"Ayşe K"}'),
  ('${U2}','dup@x.com','{"username":"ayse.k"}'),
  ('${U3}','adm@x.com','{"username":"admin"}')`);
const acc=async(id)=>(await q(`select username, display_name from user_accounts where user_id='${id}'`)).rows[0];
check('signup trigger stores normalized username', (await acc(U1)).username==='ayse.k' && (await acc(U1)).display_name==='Ayşe K');
check('duplicate username dropped, account still created', (await acc(U2)).username===null);
check('reserved username dropped', (await acc(U3)).username===null);
check('existing users backfilled', (await q(`select count(*)::int n from user_accounts where user_id='${A}'`)).rows[0].n===1);
check('anon can check availability', (await as('anon',null,()=>q(`select username_available('yeni_uye') a, username_available('ayse.k') b, username_available('x') c`))).rows[0].a===true);
const av=(await as('anon',null,()=>q(`select username_available('ayse.k') b, username_available('x') c, username_available('Admin') d`))).rows[0];
check('taken / too short / reserved not available', av.b===false && av.c===false && av.d===false);
check('anon sees no accounts', (await as('anon',null,()=>q(`select count(*)::int n from user_accounts`))).rows[0].n===0);
check('member cannot insert account rows', await as('authenticated',U2,()=>expectErr(()=>q(`insert into user_accounts(user_id) values ('${B}')`),/permission denied|row-level security/)));
check('member reads only own account', (await as('authenticated',U2,()=>q(`select count(*)::int n from user_accounts`))).rows[0].n===1);
check('member sets username', (await as('authenticated',U2,()=>q(`select set_username('Dup_Uye') u`))).rows[0].u==='dup_uye');
check('taken username rejected', await as('authenticated',U2,()=>expectErr(()=>q(`select set_username('ayse.k')`),/username_taken/)));
check('invalid username rejected', await as('authenticated',U2,()=>expectErr(()=>q(`select set_username('a b')`),/username_invalid/)));
check('reserved username rejected', await as('authenticated',U2,()=>expectErr(()=>q(`select set_username('destek')`),/username_reserved/)));
check('member cannot write username column directly', await as('authenticated',U2,()=>expectErr(()=>q(`update user_accounts set username='hack' where user_id='${U2}'`),/permission denied/)));
check('member cannot unsuspend/suspend directly', await as('authenticated',U2,()=>expectErr(()=>q(`update user_accounts set suspended_at=now() where user_id='${U2}'`),/permission denied/)));
check('member can edit own display name', (await as('authenticated',U2,()=>q(`update user_accounts set display_name='Yeni Ad' where user_id='${U2}' returning display_name`))).rows[0].display_name==='Yeni Ad');
check('lookup returns null without configured secret', (await as('anon',null,()=>q(`select resolve_login_email('ayse.k','whatever') e`))).rows[0].e===null);
await ex(`insert into private.app_secrets(name,hash) values ('login_lookup', encode(sha256(convert_to('s3cret-test','UTF8')),'hex'))`);
check('lookup with wrong secret returns null', (await as('anon',null,()=>q(`select resolve_login_email('ayse.k','nope') e`))).rows[0].e===null);
check('lookup with secret resolves username (case-insensitive)', (await as('anon',null,()=>q(`select resolve_login_email(' AYSE.K ','s3cret-test') e`))).rows[0].e==='ayse@x.com');
check('lookup unknown username returns null', (await as('anon',null,()=>q(`select resolve_login_email('yok','s3cret-test') e`))).rows[0].e===null);
check('anon cannot read secrets', await as('anon',null,()=>expectErr(()=>q(`select * from private.app_secrets`),/permission denied/)));
await ex(`update user_accounts set suspended_at=now() where user_id='${U1}'`);
check('suspended account does not resolve', (await as('anon',null,()=>q(`select resolve_login_email('ayse.k','s3cret-test') e`))).rows[0].e===null);
check('suspended flag visible to the member', (await as('authenticated',U1,()=>q(`select my_account_suspended() s`))).rows[0].s===true);


// ---- admin member management (20261205020000) ----
check('member cannot list members', await as('authenticated',U2,()=>expectErr(()=>q(`select * from admin_members()`),/not_authorized/)));
check('anon cannot list members', await as('anon',null,()=>expectErr(()=>q(`select * from admin_members()`),/not_authorized|permission denied/)));
const lm=(await as('authenticated',ROOT,()=>q(`select * from admin_members('ayse')`))).rows;
check('admin searches members', lm.length===1 && lm[0].email==='ayse@x.com' && lm[0].suspended_at!==null);
check('admin sees owner counts', (await as('authenticated',ROOT,()=>q(`select owned_communities from admin_members('a@x.com')`))).rows.some(r=>r.owned_communities>=1));
await as('authenticated',ROOT,()=>q(`select admin_set_member_suspended('${U1}', false)`));
check('admin unsuspends', (await q(`select suspended_at from user_accounts where user_id='${U1}'`)).rows[0].suspended_at===null);
await as('authenticated',ROOT,()=>q(`select admin_set_member_suspended('${U2}', true, 'spam')`));
check('admin suspends with reason', (await q(`select suspended_reason from user_accounts where user_id='${U2}'`)).rows[0].suspended_reason==='spam');
check('admin cannot suspend self', await as('authenticated',ROOT,()=>expectErr(()=>q(`select admin_set_member_suspended('${ROOT}', true)`),/cannot_suspend_self/)));
check('member cannot suspend', await as('authenticated',U1,()=>expectErr(()=>q(`select admin_set_member_suspended('${U2}', false)`),/not_authorized/)));
await as('authenticated',ROOT,()=>q(`select admin_update_member('${U1}', 'Ayşe Kaya', 'Ayse_Kaya')`));
check('admin edits member', (await acc(U1)).username==='ayse_kaya' && (await acc(U1)).display_name==='Ayşe Kaya');
check('admin edit rejects taken username', await as('authenticated',ROOT,()=>expectErr(()=>q(`select admin_update_member('${U1}', null, 'dup_uye')`),/username_taken/)));
check('cannot promote suspended member', await as('authenticated',ROOT,()=>expectErr(()=>q(`select admin_set_platform_admin('${U2}', true)`),/member_suspended/)));
await as('authenticated',ROOT,()=>q(`select admin_set_platform_admin('${U1}', true)`));
check('admin grants admin role', (await as('authenticated',U1,()=>q(`select is_platform_admin() a`))).rows[0].a===true);
check('admin account cannot be suspended', await as('authenticated',ROOT,()=>expectErr(()=>q(`select admin_set_member_suspended('${U1}', true)`),/cannot_suspend_admin/)));
check('cannot demote self', await as('authenticated',ROOT,()=>expectErr(()=>q(`select admin_set_platform_admin('${ROOT}', false)`),/cannot_demote_self/)));
await as('authenticated',ROOT,()=>q(`select admin_set_platform_admin('${U1}', false)`));
check('admin revokes admin role', (await as('authenticated',U1,()=>q(`select is_platform_admin() a`))).rows[0].a===false);
check('member cannot grant admin', await as('authenticated',U1,()=>expectErr(()=>q(`select admin_set_platform_admin('${U1}', true)`),/not_authorized/)));
check('owner role is locked', await as('authenticated',ROOT,()=>expectErr(()=>q(`select admin_set_community_role('${cid}','${A}','member')`),/owner_role_locked/)));
check('owner not assignable', await as('authenticated',ROOT,()=>expectErr(()=>q(`select admin_set_community_role('${cid}','${A}','owner')`),/owner_not_assignable/)));
await ex(`insert into community_members(community_id,user_id,role) values ('${cid}','${U1}','member') on conflict do nothing`);
await as('authenticated',ROOT,()=>q(`select admin_set_community_role('${cid}','${U1}','moderator')`));
check('admin sets community role', (await q(`select role from community_members where community_id='${cid}' and user_id='${U1}'`)).rows[0].role==='moderator');
check('admin lists member communities', (await as('authenticated',ROOT,()=>q(`select * from admin_member_communities('${U1}')`))).rows.length===1);
check('audit log written', (await as('authenticated',ROOT,()=>q(`select count(*)::int n from admin_audit_log`))).rows[0].n>=6);
check('member cannot read audit log', (await as('authenticated',U1,()=>q(`select count(*)::int n from admin_audit_log`))).rows[0].n===0);
check('nobody forges audit rows', await as('authenticated',ROOT,()=>expectErr(()=>q(`insert into admin_audit_log(action) values ('x')`),/permission denied/)));


check('admin loads one member', (await as('authenticated',ROOT,()=>q(`select email from admin_member('${U1}')`))).rows[0].email==='ayse@x.com');
check('member cannot load member detail', await as('authenticated',U1,()=>expectErr(()=>q(`select * from admin_member('${U2}')`),/not_authorized/)));

// ---- ads, scope, platform posts (20261205030000) ----
check('member cannot create ad', await as('authenticated',U1,()=>expectErr(()=>q(`insert into ads(slot,title,target_url) values ('header','X Sponsor','https://example.org')`),/row-level security/)));
await as('authenticated',ROOT,()=>q(`insert into ads(slot,title,target_url,label) values ('header','Aktif Sponsor','https://example.org','destekci'),('footer','Pasif','https://example.org','sponsor')`));
await as('authenticated',ROOT,()=>q(`update ads set is_active=false where title='Pasif'`));
await as('authenticated',ROOT,()=>q(`insert into ads(slot,title,target_url,starts_at,ends_at) values ('feed','Bitmiş','https://example.org', now()-interval '3 days', now()-interval '1 day'), ('feed','Gelecek','https://example.org', now()+interval '1 day', null)`));
const adsAnon=(await as('anon',null,()=>q(`select title from ads order by title`))).rows.map(r=>r.title);
check('anon sees only active ads in their window', adsAnon.length===1 && adsAnon[0]==='Aktif Sponsor');
check('admin sees all ads', (await as('authenticated',ROOT,()=>q(`select count(*)::int n from ads`))).rows[0].n===4);
check('ad slot is validated', await as('authenticated',ROOT,()=>expectErr(()=>q(`insert into ads(slot,title,target_url) values ('banner','Yanlış','https://example.org')`),/check constraint/)));
check('ad target must be https', await as('authenticated',ROOT,()=>expectErr(()=>q(`insert into ads(slot,title,target_url) values ('header','Yanlış','javascript:alert(1)')`),/check constraint/)));
check('member cannot edit ads', (await as('authenticated',U1,()=>q(`update ads set title='hack' returning id`))).rows.length===0);
check('owner sets community scope', (await as('authenticated',A,()=>q(`update communities set scope='local' where id=$1 returning scope`,[cid]))).rows[0].scope==='local');
check('member cannot publish platform post', await as('authenticated',U1,()=>expectErr(()=>q(`insert into platform_posts(title) values ('Duyuru')`),/row-level security/)));
await as('authenticated',ROOT,()=>q(`insert into platform_posts(title,body,link_url,pinned) values ('Hoş geldiniz','İlk duyuru','/sss',true),('Gizli','x',null,false)`));
await as('authenticated',ROOT,()=>q(`update platform_posts set status='hidden' where title='Gizli'`));
check('anon reads published platform posts only', (await as('anon',null,()=>q(`select title from platform_posts`))).rows.map(r=>r.title).join()==='Hoş geldiniz');
check('platform post link must be internal path or https', await as('authenticated',ROOT,()=>expectErr(()=>q(`insert into platform_posts(title,link_url) values ('Kötü','//evil.example')`),/check constraint/)));
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail?1:0);
