# Saytni Vercel'ga qo'yish (bepul)

Bu yo'riqnoma saytni bepul **Vercel** xizmatiga qo'yishni ko'rsatadi. Natijada `mahorat-academy.vercel.app` kabi havola olasiz. U yerda **3D simulyator ham, mikrofon ham ishlaydi**.

Taxminan 10 daqiqa vaqt oladi. Telefonda ham qilsa bo'ladi, lekin kompyuterda osonroq.

---

## 1. Vercel'da ro'yxatdan o'ting

1. Brauzerda **https://vercel.com/signup** ni oching.
2. **Hobby** (bepul) tarifini tanlang va ismingizni yozing.
3. **Continue with GitHub** tugmasini bosing.
4. GitHub akkauntingiz bilan kiring (**Xushnudbek1606**).
5. GitHub «Vercel'ga ruxsat berasizmi?» deb so'raydi: **Authorize Vercel** ni bosing.

## 2. Loyihani ulang

1. Vercel'da **Add New… → Project** ni bosing.
2. **Import Git Repository** ro'yxatida `mahorat-academy` ko'rinmasa:
   - **Adjust GitHub App Permissions** (yoki **Configure GitHub App**) havolasini bosing.
   - **Only select repositories** ni tanlang va `mahorat-academy` ni belgilang.
   - **Save** ni bosing va Vercel'ga qayting.
3. `mahorat-academy` yonidagi **Import** tugmasini bosing.

## 3. Sozlamalar

Vercel ko'p narsani o'zi aniqlaydi. Faqat tekshiring:

| Maydon | Qiymat |
|---|---|
| **Framework Preset** | `Vite` |
| **Root Directory** | `./` (o'zgartirmang) |
| **Build Command** | `npm run build` |
| **Output Directory** | `dist` |
| **Install Command** | `npm install` |

**Environment Variables** bo'limi ixtiyoriy, hech narsa qo'shmasangiz ham bo'ladi. Bot havolasi kodda allaqachon `@mahorat_izohchi_bot`.

> ⚠️ Bu yerga hech qachon `ANTHROPIC_API_KEY` yoki boshqa maxfiy kalit qo'ymang. `VITE_` bilan boshlanadigan har qanday qiymat saytda hammaga ko'rinadi.

**Deploy** tugmasini bosing. 1–2 daqiqa kuting.

## 4. Tayyor

- «Congratulations!» yozuvi chiqadi. **Continue to Dashboard** ni bosing.
- **Domains** qatorida havola bor, masalan `mahorat-academy.vercel.app`. Shu havolani telefonda oching.
- Har safar GitHub'ga yangilik yuklanganda (men yuklaganimda ham) Vercel saytni **o'zi yangilaydi**.

## 5. Tekshirib ko'ring

1. **Simulyator:** «Birinchi smenangizni o'ynab ko'ring» → **3D** → **Boshlash**. Qurilish maydoni va usta ko'rinishi kerak.
2. **Mikrofon:** gapirish kerak bo'lgan joyda mikrofon tugmasini bosib turing. Brauzer ruxsat so'raydi, **Ruxsat berish** ni bosing.
3. **Ovoz:** iboralar yonidagi ▶ tugmasini bosing.

Telefonda ovoz chiqmasa: Sozlamalar → Til → Matnni o'qish (Google) bo'limida ingliz tili ovozini yuklab oling.

## Vercel'da nima ishlamaydi

Vercel faqat saytni ko'rsatadi, server qismi (`server/`) u yerda ishlamaydi. Shuning uchun:

- **Izohchi chati** faqat tayyor 42 ta iboradan javob beradi (saytda «Sinov rejimi» deb yozilgan).
- **Daraja testi** raqamni saqlay olmaydi. Natijani Telegram botga yuborishni taklif qiladi.

Bular ishlashi uchun keyinroq VPS server kerak bo'ladi (README'dagi «Backend» bo'limi).

## O'z domeningiz (keyinroq)

Domen sotib olganingizdan keyin (masalan `mahorat.uz`):

1. Vercel → loyiha → **Settings → Domains** → domeningizni yozib **Add** ni bosing.
2. Vercel ko'rsatgan DNS yozuvlarini (`A` yoki `CNAME`) domen sotib olgan joyingizda qo'shing.
3. Bir necha soatda domen ishlay boshlaydi, HTTPS o'zi yoqiladi.

Shundan keyin menga domenni ayting: saytdagi `[YOUR_DOMAIN]` joylarini to'ldiraman.
