-- =====================================================================
-- لمحة (Lamha) — منصة إعلانات سودانية مباشرة
-- 001_schema.sql : الجداول، الصلاحيات (RLS)، ودوال القروش
--
-- شغّل الملف ده مرة واحدة في Supabase: SQL Editor > New query > الصق > Run
-- القروش كلها بالمايكرو دولار (1 دولار = 1,000,000) عشان ما يحصل كسر عشري.
-- المتصفح ما بيكتب في أي جدول مباشرة؛ كل كتابة بتمر بدالة هنا.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- 1) الإعدادات (صف واحد)
-- ---------------------------------------------------------------------
create table if not exists public.app_settings (
  id int primary key default 1 check (id = 1),
  daily_cap int not null default 5 check (daily_cap between 0 and 100),
  view_seconds int not null default 15 check (view_seconds between 5 and 120),
  price_per_view_micros bigint not null default 4000,          -- 4 دولار لكل 1000
  viewer_share_pct int not null default 40 check (viewer_share_pct between 1 and 90),
  hold_days int not null default 7 check (hold_days between 0 and 60),
  min_withdraw_usdt_micros bigint not null default 2000000,     -- 2 دولار
  min_withdraw_bankak_micros bigint not null default 3000000,   -- 3 دولار
  referral_bonus_micros bigint not null default 100000,         -- 0.10 دولار
  require_invite boolean not null default true,                 -- المرحلة 1: المشاهدين بالدعوة
  sdg_per_usd numeric not null default 0,                       -- سعر الدولار بالجنيه (تكتبه انت)
  bankak_account text,
  bankak_name text,
  usdt_address text,
  usdt_network text not null default 'TRC20',
  support_whatsapp text,
  updated_at timestamptz not null default now()
);
insert into public.app_settings (id) values (1) on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- 2) الباقات
-- ---------------------------------------------------------------------
create table if not exists public.packages (
  id text primary key,
  name text not null,
  views int not null check (views > 0),
  price_micros bigint not null check (price_micros >= 0),
  extras text,
  sort int not null default 0,
  active boolean not null default true
);
insert into public.packages (id, name, views, price_micros, extras, sort) values
  ('trial',   'تجربة', 1000,   4000000, null, 1),
  ('shop',    'محل',   5000,  25000000, 'نشرة في صفحة طقس السودان الذكي', 2),
  ('company', 'شركة', 25000, 100000000, 'استهداف بالولاية وتقرير أسبوعي', 3)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- 3) الحسابات
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text not null default '',
  phone text,
  role text not null default 'viewer' check (role in ('viewer','advertiser','admin')),
  business_name text,
  state text,
  trust_score int not null default 80 check (trust_score between 0 and 100),
  status text not null default 'active' check (status in ('active','suspended')),
  payout_method text check (payout_method in ('usdt','bankak')),
  payout_address text,
  payout_name text,
  referral_code text not null unique,
  referred_by uuid references public.profiles(id),
  correct_count int not null default 0,
  wrong_count int not null default 0,
  created_at timestamptz not null default now()
);
-- عنوان سحب واحد لكل حساب: نفس المحفظة أو حساب بنكك ما يتكرر في حسابين
create unique index if not exists profiles_payout_unique
  on public.profiles (payout_method, lower(payout_address)) where payout_address is not null;

create table if not exists public.devices (
  fingerprint text not null,
  user_id uuid not null references public.profiles(id) on delete cascade,
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  primary key (fingerprint, user_id)
);

-- ---------------------------------------------------------------------
-- 4) الحملات والدفعات
-- ---------------------------------------------------------------------
create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  advertiser_id uuid not null references public.profiles(id),
  title text not null check (char_length(title) between 3 and 80),
  body text not null default '' check (char_length(body) <= 600),
  media_url text,
  link_url text,
  question text not null check (char_length(question) between 5 and 160),
  options text[] not null check (array_length(options, 1) between 2 and 4),
  correct_index int not null,
  target_state text,
  package_id text references public.packages(id),
  views_target int not null check (views_target > 0),
  price_micros bigint not null check (price_micros >= 0),
  views_done int not null default 0,
  wrong_count int not null default 0,
  clicks int not null default 0,
  spent_micros bigint not null default 0,
  status text not null default 'pending_payment'
    check (status in ('pending_payment','pending_review','active','paused','completed','rejected')),
  is_free boolean not null default false,
  reject_reason text,
  created_at timestamptz not null default now(),
  approved_at timestamptz,
  check (correct_index >= 0 and correct_index < array_length(options, 1))
);
create index if not exists campaigns_status_idx on public.campaigns (status);
create index if not exists campaigns_adv_idx on public.campaigns (advertiser_id);

create table if not exists public.payments_in (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  advertiser_id uuid not null references public.profiles(id),
  method text not null check (method in ('bankak','usdt')),
  amount_usd numeric(12,2) not null check (amount_usd >= 0),
  amount_sdg numeric(14,2),
  reference text not null check (char_length(reference) between 4 and 120),
  status text not null default 'pending' check (status in ('pending','confirmed','rejected')),
  admin_note text,
  created_at timestamptz not null default now(),
  processed_at timestamptz
);
-- نفس رقم العملية ما يتسجل مرتين (حماية من إيصال مكرر)
create unique index if not exists payments_in_ref_unique
  on public.payments_in (method, lower(reference)) where status <> 'rejected';

-- ---------------------------------------------------------------------
-- 5) المشاهدات، دفتر الحسابات، السحوبات
-- ---------------------------------------------------------------------
create table if not exists public.view_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id),
  campaign_id uuid not null references public.campaigns(id),
  view_date date not null default ((now() at time zone 'Africa/Khartoum')::date),
  device_fp text,
  ip text,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  answer_index int,
  clicked boolean not null default false,
  status text not null default 'started'
    check (status in ('started','credited','wrong','void','refunded')),
  reward_micros bigint not null default 0,
  charge_micros bigint not null default 0,
  reward_ledger_id bigint
);
-- المشاهد ما يشوف نفس الإعلان أكتر من مرة في اليوم
create unique index if not exists view_once_per_day on public.view_sessions (user_id, campaign_id, view_date);
create index if not exists view_user_day on public.view_sessions (user_id, view_date);
create index if not exists view_fp_day on public.view_sessions (device_fp, view_date);
create index if not exists view_ip_day on public.view_sessions (ip, view_date);
create index if not exists view_campaign on public.view_sessions (campaign_id, view_date);

create table if not exists public.ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id),
  kind text not null check (kind in
    ('view_reward','release','withdrawal','withdrawal_reversal','referral_bonus','fraud_reversal','adjustment')),
  bucket text not null check (bucket in ('pending','available')),
  amount_micros bigint not null,
  ref_session uuid,
  ref_withdrawal uuid,
  ref_ledger bigint,
  ref_user uuid,
  available_at timestamptz,
  note text,
  created_at timestamptz not null default now()
);
create index if not exists ledger_user_idx on public.ledger (user_id);
create index if not exists ledger_pending_idx on public.ledger (available_at) where kind = 'view_reward';
create unique index if not exists ledger_release_once on public.ledger (ref_ledger, bucket) where kind = 'release';
create unique index if not exists ledger_reversal_once on public.ledger (ref_ledger, bucket) where kind = 'fraud_reversal';
create unique index if not exists ledger_referral_once on public.ledger (ref_user) where kind = 'referral_bonus';

create table if not exists public.withdrawals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id),
  amount_micros bigint not null check (amount_micros > 0),
  method text not null check (method in ('usdt','bankak')),
  address text not null,
  payout_name text,
  network text,
  status text not null default 'pending' check (status in ('pending','paid','rejected')),
  tx_ref text,
  admin_note text,
  created_at timestamptz not null default now(),
  processed_at timestamptz
);
create unique index if not exists one_pending_withdrawal on public.withdrawals (user_id) where status = 'pending';

-- ---------------------------------------------------------------------
-- 6) دوال مساعدة
-- ---------------------------------------------------------------------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin' and status = 'active');
$$;

create or replace function public._today() returns date
language sql stable as $$ select (now() at time zone 'Africa/Khartoum')::date $$;

create or replace function public._client_ip() returns text
language sql stable as $$
  select coalesce(
    nullif(trim(nullif(current_setting('request.headers', true), '')::json->>'cf-connecting-ip'), ''),
    nullif(trim(split_part(coalesce(nullif(current_setting('request.headers', true), '')::json->>'x-forwarded-for', ''), ',', 1)), '')
  );
$$;

create or replace function public._effective_cap(p_trust int, p_cap int) returns int
language sql immutable as $$
  select case when p_trust >= 60 then p_cap
              when p_trust >= 30 then greatest(1, p_cap / 2)
              else 0 end;
$$;

create or replace function public._viewer_reward() returns bigint
language sql stable as $$
  select (price_per_view_micros * viewer_share_pct / 100) from public.app_settings where id = 1;
$$;

create or replace function public._new_code(p_prefix text) returns text
language sql volatile as $$
  select p_prefix || upper(substr(translate(encode(gen_random_bytes(6), 'base64'), '+/=0O1Il', ''), 1, 5));
$$;

-- ---------------------------------------------------------------------
-- 7) إنشاء الحساب تلقائيا بعد التسجيل
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_role text := case when m->>'role' = 'advertiser' then 'advertiser' else 'viewer' end;
  v_ref uuid;
  v_code text;
  v_require boolean;
begin
  select require_invite into v_require from public.app_settings where id = 1;
  if nullif(m->>'ref', '') is not null then
    select id into v_ref from public.profiles
      where referral_code = upper(trim(m->>'ref')) and status = 'active';
  end if;
  -- أول حساب في المنصة (حسابك انت) ما محتاج دعوة
  if v_role = 'viewer' and v_require and v_ref is null and exists (select 1 from public.profiles) then
    raise exception 'LM_INVITE_REQUIRED';
  end if;
  loop
    v_code := public._new_code('');
    exit when not exists (select 1 from public.profiles where referral_code = v_code);
  end loop;
  insert into public.profiles (id, email, full_name, phone, role, business_name, state, referral_code, referred_by)
  values (new.id, new.email,
          left(coalesce(m->>'full_name', ''), 80),
          left(m->>'phone', 30),
          v_role,
          left(m->>'business_name', 80),
          left(m->>'state', 40),
          v_code, v_ref);
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- هل كود الدعوة صالح؟ (بيتنادى قبل التسجيل)
create or replace function public.check_invite(p_code text) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'required', (select require_invite from public.app_settings where id = 1),
    'valid', exists (select 1 from public.profiles where referral_code = upper(trim(coalesce(p_code, ''))) and status = 'active')
  );
$$;

-- أرقام عامة لصفحة "كيف نربح" (بدون أي بيانات شخصية)
create or replace function public.public_stats() returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'advertisers', (select count(distinct advertiser_id) from public.campaigns where status in ('active','completed','paused')),
    'views', (select coalesce(sum(views_done), 0) from public.campaigns),
    'paid_out_micros', (select coalesce(sum(amount_micros), 0) from public.withdrawals where status = 'paid'),
    'reward_micros', public._viewer_reward(),
    'daily_cap', (select daily_cap from public.app_settings where id = 1),
    'require_invite', (select require_invite from public.app_settings where id = 1)
  );
$$;

-- ---------------------------------------------------------------------
-- 8) دوال الحساب
-- ---------------------------------------------------------------------
create or replace function public.update_my_profile(p jsonb) returns json
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); r public.profiles;
begin
  if v_uid is null then raise exception 'LM_AUTH'; end if;
  update public.profiles set
    full_name     = left(coalesce(p->>'full_name', full_name), 80),
    phone         = left(coalesce(p->>'phone', phone), 30),
    state         = left(coalesce(p->>'state', state), 40),
    business_name = case when role = 'advertiser' then left(coalesce(p->>'business_name', business_name), 80) else business_name end
  where id = v_uid returning * into r;
  return row_to_json(r);
end $$;

-- طريقة السحب: ما بتتغير لو في طلب سحب معلّق
create or replace function public.set_payout(p_method text, p_address text, p_name text) returns void
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'LM_AUTH'; end if;
  if p_method not in ('usdt','bankak') then raise exception 'LM_BAD_METHOD'; end if;
  if char_length(trim(coalesce(p_address, ''))) < 6 then raise exception 'LM_BAD_ADDRESS'; end if;
  if p_method = 'usdt' and trim(p_address) !~ '^(T[1-9A-HJ-NP-Za-km-z]{33}|0x[0-9a-fA-F]{40})$' then
    raise exception 'LM_BAD_ADDRESS';
  end if;
  if exists (select 1 from public.withdrawals where user_id = v_uid and status = 'pending') then
    raise exception 'LM_PENDING_WITHDRAWAL';
  end if;
  begin
    update public.profiles set payout_method = p_method, payout_address = trim(p_address),
      payout_name = left(trim(coalesce(p_name, '')), 80)
    where id = v_uid;
  exception when unique_violation then
    raise exception 'LM_ADDRESS_TAKEN';
  end;
end $$;

-- تسجيل بصمة الجهاز عند الدخول. جهاز مشترك بين حسابات بينزّل درجة الثقة.
create or replace function public.register_device(p_fp text) returns void
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_new boolean; v_others int;
begin
  if v_uid is null or coalesce(p_fp, '') = '' then return; end if;
  insert into public.devices (fingerprint, user_id) values (left(p_fp, 64), v_uid)
  on conflict (fingerprint, user_id) do update set last_seen = now()
  returning (xmax = 0) into v_new;
  if v_new then
    select count(*) into v_others from public.devices where fingerprint = left(p_fp, 64) and user_id <> v_uid;
    if v_others > 0 then
      update public.profiles set trust_score = greatest(0, trust_score - 25) where id = v_uid and role = 'viewer';
    end if;
  end if;
end $$;

create or replace function public.my_dashboard() returns json
language plpgsql stable security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid(); p public.profiles; s public.app_settings;
  v_used int; v_pending bigint; v_avail bigint; v_total bigint; v_week json;
begin
  if v_uid is null then raise exception 'LM_AUTH'; end if;
  select * into p from public.profiles where id = v_uid;
  select * into s from public.app_settings where id = 1;
  select count(*) into v_used from public.view_sessions where user_id = v_uid and view_date = public._today();
  select coalesce(sum(amount_micros) filter (where bucket = 'pending'), 0),
         coalesce(sum(amount_micros) filter (where bucket = 'available'), 0),
         coalesce(sum(amount_micros) filter (where kind in ('view_reward','referral_bonus','fraud_reversal')), 0)
    into v_pending, v_avail, v_total
    from public.ledger where user_id = v_uid;
  select json_agg(json_build_object('day', d::date, 'micros', coalesce(x.m, 0), 'views', coalesce(x.c, 0)) order by d)
    into v_week
    from generate_series(public._today() - 6, public._today(), interval '1 day') d
    left join (select view_date, sum(reward_micros) m, count(*) c from public.view_sessions
               where user_id = v_uid and status = 'credited' and view_date >= public._today() - 6
               group by view_date) x on x.view_date = d::date;
  return json_build_object(
    'profile', json_build_object('id', p.id, 'email', p.email, 'full_name', p.full_name, 'phone', p.phone,
       'role', p.role, 'state', p.state, 'business_name', p.business_name, 'status', p.status,
       'trust', p.trust_score, 'payout_method', p.payout_method, 'payout_address', p.payout_address,
       'payout_name', p.payout_name, 'referral_code', p.referral_code,
       'correct', p.correct_count, 'wrong', p.wrong_count, 'created_at', p.created_at),
    'today_used', v_used,
    'cap', public._effective_cap(p.trust_score, s.daily_cap),
    'base_cap', s.daily_cap,
    'view_seconds', s.view_seconds,
    'reward_micros', public._viewer_reward(),
    'hold_days', s.hold_days,
    'pending_micros', v_pending,
    'available_micros', v_avail,
    'total_earned_micros', v_total,
    'min_usdt_micros', s.min_withdraw_usdt_micros,
    'min_bankak_micros', s.min_withdraw_bankak_micros,
    'referral_bonus_micros', s.referral_bonus_micros,
    'referrals', (select count(*) from public.profiles where referred_by = v_uid),
    'referrals_paid', (select count(*) from public.ledger where user_id = v_uid and kind = 'referral_bonus'),
    'week', v_week,
    'total_views', (select count(*) from public.view_sessions where user_id = v_uid and status = 'credited')
  );
end $$;

-- ---------------------------------------------------------------------
-- 9) المشاهدة: قائمة الإعلانات، بداية، سؤال، إكمال، نقرة
-- ---------------------------------------------------------------------
create or replace function public.list_ads() returns table (
  id uuid, title text, body text, media_url text, advertiser text, has_link boolean)
language plpgsql stable security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); p public.profiles; v_left int;
begin
  if v_uid is null then raise exception 'LM_AUTH'; end if;
  select * into p from public.profiles where profiles.id = v_uid;
  if p.status <> 'active' then return; end if;
  select public._effective_cap(p.trust_score, s.daily_cap)
         - (select count(*) from public.view_sessions v where v.user_id = v_uid and v.view_date = public._today())
    into v_left from public.app_settings s where s.id = 1;
  if v_left <= 0 then return; end if;
  return query
    select c.id, c.title, c.body, c.media_url,
           coalesce(nullif(a.business_name, ''), a.full_name), (c.link_url is not null and c.link_url <> '')
    from public.campaigns c
    join public.profiles a on a.id = c.advertiser_id
    where c.status = 'active'
      and c.views_done < c.views_target
      and (c.target_state is null or c.target_state = p.state)
      and c.advertiser_id <> v_uid
      and not exists (select 1 from public.view_sessions v
                      where v.user_id = v_uid and v.campaign_id = c.id and v.view_date = public._today())
    order by (c.views_done::numeric / c.views_target), c.approved_at
    limit v_left;
end $$;

create or replace function public.start_view(p_campaign uuid, p_fp text) returns json
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid(); p public.profiles; s public.app_settings; c public.campaigns;
  v_today date := public._today(); v_ip text := public._client_ip(); v_cap int; v_used int; v_id uuid;
begin
  if v_uid is null then raise exception 'LM_AUTH'; end if;
  select * into p from public.profiles where id = v_uid for update;  -- يمنع بداية مشاهدتين في نفس اللحظة
  select * into s from public.app_settings where id = 1;
  if p.status <> 'active' then raise exception 'LM_SUSPENDED'; end if;
  v_cap := public._effective_cap(p.trust_score, s.daily_cap);
  select count(*) into v_used from public.view_sessions where user_id = v_uid and view_date = v_today;
  if v_used >= v_cap then raise exception 'LM_DAILY_CAP'; end if;
  if coalesce(p_fp, '') <> '' and
     (select count(*) from public.view_sessions where device_fp = left(p_fp, 64) and view_date = v_today) >= s.daily_cap then
    raise exception 'LM_DEVICE_CAP';
  end if;
  if v_ip is not null and
     (select count(*) from public.view_sessions where ip = v_ip and view_date = v_today) >= s.daily_cap * 4 then
    raise exception 'LM_NETWORK_CAP';
  end if;
  select * into c from public.campaigns where id = p_campaign;
  if not found or c.status <> 'active' or c.views_done >= c.views_target then raise exception 'LM_AD_UNAVAILABLE'; end if;
  if c.target_state is not null and c.target_state is distinct from p.state then raise exception 'LM_AD_UNAVAILABLE'; end if;
  if c.advertiser_id = v_uid then raise exception 'LM_AD_UNAVAILABLE'; end if;
  begin
    insert into public.view_sessions (user_id, campaign_id, view_date, device_fp, ip)
    values (v_uid, p_campaign, v_today, nullif(left(p_fp, 64), ''), v_ip)
    returning id into v_id;
  exception when unique_violation then
    raise exception 'LM_ALREADY_VIEWED';
  end;
  return json_build_object('session_id', v_id, 'seconds', s.view_seconds,
    'title', c.title, 'body', c.body, 'media_url', c.media_url);
end $$;

-- السؤال ما بيظهر قبل ما الوقت يعدّي حسب ساعة السيرفر
create or replace function public.get_question(p_session uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare v public.view_sessions; c public.campaigns; v_sec int;
begin
  select * into v from public.view_sessions where id = p_session and user_id = auth.uid();
  if not found or v.status <> 'started' then raise exception 'LM_BAD_SESSION'; end if;
  select view_seconds into v_sec from public.app_settings where id = 1;
  if now() - v.started_at < make_interval(secs => v_sec - 1) then raise exception 'LM_TOO_EARLY'; end if;
  select * into c from public.campaigns where id = v.campaign_id;
  return json_build_object('question', c.question, 'options', c.options);
end $$;

create or replace function public.complete_view(p_session uuid, p_answer int) returns json
language plpgsql security definer set search_path = public as $$
declare
  v public.view_sessions; c public.campaigns; s public.app_settings;
  v_reward bigint; v_charge bigint; v_lid bigint;
begin
  select * into v from public.view_sessions where id = p_session and user_id = auth.uid() for update;
  if not found or v.status <> 'started' then raise exception 'LM_BAD_SESSION'; end if;
  select * into s from public.app_settings where id = 1;
  if now() - v.started_at < make_interval(secs => s.view_seconds) then raise exception 'LM_TOO_EARLY'; end if;
  if now() - v.started_at > interval '15 minutes' then
    update public.view_sessions set status = 'void', completed_at = now() where id = v.id;
    return json_build_object('result', 'expired');
  end if;
  select * into c from public.campaigns where id = v.campaign_id for update;

  if p_answer is distinct from c.correct_index then
    update public.view_sessions set status = 'wrong', answer_index = p_answer, completed_at = now() where id = v.id;
    update public.campaigns set wrong_count = wrong_count + 1 where id = c.id;
    update public.profiles set wrong_count = wrong_count + 1, trust_score = greatest(0, trust_score - 3) where id = v.user_id;
    return json_build_object('result', 'wrong', 'correct_index', c.correct_index);
  end if;

  if c.status <> 'active' or c.views_done >= c.views_target then
    update public.view_sessions set status = 'void', answer_index = p_answer, completed_at = now() where id = v.id;
    return json_build_object('result', 'budget_ended');
  end if;

  v_reward := public._viewer_reward();
  v_charge := c.price_micros / c.views_target;
  insert into public.ledger (user_id, kind, bucket, amount_micros, ref_session, available_at)
  values (v.user_id, 'view_reward', 'pending', v_reward, v.id, now() + make_interval(days => s.hold_days))
  returning id into v_lid;
  update public.view_sessions set status = 'credited', answer_index = p_answer, completed_at = now(),
    reward_micros = v_reward, charge_micros = v_charge, reward_ledger_id = v_lid
  where id = v.id;
  update public.campaigns set views_done = views_done + 1, spent_micros = spent_micros + v_charge,
    status = case when views_done + 1 >= views_target then 'completed' else status end
  where id = c.id;
  update public.profiles set correct_count = correct_count + 1, trust_score = least(100, trust_score + 1)
  where id = v.user_id;
  return json_build_object('result', 'credited', 'reward_micros', v_reward,
    'has_link', (c.link_url is not null and c.link_url <> ''));
end $$;

create or replace function public.record_click(p_session uuid) returns text
language plpgsql security definer set search_path = public as $$
declare v public.view_sessions; v_link text;
begin
  select * into v from public.view_sessions where id = p_session and user_id = auth.uid() for update;
  if not found or v.status <> 'credited' then raise exception 'LM_BAD_SESSION'; end if;
  select link_url into v_link from public.campaigns where id = v.campaign_id;
  if not v.clicked then
    update public.view_sessions set clicked = true where id = v.id;
    update public.campaigns set clicks = clicks + 1 where id = v.campaign_id;
  end if;
  return v_link;
end $$;

-- ---------------------------------------------------------------------
-- 10) السحب
-- ---------------------------------------------------------------------
create or replace function public.request_withdrawal() returns json
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); p public.profiles; s public.app_settings; v_avail bigint; v_min bigint; v_id uuid;
begin
  if v_uid is null then raise exception 'LM_AUTH'; end if;
  select * into p from public.profiles where id = v_uid for update;
  select * into s from public.app_settings where id = 1;
  if p.status <> 'active' then raise exception 'LM_SUSPENDED'; end if;
  if p.trust_score < 30 then raise exception 'LM_LOW_TRUST'; end if;
  if p.payout_method is null or p.payout_address is null then raise exception 'LM_NO_PAYOUT'; end if;
  if exists (select 1 from public.withdrawals where user_id = v_uid and status = 'pending') then
    raise exception 'LM_PENDING_WITHDRAWAL';
  end if;
  select coalesce(sum(amount_micros), 0) into v_avail from public.ledger where user_id = v_uid and bucket = 'available';
  v_min := case p.payout_method when 'usdt' then s.min_withdraw_usdt_micros else s.min_withdraw_bankak_micros end;
  if v_avail < v_min then raise exception 'LM_BELOW_MIN'; end if;
  insert into public.withdrawals (user_id, amount_micros, method, address, payout_name, network)
  values (v_uid, v_avail, p.payout_method, p.payout_address, p.payout_name,
          case when p.payout_method = 'usdt' then s.usdt_network end)
  returning id into v_id;
  insert into public.ledger (user_id, kind, bucket, amount_micros, ref_withdrawal)
  values (v_uid, 'withdrawal', 'available', -v_avail, v_id);
  return json_build_object('id', v_id, 'amount_micros', v_avail);
end $$;

-- ---------------------------------------------------------------------
-- 11) المعلن
-- ---------------------------------------------------------------------
create or replace function public.save_campaign(p jsonb) returns json
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid(); v_role text; c public.campaigns; pk public.packages;
  v_opts text[]; v_id uuid := nullif(p->>'id', '')::uuid; v_code text;
begin
  if v_uid is null then raise exception 'LM_AUTH'; end if;
  select role into v_role from public.profiles where id = v_uid and status = 'active';
  if v_role not in ('advertiser','admin') then raise exception 'LM_NOT_ADVERTISER'; end if;
  select array_agg(left(trim(x), 60)) into v_opts
    from jsonb_array_elements_text(coalesce(p->'options', '[]'::jsonb)) x where trim(x) <> '';
  if coalesce(array_length(v_opts, 1), 0) not between 2 and 4 then raise exception 'LM_BAD_OPTIONS'; end if;
  if (p->>'link_url') is not null and p->>'link_url' <> '' and p->>'link_url' !~* '^https://' then
    raise exception 'LM_BAD_LINK';
  end if;
  if (p->>'media_url') is not null and p->>'media_url' <> '' and p->>'media_url' !~* '^https://' then
    raise exception 'LM_BAD_LINK';
  end if;

  if v_id is null then
    select * into pk from public.packages where id = p->>'package_id' and active;
    if not found then raise exception 'LM_BAD_PACKAGE'; end if;
    loop
      v_code := public._new_code('LM-');
      exit when not exists (select 1 from public.campaigns where code = v_code);
    end loop;
    insert into public.campaigns (code, advertiser_id, title, body, media_url, link_url, question, options,
      correct_index, target_state, package_id, views_target, price_micros)
    values (v_code, v_uid, trim(p->>'title'), left(coalesce(p->>'body', ''), 600),
      nullif(p->>'media_url', ''), nullif(p->>'link_url', ''), trim(p->>'question'), v_opts,
      (p->>'correct_index')::int, nullif(p->>'target_state', ''), pk.id, pk.views, pk.price_micros)
    returning * into c;
  else
    select * into c from public.campaigns where id = v_id and advertiser_id = v_uid for update;
    if not found then raise exception 'LM_NOT_FOUND'; end if;
    if c.status not in ('pending_payment','pending_review','rejected') then raise exception 'LM_LOCKED'; end if;
    update public.campaigns set
      title = trim(p->>'title'), body = left(coalesce(p->>'body', ''), 600),
      media_url = nullif(p->>'media_url', ''), link_url = nullif(p->>'link_url', ''),
      question = trim(p->>'question'), options = v_opts, correct_index = (p->>'correct_index')::int,
      target_state = nullif(p->>'target_state', ''),
      reject_reason = null,
      status = case when c.status = 'rejected' then
                 case when exists (select 1 from public.payments_in where campaign_id = c.id and status <> 'rejected')
                      then 'pending_review' else 'pending_payment' end
               else c.status end
    where id = c.id returning * into c;
  end if;
  return row_to_json(c);
end $$;

create or replace function public.submit_payment(p_campaign uuid, p_method text, p_amount_usd numeric,
  p_amount_sdg numeric, p_reference text) returns json
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); c public.campaigns; v_id uuid;
begin
  select * into c from public.campaigns where id = p_campaign and advertiser_id = v_uid for update;
  if not found then raise exception 'LM_NOT_FOUND'; end if;
  if c.status not in ('pending_payment','pending_review','rejected') then raise exception 'LM_LOCKED'; end if;
  if p_method not in ('bankak','usdt') then raise exception 'LM_BAD_METHOD'; end if;
  begin
    insert into public.payments_in (campaign_id, advertiser_id, method, amount_usd, amount_sdg, reference)
    values (c.id, v_uid, p_method, coalesce(p_amount_usd, 0), p_amount_sdg, trim(p_reference))
    returning id into v_id;
  exception when unique_violation then
    raise exception 'LM_DUPLICATE_REFERENCE';
  end;
  if c.status = 'pending_payment' then
    update public.campaigns set status = 'pending_review' where id = c.id;
  end if;
  return json_build_object('id', v_id);
end $$;

create or replace function public.set_campaign_paused(p_campaign uuid, p_paused boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.campaigns set status = case when p_paused then 'paused' else 'active' end
  where id = p_campaign and (advertiser_id = auth.uid() or public.is_admin())
    and status in ('active','paused');
  if not found then raise exception 'LM_LOCKED'; end if;
end $$;

create or replace function public.campaign_daily_stats(p_campaign uuid) returns table (
  day date, views bigint, wrong bigint, clicks bigint)
language sql stable security definer set search_path = public as $$
  select v.view_date, count(*) filter (where v.status = 'credited'), count(*) filter (where v.status = 'wrong'),
         count(*) filter (where v.clicked)
  from public.view_sessions v
  join public.campaigns c on c.id = v.campaign_id
  where v.campaign_id = p_campaign and (c.advertiser_id = auth.uid() or public.is_admin())
    and v.view_date >= public._today() - 29
  group by v.view_date order by v.view_date;
$$;

-- ---------------------------------------------------------------------
-- 12) تحرير الرصيد المعلّق بعد فترة التعليق (pg_cron بيناديها كل ساعة)
-- ---------------------------------------------------------------------
create or replace function public.release_matured_rewards() returns int
language plpgsql security definer set search_path = public as $$
declare r record; n int := 0;
begin
  for r in
    select l.id, l.user_id, l.amount_micros from public.ledger l
    join public.profiles p on p.id = l.user_id
    where l.kind = 'view_reward' and l.bucket = 'pending' and l.available_at <= now()
      and p.status = 'active' and p.trust_score >= 30
      and not exists (select 1 from public.ledger x where x.ref_ledger = l.id and x.kind in ('release','fraud_reversal'))
    order by l.id
    limit 20000
  loop
    insert into public.ledger (user_id, kind, bucket, amount_micros, ref_ledger)
    values (r.user_id, 'release', 'pending', -r.amount_micros, r.id),
           (r.user_id, 'release', 'available', r.amount_micros, r.id)
    on conflict do nothing;
    n := n + 1;
  end loop;
  return n;
end $$;

-- ---------------------------------------------------------------------
-- 13) لوحة الإدارة
-- ---------------------------------------------------------------------
create or replace function public._require_admin() returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'LM_NOT_ADMIN'; end if;
end $$;

create or replace function public.admin_overview() returns json
language plpgsql stable security definer set search_path = public as $$
begin
  perform public._require_admin();
  return json_build_object(
    'viewers', (select count(*) from public.profiles where role = 'viewer'),
    'advertisers', (select count(*) from public.profiles where role = 'advertiser'),
    'active_viewers_7d', (select count(distinct user_id) from public.view_sessions where view_date >= public._today() - 6),
    'views_today', (select count(*) from public.view_sessions where view_date = public._today() and status = 'credited'),
    'wrong_today', (select count(*) from public.view_sessions where view_date = public._today() and status = 'wrong'),
    'active_campaigns', (select count(*) from public.campaigns where status = 'active'),
    'pending_campaigns', (select count(*) from public.campaigns where status = 'pending_review'),
    'pending_payments', (select count(*) from public.payments_in where status = 'pending'),
    'pending_withdrawals', (select count(*) from public.withdrawals where status = 'pending'),
    'pending_withdrawals_micros', (select coalesce(sum(amount_micros), 0) from public.withdrawals where status = 'pending'),
    'income_usd', (select coalesce(sum(amount_usd), 0) from public.payments_in where status = 'confirmed'),
    'spent_micros', (select coalesce(sum(spent_micros), 0) from public.campaigns),
    'viewer_owed_micros', (select coalesce(sum(amount_micros), 0) from public.ledger),
    'paid_out_micros', (select coalesce(sum(amount_micros), 0) from public.withdrawals where status = 'paid'),
    'suspicious', (select count(*) from public.profiles where role = 'viewer' and trust_score < 60),
    'week', (select json_agg(json_build_object('day', d::date,
                'views', (select count(*) from public.view_sessions v where v.view_date = d::date and v.status = 'credited'),
                'wrong', (select count(*) from public.view_sessions v where v.view_date = d::date and v.status = 'wrong')) order by d)
             from generate_series(public._today() - 13, public._today(), interval '1 day') d)
  );
end $$;

create or replace function public.admin_confirm_payment(p_payment uuid, p_confirm boolean, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public._require_admin();
  update public.payments_in set status = case when p_confirm then 'confirmed' else 'rejected' end,
    admin_note = p_note, processed_at = now()
  where id = p_payment and status = 'pending';
  if not found then raise exception 'LM_NOT_FOUND'; end if;
end $$;

-- تفعيل الحملة: لازم دفعة مؤكدة، أو p_free = true (لحملاتك انت أو العرض المجاني)
create or replace function public.admin_approve_campaign(p_campaign uuid, p_free boolean default false)
returns void language plpgsql security definer set search_path = public as $$
declare c public.campaigns;
begin
  perform public._require_admin();
  select * into c from public.campaigns where id = p_campaign for update;
  if not found then raise exception 'LM_NOT_FOUND'; end if;
  if c.status not in ('pending_payment','pending_review','rejected') then raise exception 'LM_LOCKED'; end if;
  if not p_free and not exists (select 1 from public.payments_in where campaign_id = c.id and status = 'confirmed') then
    raise exception 'LM_NO_CONFIRMED_PAYMENT';
  end if;
  update public.campaigns set status = 'active', approved_at = now(), reject_reason = null,
    is_free = is_free or p_free
  where id = c.id;
end $$;

create or replace function public.admin_reject_campaign(p_campaign uuid, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public._require_admin();
  update public.campaigns set status = 'rejected', reject_reason = left(coalesce(p_reason, ''), 300)
  where id = p_campaign and status in ('pending_payment','pending_review','active','paused');
  if not found then raise exception 'LM_NOT_FOUND'; end if;
end $$;

create or replace function public.admin_mark_withdrawal(p_withdrawal uuid, p_paid boolean, p_ref text, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
declare w public.withdrawals; v_ref uuid; v_bonus bigint;
begin
  perform public._require_admin();
  select * into w from public.withdrawals where id = p_withdrawal and status = 'pending' for update;
  if not found then raise exception 'LM_NOT_FOUND'; end if;
  if p_paid then
    if coalesce(trim(p_ref), '') = '' then raise exception 'LM_REF_REQUIRED'; end if;
    update public.withdrawals set status = 'paid', tx_ref = trim(p_ref), admin_note = p_note, processed_at = now()
    where id = w.id;
    -- مكافأة الإحالة: بعد أول سحب مقبول للشخص الجديد، مرة واحدة
    select p.referred_by into v_ref from public.profiles p
      join public.profiles r on r.id = p.referred_by
      where p.id = w.user_id and r.role <> 'admin' and r.status = 'active';
    select referral_bonus_micros into v_bonus from public.app_settings where id = 1;
    if v_ref is not null and v_bonus > 0 then
      insert into public.ledger (user_id, kind, bucket, amount_micros, ref_user, note)
      values (v_ref, 'referral_bonus', 'available', v_bonus, w.user_id, 'مكافأة دعوة')
      on conflict do nothing;
    end if;
  else
    update public.withdrawals set status = 'rejected', admin_note = p_note, processed_at = now() where id = w.id;
    insert into public.ledger (user_id, kind, bucket, amount_micros, ref_withdrawal, note)
    values (w.user_id, 'withdrawal_reversal', 'available', w.amount_micros, w.id, p_note);
  end if;
end $$;

-- إيقاف حساب غشاش: بترجع كل مشاهداته للمعلنين وبتسحب أرباحه منها
create or replace function public.admin_void_user(p_user uuid, p_reason text)
returns int language plpgsql security definer set search_path = public as $$
declare v record; n int := 0; v_released boolean;
begin
  perform public._require_admin();
  update public.profiles set status = 'suspended', trust_score = 0 where id = p_user and role <> 'admin';
  if not found then raise exception 'LM_NOT_FOUND'; end if;
  for v in select * from public.view_sessions where user_id = p_user and status = 'credited' for update loop
    v_released := exists (select 1 from public.ledger where ref_ledger = v.reward_ledger_id and kind = 'release');
    insert into public.ledger (user_id, kind, bucket, amount_micros, ref_ledger, ref_session, note)
    values (p_user, 'fraud_reversal', case when v_released then 'available' else 'pending' end,
            -v.reward_micros, v.reward_ledger_id, v.id, left(p_reason, 200))
    on conflict do nothing;
    update public.view_sessions set status = 'refunded' where id = v.id;
    update public.campaigns set views_done = views_done - 1, spent_micros = spent_micros - v.charge_micros,
      status = case when status = 'completed' then 'active' else status end
    where id = v.campaign_id;
    n := n + 1;
  end loop;
  return n;
end $$;

create or replace function public.admin_set_user(p_user uuid, p_status text, p_trust int)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public._require_admin();
  update public.profiles set
    status = coalesce(p_status, status),
    trust_score = coalesce(least(100, greatest(0, p_trust)), trust_score)
  where id = p_user and role <> 'admin';
  if not found then raise exception 'LM_NOT_FOUND'; end if;
end $$;

create or replace function public.admin_suspicious() returns table (
  id uuid, email text, full_name text, trust_score int, status text, correct_count int, wrong_count int,
  shared_devices bigint, views_7d bigint, created_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public._require_admin();
  return query
    select p.id, p.email, p.full_name, p.trust_score, p.status, p.correct_count, p.wrong_count,
      (select count(distinct d2.user_id) from public.devices d
         join public.devices d2 on d2.fingerprint = d.fingerprint and d2.user_id <> p.id
        where d.user_id = p.id),
      (select count(*) from public.view_sessions v where v.user_id = p.id and v.view_date >= public._today() - 6),
      p.created_at
    from public.profiles p
    where p.role = 'viewer'
    order by p.trust_score asc, p.created_at desc
    limit 200;
end $$;

create or replace function public.admin_update_settings(p jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public._require_admin();
  update public.app_settings set
    daily_cap = coalesce((p->>'daily_cap')::int, daily_cap),
    view_seconds = coalesce((p->>'view_seconds')::int, view_seconds),
    price_per_view_micros = coalesce((p->>'price_per_view_micros')::bigint, price_per_view_micros),
    viewer_share_pct = coalesce((p->>'viewer_share_pct')::int, viewer_share_pct),
    hold_days = coalesce((p->>'hold_days')::int, hold_days),
    min_withdraw_usdt_micros = coalesce((p->>'min_withdraw_usdt_micros')::bigint, min_withdraw_usdt_micros),
    min_withdraw_bankak_micros = coalesce((p->>'min_withdraw_bankak_micros')::bigint, min_withdraw_bankak_micros),
    referral_bonus_micros = coalesce((p->>'referral_bonus_micros')::bigint, referral_bonus_micros),
    require_invite = coalesce((p->>'require_invite')::boolean, require_invite),
    sdg_per_usd = coalesce((p->>'sdg_per_usd')::numeric, sdg_per_usd),
    bankak_account = coalesce(p->>'bankak_account', bankak_account),
    bankak_name = coalesce(p->>'bankak_name', bankak_name),
    usdt_address = coalesce(p->>'usdt_address', usdt_address),
    usdt_network = coalesce(p->>'usdt_network', usdt_network),
    support_whatsapp = coalesce(p->>'support_whatsapp', support_whatsapp),
    updated_at = now()
  where id = 1;
end $$;

-- ---------------------------------------------------------------------
-- 14) الصلاحيات (RLS): كل زول يقرأ بياناته بس، والأدمن يقرأ الكل. الكتابة بالدوال بس.
-- ---------------------------------------------------------------------
alter table public.app_settings  enable row level security;
alter table public.packages      enable row level security;
alter table public.profiles      enable row level security;
alter table public.devices       enable row level security;
alter table public.campaigns     enable row level security;
alter table public.payments_in   enable row level security;
alter table public.view_sessions enable row level security;
alter table public.ledger        enable row level security;
alter table public.withdrawals   enable row level security;

revoke all on public.app_settings, public.packages, public.profiles, public.devices, public.campaigns,
  public.payments_in, public.view_sessions, public.ledger, public.withdrawals from anon, authenticated;
grant select on public.packages to anon, authenticated;
grant select on public.app_settings, public.profiles, public.campaigns, public.payments_in,
  public.view_sessions, public.ledger, public.withdrawals, public.devices to authenticated;

drop policy if exists settings_read on public.app_settings;
create policy settings_read on public.app_settings for select to authenticated using (true);
drop policy if exists packages_read on public.packages;
create policy packages_read on public.packages for select to anon, authenticated using (active or public.is_admin());
drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select to authenticated using (id = auth.uid() or public.is_admin());
drop policy if exists devices_read on public.devices;
create policy devices_read on public.devices for select to authenticated using (public.is_admin());
drop policy if exists campaigns_read on public.campaigns;
create policy campaigns_read on public.campaigns for select to authenticated using (advertiser_id = auth.uid() or public.is_admin());
drop policy if exists payments_read on public.payments_in;
create policy payments_read on public.payments_in for select to authenticated using (advertiser_id = auth.uid() or public.is_admin());
drop policy if exists sessions_read on public.view_sessions;
create policy sessions_read on public.view_sessions for select to authenticated using (user_id = auth.uid() or public.is_admin());
drop policy if exists ledger_read on public.ledger;
create policy ledger_read on public.ledger for select to authenticated using (user_id = auth.uid() or public.is_admin());
drop policy if exists withdrawals_read on public.withdrawals;
create policy withdrawals_read on public.withdrawals for select to authenticated using (user_id = auth.uid() or public.is_admin());

-- الدوال: نقفل الكل، ونفتح بس اللي المتصفح محتاجه
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.check_invite(text), public.public_stats(), public.is_admin() to anon, authenticated;
grant execute on function
  public.is_admin(), public.update_my_profile(jsonb), public.set_payout(text, text, text), public.register_device(text),
  public.my_dashboard(), public.list_ads(), public.start_view(uuid, text), public.get_question(uuid),
  public.complete_view(uuid, int), public.record_click(uuid), public.request_withdrawal(),
  public.save_campaign(jsonb), public.submit_payment(uuid, text, numeric, numeric, text),
  public.set_campaign_paused(uuid, boolean), public.campaign_daily_stats(uuid),
  public.admin_overview(), public.admin_confirm_payment(uuid, boolean, text),
  public.admin_approve_campaign(uuid, boolean), public.admin_reject_campaign(uuid, text),
  public.admin_mark_withdrawal(uuid, boolean, text, text), public.admin_void_user(uuid, text),
  public.admin_set_user(uuid, text, int), public.admin_suspicious(), public.admin_update_settings(jsonb)
to authenticated;
-- الدوال الجديدة مستقبلا ما تتفتح تلقائيا
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 15) صور الإعلانات (Storage): كل معلن يرفع في مجلده بس، والقراءة للكل
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ad-media', 'ad-media', true, 2097152, array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update set public = true, file_size_limit = 2097152,
  allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif'];

drop policy if exists "ad-media upload own folder" on storage.objects;
create policy "ad-media upload own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'ad-media' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "ad-media delete own" on storage.objects;
create policy "ad-media delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'ad-media' and (storage.foldername(name))[1] = auth.uid()::text);
