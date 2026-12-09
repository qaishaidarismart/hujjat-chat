# حجت چت — گزارش ساخت (فاز ۱ و ۲)

تاریخ: ۹ دسامبر ۲۰۲۶ — ساخته شده توسط ایجنت ساخت، برای قیس حیدری.

## خلاصه

اپ وب کامل «حجت چت» (چت‌بات هوش مصنوعی شبیه ChatGPT) + اسکلت پروژهٔ Cordova آماده است.
APK ساخته نشده و چیزی آپلود نشده — آن کار با ایجنت اصلی است (GitHub Actions).

## فایل‌های ساخته‌شده

```
~/workspace/hujjat-chat/
├── README.md
├── REPORT.md            (همین فایل)
├── config.xml           (id: com.qh.hujjatchat, version 1.0.0)
├── package.json         (cordova ^13, cordova-android 15.1.0, cordova-plugin-inappbrowser ^5.0.0)
├── make_icons.py        (اسکریپت ساخت آیکن‌ها)
├── .github/workflows/build-apk.yml   (کپی‌شده از نگین، artifact: hujjat-chat-debug-apk)
├── res/
│   ├── icon.png                         (512×512)
│   └── icon/android/
│       ├── icon-mdpi.png    (48)   icon-hdpi.png   (72)
│       ├── icon-xhdpi.png   (96)   icon-xxhdpi.png (144)
│       ├── icon-xxxhdpi.png (192)
│       ├── foreground-mdpi.png (108)  foreground-hdpi.png (162)
│       ├── foreground-xhdpi.png (216) foreground-xxhdpi.png (324)
│       ├── foreground-xxxhdpi.png (432)
│       ├── background-mdpi.png (108)  background-hdpi.png (162)
│       ├── background-xhdpi.png (216) background-xxhdpi.png (324)
│       └── background-xxxhdpi.png (432)
└── www/
    ├── index.html       (رابط گپ + تنظیمات، RTL دری)
    ├── app.js           (منطق گپ و تماس با Gemini)
    ├── style.css        (تم روشن، آبی/نارنجی)
    ├── logo.png         (لوگوی حجت چت، ۵۱۲×۵۱۲، پس‌زمینه شفاف)
    ├── manifest.json
    └── fonts/vazirmatn-400.woff2   (فونت وزیرمتن، آفلاین)
```

## Package و نام

- Package ID: `com.qh.hujjatchat`
- نام اپ: حجت چت (Hujjat Chat)
- نسخه: ۱٫۰٫۰
- نویسنده: Qais Haidari — qaishaidari.smart@gmail.com

## مدل و Endpoint (تأییدشده با سند گوگل)

- Endpoint: `POST https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent`
- Header: `x-goog-api-key: <کلید کاربر>` + `Content-Type: application/json`
- Body: `{ systemInstruction: {parts:[{text}]}, contents: [...], generationConfig: {temperature: 0.7, maxOutputTokens: 2048} }`
- پاسخ خوانده می‌شود از: `candidates[0].content.parts[0].text`
- مدل پیش‌فرض: `gemini-2.5-flash` (در تنظیمات قابل تغییر است؛ مثلاً `gemini-2.5-flash-lite`)
- تاریخچه: ۵ گفت‌وگوی آخر (۱۰ پیام) به‌عنوان contents فرستاده می‌شود.
- دستور سیستمی: جواب به دری (لهجهٔ غزنی) بده، مگر کاربر به زبان دیگری بنویسد.
- سند بررسی‌شده در ۹ دسامبر ۲۰۲۶: https://ai.google.dev/gemini-api/docs و راهنمای مهاجرت
  https://ai.google.dev/gemini-api/docs/migrate-to-interactions
  — `generateContent` هنوز «fully supported» است؛ API تازهٔ Interactions برای توسعهٔ تازه پیشنهاد می‌شود.
- **تأیید زندهٔ Endpoint:** با یک کلید جعلی، هر دو مدل `gemini-2.5-flash` و `gemini-2.5-flash-lite`
  خطای `400 API_KEY_INVALID` دادند، نه `404` — یعنی Endpoint و نام مدل درست‌اند و فقط کلید نامعتبر بود.

## کلید API — چطور ذخیره می‌شود؟

- هیچ کلیدی در کد نیست و هیچ کلیدی ساخته/نوشته نشده است.
- کاربر کلید رایگان خودش را (از https://aistudio.google.com/apikey) در صفحهٔ تنظیمات اپ می‌چسباند.
- کلید فقط در `localStorage` همان موبایل ذخیره می‌شود (`hujjat.apiKey`) و فقط به
  `generativelanguage.googleapis.com` فرستاده می‌شود.
- در تنظیمات: ورودی رمزدار + دکمهٔ نشان/پنهان، اعتبارسنجی شکل کلید (با `AIza` شروع شود)،
  دکمهٔ حذف کلید، و نمایش «••••آخر ۴ حرف» برای اینکه معلوم باشد کلید ذخیره شده.
- قیس در ۹ دسامبر ~۱۸:۳۸ تأیید کرد که کلید را ساخته است («سپاس ساختم کلید اش را»)؛
  کلید در چت فرستاده نشده (درست است) — وقتی APK آماده شد، خودش در تنظیمات اپ می‌گذاردش.

## امکانات اپ

- گپ شبیه ChatGPT: پیام کاربر (راست، آبی) / جواب مدل (چپ، سفید)، نشان «در حال نوشتن...»
- ذخیرهٔ گپ در localStorage (تا ۱۰۰ پیام)؛ دکمهٔ «گپ تازه» برای پاک کردن
- دکمهٔ «کپی» روی هر جواب؛ پیشنهادهای آماده (چیپ‌ها) در حالت خالی
- Enter برای فرستادن، Shift+Enter برای خط تازه؛ ورودی خودکار بلند می‌شود
- صفحهٔ تنظیمات: کلید، نام مدل، راهنمای ۳ قدمی گرفتن کلید رایگان + دکمهٔ باز کردن AI Studio
- بنر راهنما وقتی کلیدی نیست؛ خطاهای ساده به دری (کلید غلط، سقف روزانه، نبود انترنت، مدل پیدا نشد)
- بدون کلید یا بدون انترنت: اپ باز می‌شود و صفحهٔ تنظیمات را نشان می‌دهد — هیچ جواب ساختگی داده نمی‌شود
- فونت وزیرمتن داخل اپ است (آفلاین کار می‌کند)

## خط اعتباری

در پایین صفحهٔ گپ و در صفحهٔ «درباره» در تنظیمات:
«ساخته شده توسط قیس حیدری و تیم QH VisionX»

## آیکن‌ها

- از لوگوی خود قیس ساخته شد: `~/workspace/user/files/20120_0_baq8.png` (ربات با هدفون، ۱۲۵۴×۱۲۵۴)
- دستور: ماسک دایره‌ای، ۶۰٪ اندازهٔ بوم، وسط، روی سفید — ۲۲٪ حاشیه
- legacy: ۴۸/۷۲/۹۶/۱۴۴/۱۹۲ — adaptive foreground: ۱۰۸/۱۶۲/۲۱۶/۳۲۴/۴۳۲ — background سفید همان اندازه‌ها
- `res/icon.png` ۵۱۲×۵۱۲؛ `www/logo.png` ۵۱۲×۵۱۲ شفاف برای سربرگ
- آیکن ۱۹۲ بررسی چشمی شد: نشان دایره‌ای وسط سفید، درست است.

## بررسی‌های انجام‌شده

- `node --check www/app.js` — درست
- `index.html` با HTML parser بررسی شد — هیچ تگ بازی نیست
- `config.xml` به‌عنوان XML درست است؛ `package.json` و `manifest.json` درست‌اند
- همهٔ ۲۱ فایل ارجاع‌شده موجود‌اند
- همهٔ ۲۰ شناسهٔ (id) که app.js استفاده می‌کند در index.html هست
- منطق خواندن پاسخ (candidates → parts → text) با شکل نمونهٔ سند گوگل تست شد — درست کار می‌کند
- هیچ رشتهٔ کلید واقعی در کد نیست (فقط بررسی پیشوند `AIza` و جای `AIza...`)

## چیزهای تست‌نشده

- **تماس زنده با Gemini با کلید واقعی** — کلیدی در دسترس نبود؛ وقتی APK آماده شد، قیس کلیدش را
  در تنظیمات می‌گذارد و یک پیام آزمایشی می‌فرستد. اگر خطا داد، پیام خطا به دری می‌گوید مشکل چیست.
- **ساخت APK** — فاز ۳ است (GitHub Actions). اسکلت و workflow آماده‌اند؛ باید `npm install` و بیلد
  در Actions تست شود.
- **اجرا روی موبایل واقعی** — در مرورگر دسکتاپ تست نشده است (ایجنت مرورگر زنده ندارد)؛
  ساختار www دقیقاً مثل نگین است که همان مسیر را رفته است.

## قدم بعدی برای ایجنت اصلی

1. کد را به گیت‌هاب ببر (پروژهٔ تازه، مثلاً `qaishaidarismart/hujjat-chat`) — آپلود از طریق مرورگر، مثل نگین.
2. Actions را اجرا کن، APK را از nightly.link بگیر و با aapt بررسی کن (package `com.qh.hujjatchat`، version 1.0.0).
3. APK را در Drive آپلود کن و لینک مستقیم بده (مثل نگین v2.3.0).
4. به قیس بگو کلیدش را در تنظیمات اپ بگذارد و یک پیام آزمایشی بفرستد.
