# Nutrition Clinical Intelligence Platform

منصة ويب جاهزة للعمل على Netlify باستخدام Supabase فقط وبدون أي Backend Server.

## المميزات

- لوحة إدارة اشتراكات `admin.html`
- صفحة تحقق كود اشتراك `index.html`
- أداة تحليل غذائي `nutrition.html`
- أدوات سريرية `clinical.html`
- صفحة مصادر علمية `about.html`
- استيراد بيانات USDA FoodData Central عبر `import-foods.js`

## كيفية الإعداد

1. أنشئ مشروع جديد في Supabase.
2. انسخ `SUPABASE_URL` و `SUPABASE_ANON_KEY` من إعدادات المشروع.
3. أنشئ جدول `subscriptions` بالحقول:
   - `code` (text, primary key)
   - `customer_name` (text)
   - `subscription_type` (text)
   - `duration_days` (int)
   - `created_at` (timestamp)
   - `expires_at` (timestamp)
   - `status` (text)

4. أنشئ جدول `foods` بالحقول:
   - `id` (int, primary key)
   - `food_name` (text)
   - `calories` (numeric)
   - `protein` (numeric)
   - `fat` (numeric)
   - `carbohydrates` (numeric)
   - `fiber` (numeric)
   - `sugar` (numeric)
   - `iron` (numeric)
   - `calcium` (numeric)
   - `magnesium` (numeric)
   - `potassium` (numeric)
   - `sodium` (numeric)
   - `zinc` (numeric)
   - `phosphorus` (numeric)
   - `copper` (numeric)
   - `selenium` (numeric)
   - `manganese` (numeric)
   - `vitamin_a` (numeric)
   - `vitamin_c` (numeric)
   - `vitamin_d` (numeric)
   - `vitamin_e` (numeric)
   - `vitamin_k` (numeric)
   - `vitamin_b1` (numeric)
   - `vitamin_b2` (numeric)
   - `vitamin_b3` (numeric)
   - `vitamin_b5` (numeric)
   - `vitamin_b6` (numeric)
   - `vitamin_b7` (numeric)
   - `vitamin_b9` (numeric)
   - `vitamin_b12` (numeric)

## ربط Supabase بالمشروع

في الملف `supabase.js` ضع:

```js
export const SUPABASE_URL = 'https://YOUR_PROJECT_ID.supabase.co';
export const SUPABASE_ANON_KEY = 'YOUR_ANON_KEY';
```

## تشغيل السكربت لاستيراد البيانات

استخدم Node.js 18+ ثم شغّل:

```bash
USDA_API_KEY=your_usda_api_key SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co SUPABASE_KEY=your_service_role_key node import-foods.js
```

> من الأفضل استخدام مفتاح Service Role عند استيراد البيانات إلى Supabase.

## نشر على Netlify

1. اربط المجلد بالمشروع في Netlify.
2. اجعل `publish directory` هو مجلد المشروع نفسه.
3. لا يوجد بناء، لذا يمكن نشر المحتوى مباشرة.

## ملاحظة

- جميع الصفحات تعمل كواجهة ثابتة بدون أي خادم.
- بيانات الأغذية يجب أن تأتي من USDA FoodData Central عبر سكربت `import-foods.js`.
- تظهر المراجع على صفحة `about.html`.
