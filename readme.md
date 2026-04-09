# 🛡️ Ko‘p Omilli Biometrik Identifikatsiya Tizimi (Face & Voice)

Ushbu loyiha inson shaxsini ikki bosqichli biometrik ma'lumotlar — **Yuz (Face)** va **Ovoz (Voice)** orqali tasdiqlashga mo'ljallangan intellektual xavfsizlik tizimidir. Loyiha doirasida zamonaviy Sun'iy Intellekt algoritmlari va biometrik ma'lumotlarni birlashtirish (Fusion) mantiqi ishlab chiqilgan.

## 🌟 Loyiha Imkoniyatlari

- **Dual-Factor Authentication**: Shaxsni tasdiqlash uchun bir vaqtning o'zida yuz va ovoz tahlil qilinadi.
- **Robust Audio Processing**: FFmpeg integratsiyasi orqali har qanday audio formatlarni (WebM, OGG, WAV) xatosiz qayta ishlash.
- **Weighted Scoring (Fusion)**: Yuz va ovoz natijalarini vaznli ballash (masalan, 60/40 nisbat) orqali yakuniy qaror qabul qilish.
- **Real-time Interface**: Brauzer orqali veb-kamera va mikrofondan foydalangan holda jonli identifikatsiya.

## 🛠️ Texnologiyalar va Kutubxonalar

- **Backend**: Django, Django REST Framework.
- **Frontend**: React, TypeScript, Axios.
- **Biometriya (AI)**:
  - **DeepFace (Facenet)** — Yuz xususiyatlarini (embedding) ajratish uchun.
  - **SpeechBrain (ECAPA-TDNN)** — Ovoz barmoq izini olish uchun.
  - **Librosa** — Audio signallarni tahlil qilish uchun.
- **Preprocessing**: **FFmpeg** (Universal audio drayver).

## 📐 Tizim Arxitekturasi va Ishlash Mantig'i

1.  **Data Acquisition**: React interfeysi orqali rasm (JPEG) va audio (WAV) olinadi.
2.  **Preprocessing**: FFmpeg tizimi kelgan audioni AI model tushunadigan 16kHz Mono formatiga o'tkazadi.
3.  **Feature Extraction**:
    - Yuzdan 128 ta raqamli vektor (Embedding) olinadi.
    - Ovozdan 192 ta raqamli vektor (Embedding) olinadi.
4.  **Matching**: Yangi namunalar bazadagi namunalar bilan **Cosine Similarity** (Kosinus o'xshashligi) yordamida solishtiriladi.
5.  **Decision Making**: Ikki faktorning o'rtacha balli belgilangan chegaradan (Threshold, masalan 75%) yuqori bo'lsa, kirishga ruxsat beriladi.

## 🚀 O'rnatish va Ishga tushirish

### 1. Backendni tayyorlash

```bash
# Loyihani klonlash va papkaga kirish
cd multi-biometric-system

# Virtual muhitni yoqish
python -m venv venv
venv\Scripts\activate  # Windows uchun

# Kerakli kutubxonalarni o'rnatish
pip install -r requirements.txt
```
