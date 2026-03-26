# WellDiet

## Mobil app (Expo) — müştəriyə demo

```bash
cd frontend
npm install
npx expo login          # tunnel üçün bir dəfə
npm run start:tunnel    # QR / link müştəriyə göndər
```

Ətraflı: [frontend/README.md](frontend/README.md) → bölmə **Müştəriyə uzaqdan göstərmə**.

## Tunnel — tam əmrlər (kopyala‑yapışdır)

Eyni Wi‑Fi olmadan Expo Go ilə uzaqdan baxmaq üçün Metro **tunnel** rejimində işləməlidir.

```bash
cd frontend
npm install

# 1) Hesab (bir dəfə kifayətdir)
npx expo login

# 2) Tunnel — istənilən biri
npm run start:tunnel
# və ya keş təmiz:
npm run start:tunnel:clear

# Eyni şey birbaşa:
npx expo start --tunnel
npx expo start --tunnel --clear
```

`package.json` içindəki `npm run tunnel` skripti `frontend/scripts/start-tunnel.js` vasitəsilə eyni `npx expo start --tunnel` əmrini işə salır (Windows-da `shell: true` ilə).

**Lokal `.env`:** Docker/cloud üçün yazılmış `METRO_CACHE_ROOT`, `EXPO_PACKAGER_HOSTNAME` sətirlərini aktiv etməyin — tunnel xətası verə bilər. Nümunə: [frontend/.env.cloud.example](frontend/.env.cloud.example).

**8081 məşğuldursa:** `npx expo start --tunnel --port 8082`
