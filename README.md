<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Go Stay Coffee

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/425cadb9-7ea5-4be5-8623-073001553f7b

## تشغيل محلي

**Prerequisites:**  Node.js


1. تثبيت الاعتماديات: `npm install`
2. إنشاء ملف `.env.local` وإضافة رابط مشروع Supabase ومفتاح `anon` العام:

   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
   ```

   لا تضع مفتاح `service_role` أو كلمة مرور المدير في متغيرات `VITE_` أو ملفات التطبيق.
3. تشغيل التطبيق: `npm run dev`

## إعداد حساب المدير الرئيسي في Supabase

1. افتح **Supabase Dashboard → Authentication → Settings** وعطّل التسجيل العام للمستخدمين.
2. من **Authentication → Users** أنشئ مستخدماً واحداً يدوياً بالبريد الفعلي الذي ستستخدمه، وحدد كلمة مروره هناك. لا تُضمّن كلمة المرور في المستودع أو التطبيق. القيم الوصفية `[ضع بريد المدير هنا]` و`[ضع كلمة المرور هنا]` ليست بيانات اعتماد فعلية.
3. افتح **SQL Editor** وشغّل كامل الملف [`supabase/schema.sql`](./supabase/schema.sql).
4. بعد إنشاء المستخدم، عيّن مُعرّفه كمدير رئيسي بتشغيل الاستعلام التالي بعد استبدال البريد بعنوان المستخدم الفعلي:

   ```sql
   do $$
   declare
     admin_user_id uuid;
   begin
     select id into admin_user_id
     from auth.users
     where lower(email) = lower('YOUR_REAL_ADMIN_EMAIL');

     if admin_user_id is null then
       raise exception 'Auth user not found; create the user in Supabase Dashboard first.';
     end if;

     insert into private.super_admin (singleton, user_id)
     values (true, admin_user_id);
   end $$;
   ```

   يفشل الإدخال إذا كان المدير الرئيسي مضبوطاً مسبقاً؛ لا تحذف السجل أو تستبدله إلا عند تدوير صلاحية المدير من SQL Editor.
5. أعد تشغيل التطبيق، ثم افتح `#/admin` وسجّل الدخول بالبريد وكلمة المرور اللذين أعددتهما في Supabase.

التحقق من صلاحية المدير يتم من قاعدة البيانات عبر دالة `is_super_admin()` وسياسات RLS؛ تسجيل الدخول وحده لا يمنح صلاحيات الإدارة. لا يوجد حساب تجريبي أو تسجيل دخول بديل عند غياب Supabase أو تعذّر الاتصال. خزّن `.env.local` محلياً ولا ترفعه إلى Git.

## النظام المحاسبي

بعد إعداد مخطط Supabase وحساب المدير الرئيسي، شغّل [`supabase/migrations/20261226000000_accounting.sql`](./supabase/migrations/20261226000000_accounting.sql) مرة واحدة من SQL Editor. يضيف الترحيل دفتر العمليات، سجل التدقيق، دالة ملخصات محمية، وسياسات RLS ومخزناً خاصاً لفواتير المصروفات. ترحّل الطلبات السابقة كـ«مستحقة» لأن مخططها السابق لا يثبت الدفع؛ والطلبات الجديدة تُسجل آلياً مرة واحدة بقيد فريد، ثم يؤكد المدير التحصيل من لوحة المحاسبة. حذف طلب يلغي قيده ولا يمسح سجل التدقيق. إلغاء مصروف يغيّر حالته إلى «ملغي» مع الاحتفاظ بالقيد والفاتورة وسجل التغييرات.

إيرادات الحجوزات لا تُنشأ تلقائياً لعدم وجود سعر/وديعة في نموذج الحجز؛ يسجل المدير المبلغ المقبوض ويربطه بالحجز من شاشة المحاسبة. الربح المعروض نقدي (الإيرادات والمصروفات المدفوعة)، والمستحقات مفصولة. التقارير قابلة للتنزيل بصيغة CSV المتوافقة مع Excel أو الطباعة إلى PDF من المتصفح.

**الولاء:** لم يوجد في ملفات المشروع أو مخطط قاعدة البيانات الحالي نظام نقاط أو أرصدة أو استبدال. لذلك لا يغيّر الترحيل أي رصيد عميل ولا ينشئ نقاطاً افتراضية؛ أعمدة التتبع المحاسبي تبدأ بصفر إلى أن تُحدد قواعد الولاء ومصدره ويُنفذ تكامله الفعلي.

للعودة عن الترحيل دون حذف القيود أو سجل التدقيق أو ملفات الفواتير، شغّل [`supabase/rollback/20261226_accounting.sql`](./supabase/rollback/20261226_accounting.sql) يدوياً من SQL Editor (ملف rollback خارج مجلد migrations عمداً). يعطّل الترحيل التلقائي والوصول إلى الميزة، مع إبقاء بياناتها محفوظة.
