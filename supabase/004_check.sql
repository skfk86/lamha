-- =====================================================================
-- 004_check.sql : فحص سريع بعد التشغيل (قراءة بس، ما بيغيّر حاجة)
-- كل السطور لازم تطلع true
-- =====================================================================
select 'tables'   as item, count(*) = 9 as ok from information_schema.tables
  where table_schema = 'public' and table_name in
  ('app_settings','packages','profiles','devices','campaigns','payments_in','view_sessions','ledger','withdrawals')
union all
select 'rls on', bool_and(relrowsecurity) from pg_class
  where relnamespace = 'public'::regnamespace and relname in
  ('app_settings','packages','profiles','devices','campaigns','payments_in','view_sessions','ledger','withdrawals')
union all
select 'signup trigger', exists (select 1 from pg_trigger where tgname = 'on_auth_user_created')
union all
select 'media bucket', exists (select 1 from storage.buckets where id = 'ad-media' and public)
union all
select 'anon cannot run start_view', not has_function_privilege('anon', 'public.start_view(uuid,text)', 'execute')
union all
select 'packages', (select count(*) from public.packages) >= 3;
