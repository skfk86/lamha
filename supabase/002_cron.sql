-- =====================================================================
-- 002_cron.sql : تحرير الأرباح المعلّقة تلقائيا كل ساعة
-- شغّله بعد 001_schema.sql. لو طلع خطأ في السطر الأول:
-- Database > Extensions > ابحث عن pg_cron > Enable، وبعدين شغّل الملف تاني.
-- =====================================================================
create extension if not exists pg_cron with schema pg_catalog;
grant usage on schema cron to postgres;

select cron.unschedule('lamha-release-rewards')
where exists (select 1 from cron.job where jobname = 'lamha-release-rewards');

select cron.schedule('lamha-release-rewards', '5 * * * *', $$select public.release_matured_rewards()$$);

-- للتأكد: لازم يطلع صف واحد
select jobname, schedule, active from cron.job where jobname = 'lamha-release-rewards';
