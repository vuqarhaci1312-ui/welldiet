# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

## Müştəriyə uzaqdan göstərmə (iOS / Expo Go)

Uzaqdakı müştəri **Expo Go** ilə baxacaqsa internet üzərindən işləyən link lazımdır.

1. **Bir dəfə** (tunnel üçün) Expo hesabına giriş:
   ```bash
   npx expo login
   ```
2. Layihə qovluğunda tunnel ilə serveri işə sal:
   ```bash
   npm run start:tunnel
   ```
   və ya keş təmizləmə ilə:
   ```bash
   npm run start:tunnel:clear
   ```
3. Terminalda çıxan **QR kod**u və ya **link**i (`exp://...` / Expo Dev Tools) müştəriyə göndər.
4. Müştəri **App Store**-dan **Expo Go** yükləyib QR skan etsin və ya linki Expo Go-da açsın.
5. **Kompüterin açıq qalmalıdır** — serveri bağlayanda app müştəridə də dayanır.

> Eyni Wi‑Fi-də yoxdursa adi `npm start` (LAN) çox vaxt işləmir; **`start:tunnel` mütləqdir**.

### Tunnel xətası: `The "file" argument must be of type string. Received null`

**1) Windows:** `ngrok.exe` paketi quraşdırılmayıbsa yaranır. Layihədə `@expo/ngrok-bin-win32-x64` artıq `package.json`-dadır — bir də işlət:

```bash
npm install
```

Əgər **Mac**-dasan və eyni xəta çıxsa: `npm i @expo/ngrok-bin-darwin-arm64` (Apple Silicon) və ya `@expo/ngrok-bin-darwin-x64` (Intel).

**2) Köhnə `.env`:** Docker/cloud sətirləri (`METRO_CACHE_ROOT`, `EXPO_PACKAGER_HOSTNAME` …) — bax: **`.env.cloud.example`**.

**8081 məşğul:** digər Expo prosesini bağla və ya `npx expo start --tunnel --port 8082`.

---

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **app-example** directory and create a blank **app** directory where you can start developing.

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.
