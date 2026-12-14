-- =====================================================================
-- 003_make_admin.sql : خلي حسابك أدمن
-- 1) سجّل في الموقع أول مرة بإيميلك (أول حساب ما محتاج دعوة)، وأكّد الإيميل.
-- 2) بدّل الإيميل تحت بإيميلك، وشغّل الملف.
-- =====================================================================
update public.profiles set role = 'admin', trust_score = 100
where email = 'YOUR_EMAIL@example.com';

-- للتأكد: لازم يطلع صف واحد فيه admin، وكود الدعوة بتاعك
select email, role, referral_code as invite_code from public.profiles where role = 'admin';
