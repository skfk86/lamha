# لمحة: موقع مشاهدة الإعلانات

موقع بيعرض إعلانات محلات سودانية. المعلن بيدفع $4 لكل 1000 مشاهدة مؤكدة، والمشاهد بياخد 40%.
ما فيه AdMob ولا أي شبكة إعلانات. كل تحريك للقروش (تأكيد دفع المعلن، وتحويل سحب المشاهد) يدوي من لوحة الإدارة.

## الملفات

| الملف | شنو |
|---|---|
| `index.html` | صفحة المشاهد: الإعلانات، العداد، السؤال، الرصيد، السحب، الدعوة |
| `advertiser.html` | صفحة المعلن: الباقات، إنشاء حملة، الدفع، التقارير |
| `admin.html` | لوحة الإدارة: مراجعة الحملات، تأكيد الدفعات، طلبات السحب، الحسابات المشبوهة، الإعدادات |
| `assets/` | التصميم المشترك والكود المشترك ووضع التجربة |
| `config.js` | بيتكتب تلقائيا وقت النشر. لو فاضي الموقع بيشتغل في وضع التجربة |
| `supabase/001_schema.sql` | الجداول والدوال والصلاحيات (بيتشغل أكتر من مرة بدون مشاكل) |
| `supabase/002_cron.sql` | تحرير الرصيد المعلّق كل ساعة |
| `supabase/003_make_admin.sql` | يخلي حسابك أدمن |
| `supabase/004_check.sql` | فحص سريع إن كل حاجة اتركبت |
| `.github/workflows/deploy.yml` | النشر التلقائي على GitHub Pages |

## تجربة سريعة بدون أي إعداد

افتح `index.html` في المتصفح من سيرفر محلي (مثلا `npx serve .`). الموقع بيشتغل ببيانات وهمية محفوظة في متصفحك.
للدخول التجريبي: `viewer@demo.sd` للمشاهد، `shop@demo.sd` للمعلن، وأي إيميل في `admin.html`. أي كلمة سر 8 حروف.

---

## خطوات التشغيل الحقيقي

### 1. Supabase

1. افتح [supabase.com](https://supabase.com) واعمل مشروع جديد (Region قريبة، مثلا Frankfurt).
2. من **SQL Editor** شغّل الملفات بالترتيب:
   - `supabase/001_schema.sql`
   - `supabase/002_cron.sql` (لو طلع خطأ: فعّل `pg_cron` من Database > Extensions وشغّله تاني)
3. من **Authentication > Sign In / Providers > Email**:
   - خلي **Confirm email** شغّال.
   - **Minimum password length**: 8.
4. من **Authentication > URL Configuration**:
   - **Site URL**: رابط موقعك، مثلا `https://skfk86.github.io/lamha/`
   - **Redirect URLs**: أضف التلاتة دي (بعد ما تغيّر الرابط لرابطك):
     ```
     https://skfk86.github.io/lamha/index.html
     https://skfk86.github.io/lamha/advertiser.html
     https://skfk86.github.io/lamha/admin.html
     ```
5. من **Project Settings > API** انسخ **Project URL** و **anon public key**.

### 2. GitHub

1. المستودع: لو خاص، GitHub Pages محتاج اشتراك مدفوع. عندك خيارين:
   - تخلي المستودع عام (الكود ما فيه أسرار، مفتاح anon مصمم يكون عام والحماية في قاعدة البيانات).
   - أو تنشر على Cloudflare Pages المجاني (شوف آخر الملف).
2. من **Settings > Secrets and variables > Actions > Variables** أضف:
   ```
   SUPABASE_URL        = https://xxxx.supabase.co
   SUPABASE_ANON_KEY   = eyJ...
   SITE_URL            = https://skfk86.github.io/lamha/
   ```
   و `TURNSTILE_SITE_KEY` اختياري (الخطوة 4).
3. من **Settings > Pages > Source** اختار **GitHub Actions**.
4. اعمل push على `main`، أو شغّل **Actions > Deploy > Run workflow**.

### 3. حساب الأدمن والإعدادات

1. افتح `index.html` في موقعك وسجّل حساب جديد **من غير كود دعوة** (أول حساب بس مسموح ليهو). أكّد الإيميل.
2. افتح `supabase/003_make_admin.sql`، غيّر الإيميل لإيميلك، وشغّله في SQL Editor.
3. ادخل `admin.html` وافتح **الإعدادات**، واملأ:
   - رقم حساب بنكك والاسم
   - عنوان USDT والشبكة
   - سعر الدولار بالجنيه
4. شغّل `supabase/004_check.sql`. كل السطور لازم تكون `true`.
5. من **نظرة عامة** في لوحة الإدارة انسخ رابط الدعوة وابدأ بيه.

### 4. (اختياري) Cloudflare Turnstile ضد البوتات في التسجيل

1. من لوحة Cloudflare > Turnstile اعمل Site بدومين موقعك. بتاخد Site Key و Secret Key.
2. في Supabase: **Authentication > Attack Protection > Enable Captcha protection**، اختار Turnstile وحط الـ Secret Key.
3. في GitHub أضف المتغير `TURNSTILE_SITE_KEY` وانشر تاني.

---

## طبقات الحماية من الغش

- العداد بيتحسب في السيرفر: السؤال ما بيظهر قبل الوقت، والإجابة ما بتتقبل قبله.
- الإجابة الغلط ما بتتحسب وبتنقّص الثقة.
- كل إعلان مرة واحدة في اليوم لكل حساب، وحد يومي لكل حساب ولكل جهاز ولكل شبكة.
- نسبة ثقة: تحت 60 الحد بيتقسم نص، وتحت 30 الحد صفر والسحب بيقيف.
- جهاز مشترك مع حسابات تانية بينقّص الثقة 25.
- عنوان السحب ما بيتكرر بين حسابين.
- الرصيد بيفضل معلّق 7 أيام، والأدمن يقدر يلغي أرباح حساب ويرجّع مشاهداته للمعلنين.
- التسجيل بالدعوة بس في البداية.

## النشر على Cloudflare Pages (لو المستودع خاص)

1. Cloudflare > Workers & Pages > Create > Pages > Connect to Git، واختار المستودع.
2. Build command:
   ```
   node -e 'require("fs").writeFileSync("config.js","window.LAMHA_CONFIG="+JSON.stringify({SUPABASE_URL:process.env.SUPABASE_URL||"",SUPABASE_ANON_KEY:process.env.SUPABASE_ANON_KEY||"",TURNSTILE_SITE_KEY:process.env.TURNSTILE_SITE_KEY||"",SITE_URL:process.env.SITE_URL||""})+";")'
   ```
3. Build output directory: `/`
4. أضف نفس المتغيرات في **Settings > Environment variables**.

## ملاحظات

- مشروع Supabase المجاني بيقيف لو ما في استخدام أسبوع. أي زيارة للموقع بتخليه شغّال، ولو وقف افتحه من لوحة Supabase.
- الصور بتترفع في bucket اسمه `ad-media`، حد 2 ميقا للصورة.
