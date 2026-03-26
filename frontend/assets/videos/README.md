# Qarşılama videosu

Öz hazırladığınız videonu buraya əlavə edin:

1. Fayl adı: **`welcome.mp4`**
2. Yol: `frontend/assets/videos/welcome.mp4`
3. `app/onboarding/index.tsx` faylında **`USE_LOCAL_WELCOME_VIDEO`** dəyərini **`true`** edin.

Alternativ: `.env` faylında uzaq URL:

```env
EXPO_PUBLIC_WELCOME_VIDEO_URL=https://sizin-server.com/video.mp4
```

`USE_LOCAL_WELCOME_VIDEO` false olanda əvvəlcə bu env, yoxdursa nümunə (internetdən) URL istifadə olunur.

**Davranış:** İlk açılışda video tam ekran **bir dəfə** oxunur; bitən kimi avtomatik olaraq **Başla** / **Artıq hesabım var** ekranı göstərilir.
