# حجت چت — Hujjat Chat

چت‌بات هوش مصنوعی شبیه ChatGPT، با Google Gemini API.

- نام اپ: **حجت چت** — Hujjat Chat
- Package ID: `com.qh.hujjatchat`
- نسخه: ۱٫۰٫۰
- زبان رابط: دری (RTL)، فونت وزیرمتن
- لوگو: لوگوی خود قیس (ربات با هدفون، آبی/نارنجی)

## چطور کار می‌کند؟

اپ با کلید **رایگان Gemini** خود کاربر کار می‌کند:

1. کاربر در Google AI Studio یک کلید رایگان می‌سازد: https://aistudio.google.com/apikey
2. کلید را در صفحهٔ تنظیمات اپ می‌چسباند و ذخیره می‌کند.
3. کلید فقط در localStorage همان موبایل می‌ماند و فقط به گوگل فرستاده می‌شود.
4. گپ‌ها هم در localStorage همان موبایل ذخیره می‌شوند.

مدل پیش‌فرض: `gemini-2.5-flash` (در تنظیمات قابل تغییر است).

بدون کلید یا بدون انترنت، اپ باز می‌شود ولی جواب نمی‌دهد — هیچ جواب ساختگی داده نمی‌شود.

## ساختن APK

```sh
npm install
npx cordova platform add android@15.1.0
npx cordova build android --debug
```

یا با GitHub Actions (`.github/workflows/build-apk.yml`) — بعد از هر push، APK ساخته می‌شود.

## فایل‌ها

- `www/index.html` — رابط گپ و تنظیمات
- `www/app.js` — منطق گپ و تماس با Gemini API
- `www/style.css` — تم روشن
- `www/logo.png` — لوگوی حجت چت
- `www/fonts/vazirmatn-400.woff2` — فونت وزیرمتن (آفلاین)
- `res/icon/android/` — آیکن‌های لانچر (legacy + adaptive)
- `config.xml`, `package.json`

ساخته شده توسط قیس حیدری و تیم QH VisionX
