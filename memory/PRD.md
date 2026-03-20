# Velldiet - Holistik Sağlamlıq Transformasiyası Platforması

## Layihə Haqqında
Velldiet - fərdiləşdirilmiş dietik yemək çatdırılmasını, peşəkar sağlamlıq kouçinqini, fitness izlənməsini, psixi sağlamlıq dəstəyini və icma funksiyalarını birləşdirən React Native Expo mobil tətbiq.

## Texnoloji Stack
- **Frontend**: React Native + Expo SDK 54, TypeScript, Expo Router v3
- **Backend**: FastAPI (Python), Motor (async MongoDB driver)
- **Database**: MongoDB
- **AI**: OpenAI GPT-5.2 via emergentintegrations
- **Auth**: JWT (e-poçt/şifrə)

## Mərhələ 1 - MVP (Tamamlandı)

### Onboarding Axını (10 ekran)
1. Xoş Gəldin ekranı (qeydiyyat/giriş)
2. Hədəf seçimi (arıqlama/kökəlmə/sağlamlıq/forma)
3. Çəki daxiletmə (üfüqi xətkeş sürüşdürücü)
4. Boy daxiletmə (şaquli xətkeş + siluet)
5. Hədəf çəki (xətkeş + realistik hədəf)
6. Fəaliyyət səviyyəsi (5 seçim)
7. Qida tərcihləri (çip şəbəkəsi)
8. Yükləmə animasiyası
9. Fərdi plan açıqlanması (BMI, kalori, makro)
10. Paket seçimi (Əsas/Premium/Elite)

### 5 Tab Ekranı
- **Ana Səhifə**: Instagram Stories dairələr, Kalori halqaları, Su izləyicisi, Addım sayğacı, Çəki qeydiyyatı, Yemək önizləmə
- **Qidalanma**: Gündəlik yemək kartları (3 öğün), makro çubuqları, inqrediyentlər, allergen etiketlər, yemək təsdiqlənməsi
- **Fitnes**: Həftəlik məşq planı, məşq kartları, video kitabxanası, nəfəs məşqi
- **Ekspert Söhbəti**: 3 mütəxəssis (dietoloq, trener, psixoloq) + AI köməkçi (GPT-5.2)
- **Lent**: Feed kartları (elanlar, sağlamlıq ipucları, reseptlər, uğur hekayələri, çağırışlar)

### Profil Ekranı
- Transformasiya yolculuğu irəliləyişi
- BMI/BMR/TDEE kalkulyatoru
- Abunəlik, bildiriş, tema, dil tənzimləmələri
- Çıxış funksiyası

### Backend API-ləri
- Auth: register, login (JWT)
- User profile, onboarding data
- Daily tracking: water, weight, mood, steps
- Meals CRUD, confirm/skip
- Fitness plan, workout completion
- Chat messages + AI assistant
- Feed with likes

## Dizayn Sistemi
- **Arxa fon**: #FFFFFF (ağ)
- **Aksent**: #C5E84D (lime yaşıl)
- **Düymələr**: #1A2B3B (tünd teal)
- **Kartlar**: #F0FDF4 (yüngül yaşıl)
- **Pill-formalı** elementlər, xətkeş sürüşdürücülər, dairəvi irəliləyiş halqaları

## Gələcək Mərhələlər
- Mərhələ 2: Gamification (XP, nişanlar, seriyalar)
- Mərhələ 3: Canlı məşq izləyicisi, bədən ölçüləri
- Mərhələ 4: Bildiriş sistemi, Ramazan rejimi
- Mərhələ 5: Ödəniş inteqrasiyası, referans proqramı

## MOCKED İnteqrasiyalar
- Ödəniş/abunəlik (yalnız vizual)
- Ekspert çat cavabları (dietoloq/trener/psixoloq şablon cavablar)
- AI Çat GPT-5.2 ilə REAL işləyir
