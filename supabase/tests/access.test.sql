-- Who may see and change what. Run with `npm run db:test` (needs Docker and
-- `npm run db:start`). Everything here is undone at the end.
--
-- Added your own table? Copy the "ad scripts" checks and change the names.

begin;
create extension if not exists pgtap with schema extensions;
select plan(24);

-- Two made-up people: Ana and Ben.
insert into auth.users (id, email, raw_user_meta_data) values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'ana@example.com', '{"full_name": "Ana"}'),
  ('bbbbbbbb-0000-4000-8000-000000000002', 'ben@example.com', '{}');
insert into public.ad_scripts (user_id, product, audience, content)
values ('bbbbbbbb-0000-4000-8000-000000000002', 'Ben''s product', 'Ben''s audience', 'Ben''s script');
insert into storage.objects (bucket_id, name)
values ('files', 'bbbbbbbb-0000-4000-8000-000000000002/bens-file.png');


-- The basics ------------------------------------------------------------------

select is_empty(
  $$ select relname from pg_class
     where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity $$,
  'every table has row level security'
);
-- If you add something public on purpose, like a blog, leave that table out here.
select is_empty(
  $$ select table_name from information_schema.role_table_grants
     where table_schema = 'public' and grantee = 'anon' $$,
  'people who are not logged in cannot reach any table'
);
select results_eq(
  $$ select full_name from public.profiles
     where id in ('aaaaaaaa-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-000000000002')
     order by id $$,
  $$ values ('Ana'), (null) $$,
  'signing up creates a profile'
);


-- What Ana can do when she is logged in ------------------------------------------

set local role authenticated;
set local request.jwt.claims to '{"sub": "aaaaaaaa-0000-4000-8000-000000000001", "role": "authenticated"}';

select results_eq(
  $$ select full_name from public.profiles $$, $$ values ('Ana') $$,
  'she sees her own profile and nobody else''s'
);
select lives_ok(
  $$ update public.profiles set full_name = 'Ana B' where id = 'aaaaaaaa-0000-4000-8000-000000000001' $$,
  'she can change her name'
);
select throws_ok(
  $$ update public.profiles set welcomed_at = now() $$, '42501', null,
  'she cannot change the parts of her profile the server owns'
);

select is_empty($$ select * from public.ad_scripts $$, 'she cannot see Ben''s ad scripts');
select lives_ok(
  $$ insert into public.ad_scripts (product, audience, content) values ('A lamp', 'Readers', 'Hi') $$,
  'she can save her own ad script'
);
select throws_ok(
  $$ insert into public.ad_scripts (user_id, product, audience, content)
     values ('bbbbbbbb-0000-4000-8000-000000000002', 'A lamp', 'Readers', 'Hi') $$,
  '42501', null, 'she cannot save one in Ben''s name'
);

-- The ones that protect your income.
select throws_ok(
  $$ insert into public.subscriptions (id, user_id, livemode, status, plan, billing_interval, price_id)
     values ('sub_free', 'aaaaaaaa-0000-4000-8000-000000000001', true, 'active', 'pro', 'month', 'price_1') $$,
  '42501', null, 'she cannot give herself a paid plan'
);
select throws_ok(
  $$ update public.ai_usage set used = 0 $$, '42501', null,
  'she cannot reset how much AI she used'
);
select throws_ok(
  $$ select public.claim_ai_credit('aaaaaaaa-0000-4000-8000-000000000001', 1000000) $$, '42501', null,
  'she cannot raise her own AI limit'
);
select throws_ok(
  $$ select public.release_ai_credit('aaaaaaaa-0000-4000-8000-000000000001') $$, '42501', null,
  'she cannot hand herself AI credits back'
);
select throws_ok(
  $$ select * from public.billing_customers $$, '42501', null,
  'she cannot see billing records'
);

select is_empty($$ select * from storage.objects $$, 'she cannot see Ben''s files');
select lives_ok(
  $$ insert into storage.objects (bucket_id, name)
     values ('files', 'aaaaaaaa-0000-4000-8000-000000000001/1.png') $$,
  'she can add a file to her folder'
);
select throws_ok(
  $$ insert into storage.objects (bucket_id, name)
     values ('files', 'bbbbbbbb-0000-4000-8000-000000000002/ana-was-here.png') $$,
  '42501', null, 'she cannot add a file to Ben''s folder'
);
insert into storage.objects (bucket_id, name)
select 'files', 'aaaaaaaa-0000-4000-8000-000000000001/' || number || '.png'
from generate_series(2, 20) as number;
select throws_ok(
  $$ insert into storage.objects (bucket_id, name)
     values ('files', 'aaaaaaaa-0000-4000-8000-000000000001/21.png') $$,
  '42501', null, 'she cannot add more than 20 files'
);


-- Someone who deleted their account, but still has a login open in another tab ----

set local request.jwt.claims = '{"sub": "cccccccc-0000-4000-8000-000000000003", "role": "authenticated"}';

select throws_ok(
  $$ insert into storage.objects (bucket_id, name)
     values ('files', 'cccccccc-0000-4000-8000-000000000003/late.png') $$,
  '42501', null, 'they cannot add files any more'
);


-- Counting AI use, done by the server --------------------------------------------

set local role service_role;

select is(public.claim_ai_credit('aaaaaaaa-0000-4000-8000-000000000001', 2), 1, 'the first use counts as 1');
select is(public.claim_ai_credit('aaaaaaaa-0000-4000-8000-000000000001', 2), 2, 'the second counts as 2');
select is(public.claim_ai_credit('aaaaaaaa-0000-4000-8000-000000000001', 2), null, 'over the limit, the answer is no');
select public.release_ai_credit('aaaaaaaa-0000-4000-8000-000000000001');
select is(public.claim_ai_credit('aaaaaaaa-0000-4000-8000-000000000001', 2), 2, 'a returned credit can be used again');

select throws_ok(
  $$ select public.claim_ai_credit('cccccccc-0000-4000-8000-000000000003', 2) $$, '23503', null,
  'someone who deleted their account cannot use the AI'
);

select * from finish();
rollback;
