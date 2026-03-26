import AsyncStorage from '@react-native-async-storage/async-storage';

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;
const API_BASE = `${BACKEND_URL}/api`;

async function getToken(): Promise<string | null> {
  return await AsyncStorage.getItem('auth_token');
}

export async function setToken(token: string): Promise<void> {
  await AsyncStorage.setItem('auth_token', token);
}

export async function clearToken(): Promise<void> {
  await AsyncStorage.removeItem('auth_token');
}

async function request(method: string, path: string, body?: any) {
  const token = await getToken();
  const headers: any = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const config: RequestInit = { method, headers };
  if (body) config.body = JSON.stringify(body);

  try {
    const res = await fetch(`${API_BASE}${path}`, config);
    const text = await res.text();

    let data;
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error('Server cavab vermir. Backend işləmir və ya URL yanlışdır.');
    }

    if (!res.ok) throw new Error(data.detail || 'Xəta baş verdi');
    return data;
  } catch (e: any) {
    if (e.message?.includes('Server cavab')) throw e;
    if (e.message?.includes('Network request failed') || e.message?.includes('fetch')) {
      throw new Error('Serverə qoşulmaq mümkün olmadı. Backend işləmir.');
    }
    throw e;
  }
}

/** Mock chat: tam “qəbul olundu” mətni yalnız sessiyanın ilk mesajında; təkrarlanmasın. */
const mockChatAutoAckCountByExpert: Record<string, number> = {};

const MOCK_TOKEN = 'mock_token_welldiet_2025';
const MOCK_USER = {
  id: 'mock_user_1',
  name: 'Test İstifadəçi',
  email: 'test@welldiet.az',
  phone: '+994 55 688 24 79',
  onboarding_complete: false,
};

const MOCK_PROFILE: any = {
  name: 'Test İstifadəçi',
  email: 'test@welldiet.az',
  phone: '+994 55 688 24 79',
  avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200',
  start_weight: 70.5,
  current_weight: 70.5,
  goal_weight: 62,
  height: 175,
  age: 28,
  gender: 'male',
  activity_level: 'moderate',
  joined_date: '2025-01-15',
  streak: 12,
  onboarding: { bmi: 23.0, bmr: 1680, tdee: 2100 },
  body_measurements: { waist: 82, chest: 96, hip: 102 },
  health_notes: 'Allergiya: fındıq. Xroniki xəstəlik: yoxdur.',
  analysis_files: [
    { id: 'af1', name: 'qan_analizi_fevral.pdf', uploaded_at: '2025-02-10' },
  ],
  active_service: 'month',
  service_label_az: '1 aylıq diet proqramı',
  /** Psixoloq / dəstək görüşləri (mövcud olduqda API doldurur) */
  psychologist_sessions_count: 0,
};

const MOCK_INBODY = {
  measured_at: '2025-03-15T10:30:00',
  weight_kg: 70.2,
  body_fat_pct: 22.4,
  muscle_mass_kg: 32.1,
  body_water_pct: 55.5,
  inbody_score: 78,
};

const MOCK_DIETITIANS = [
  {
    id: 'd1',
    name: 'Dr. Aytən Musayeva',
    title: 'Klinik Diyetoloq, PhD',
    avatar: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=200',
    rating: 4.9,
    bio_az: 'Endokrin pozulmalar və çəki idarəetməsi üzrə 12 illik təcrübə. İlk görüşdə InBody analizi.',
    address_az: 'Bakı, Nəsimi r., Mərkəzi klinika',
    session_minutes: 45,
  },
  {
    id: 'd2',
    name: 'Dr. Rəşad Quliyev',
    title: 'İdman diyetoloqu',
    avatar: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=200',
    rating: 4.8,
    bio_az: 'İdman qidalanması və bədən kompozisiyası. Yarışma hazırlığı üçün fərdi plan.',
    address_az: 'Bakı, Yasamal r., Wellness mərkəzi',
    session_minutes: 40,
  },
];

/** Görüş slotları — tarixlər bu gündən dinamik hesablanır (mock). */
const DIETITIAN_SLOT_TEMPLATES: Record<string, { time: string; offsetDays: number }[]> = {
  d1: [
    { time: '10:00', offsetDays: 1 },
    { time: '14:30', offsetDays: 1 },
    { time: '11:00', offsetDays: 2 },
  ],
  d2: [
    { time: '09:00', offsetDays: 2 },
    { time: '16:00', offsetDays: 2 },
  ],
};

const bookedSlotIds = new Set<string>();

interface MockAppointment {
  id: string;
  booking_id: string;
  dietitian_id: string;
  dietitian_name: string;
  slot_label_az: string;
  slot_id: string;
  date_iso: string;
}

let mockAppointmentsList: MockAppointment[] = [];

let mockNotificationSettings = {
  delivery_status: true,
  dietitian_message: true,
  appointment_reminder: true,
  order_updates: true,
};

export type NotificationHistoryItem = {
  id: string;
  category: 'promo' | 'order';
  title: string;
  body: string;
  created_at: string;
};

/** Demo tarixçə: yalnız sifariş/çatdırılma və kampaniya tipli mətnlər (xəbərdarlıq → kontekst → növbəti addım). */
function getMockNotificationHistory(): NotificationHistoryItem[] {
  const t = Date.now();
  const day = 86400000;
  const hour = 3600000;
  return [
    {
      id: 'n1',
      category: 'order',
      title: 'Təxminən 15 dəqiqəyə çatdırılır',
      body: 'Bu günün yemək qutunuz yoldadır. Kuryer ünvana yaxınlaşanda bir daha xəbər verəcəyik; çatdırılma statusunu Qidalanma ekranından izləyə bilərsiniz.',
      created_at: new Date(t - 25 * 60 * 1000).toISOString(),
    },
    {
      id: 'n2',
      category: 'order',
      title: 'Kuryer yola düşdü',
      body: 'Menyu qablaşdırıldı və çatdırılma başladı. Gözlənilən çatdırılma pəncərəsi: növbəti 20–35 dəqiqə. Qapı zəngi və ya təhlükəsiz buraxılma seçiminiz qüvvədədir.',
      created_at: new Date(t - 50 * 60 * 1000).toISOString(),
    },
    {
      id: 'n3',
      category: 'order',
      title: 'Mətbəxdə hazırlanır',
      body: 'Bu gün üçün sifarişiniz qəbul olundu və hazırlıq növbəsindədir. Çatdırılma adətən hazırlıq bitdən 45–70 dəqiqə sonra başlayır; dəqiq interval tətbiqdə yenilənəcək.',
      created_at: new Date(t - 2 * hour).toISOString(),
    },
    {
      id: 'n4',
      category: 'order',
      title: 'Çatdırıldı — zəhmət olmasa yoxlayın',
      body: 'Qutu ünvanınıza təhvil verildi. Soyuq komponentləri dərhal soyuducuya qoyun; istidə saxlanmalıları isə 2 saatdan çox otaq temperaturunda saxlamayın.',
      created_at: new Date(t - 1 * day + 3 * hour).toISOString(),
    },
    {
      id: 'n5',
      category: 'order',
      title: 'Sabahkı gün üçün son təsdiq vaxtı yaxınlaşır',
      body: 'Sabahın menyusu və çatdırılma ünvanı üçün dəyişiklik etmək istəyirsinizsə, bu gün axşam saat 20:00-a qədər Qidalanmada təsdiqləyin — belə mətbəx və marşrut düzgün planlanır.',
      created_at: new Date(t - 1 * day).toISOString(),
    },
    {
      id: 'n6',
      category: 'order',
      title: 'Çatdırılma pəncərəsi dəyişdi',
      body: 'Bu gün yüksək tələbat səbəbindən çatdırılma 11:45–12:15 aralığına keçirildi. Gözlədiyiniz üçün təşəkkür edirik; gecikmə barədə yenilik olarsa bildirəcəyik.',
      created_at: new Date(t - 3 * day).toISOString(),
    },
    {
      id: 'n7',
      category: 'order',
      title: 'Menyu əvəzetməniz qeydə alındı',
      body: 'Seçdiyiniz alternativ komponent növbəti çatdırılma günündə qutuda əks olunacaq. Allergen və pəhriz qeydləriniz profilinizə uyğun saxlanılır.',
      created_at: new Date(t - 5 * day).toISOString(),
    },
    {
      id: 'n8',
      category: 'promo',
      title: 'Yeni mövsüm menyusu — ilk baxış',
      body: 'Yüngül nahar seçimləri və mövsümi tərəvəz əsaslı günlər menyuya əlavə olunub. Növbəti həftə üçün seçiminizi əvvəlcədən etmək sizə daha çox çeşid qoyur.',
      created_at: new Date(t - 2 * day).toISOString(),
    },
    {
      id: 'n9',
      category: 'promo',
      title: 'Uzunmüddətli paket — daha az məşğuliyyət',
      body: 'Bir neçə həftəlik abunəlik ilə hər gün təkrar sifariş etmədən planlı çatdırılma əldə edə bilərsiniz. Paket müqayisəsi və ödəniş seçimləri Abunəlik tabındadır.',
      created_at: new Date(t - 6 * day).toISOString(),
    },
    {
      id: 'n10',
      category: 'promo',
      title: 'İcma və dietoloq məzmunu',
      body: 'Feed-də paylaşılan reseptlər, suallar və mütəxəssis cavablarını izləmək motivasiyanı artırır. Yeni yazılar üçün bildirişləri açıq saxlamağı unutmayın.',
      created_at: new Date(t - 9 * day).toISOString(),
    },
    {
      id: 'n11',
      category: 'promo',
      title: 'Promokod və xüsusi təkliflər',
      body: 'Aktiv kampaniya və promokod şərtləri vaxta və stoka görə dəyişə bilər. Yalnız tətbiqdə göstərilən təkliflər etibarlıdır — Abunəlik və ya ödəniş addımında yoxlayın.',
      created_at: new Date(t - 12 * day).toISOString(),
    },
  ];
}

const MOCK_WEIGHT_HISTORY = [
  { date: '2025-03-01', weight: 71.2 },
  { date: '2025-03-05', weight: 70.8 },
  { date: '2025-03-10', weight: 70.5 },
  { date: '2025-03-15', weight: 70.2 },
];

const MONTH_AZ = ['Yan', 'Fev', 'Mar', 'Apr', 'May', 'İyn', 'İyl', 'Avq', 'Sen', 'Okt', 'Noy', 'Dek'];
const WEEKDAY_AZ = ['B.e', 'Ç.a', 'Çər', 'C.a', 'Cüm', 'Şən', 'Baz'];

function isoFromDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function buildSlotsForDietitianRaw(d: { id: string }) {
  const tmpl = DIETITIAN_SLOT_TEMPLATES[d.id] || [];
  return tmpl.map((t, i) => {
    const day = new Date();
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() + t.offsetDays);
    const date = isoFromDate(day);
    const label_az = `${day.getDate()} ${MONTH_AZ[day.getMonth()]}, ${t.time}`;
    const id = `${d.id}_s${i}`;
    return { id, date, time: t.time, label_az };
  });
}

function buildSlotsForDietitian(d: { id: string }) {
  return buildSlotsForDietitianRaw(d).filter(sl => !bookedSlotIds.has(sl.id));
}

function labelShortDate(d: Date): string {
  return `${d.getDate()} ${MONTH_AZ[d.getMonth()]}`;
}

function lastNDates(n: number): Date[] {
  const arr: Date[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    arr.push(d);
  }
  return arr;
}

function getStatsSeriesMock(metric: string): any {
  const days = lastNDates(30);
  if (metric === 'weight') {
    let w = 71.6;
    const entries = days.map((d, i) => {
      w -= 0.045 + (i % 4) * 0.008 - (i % 6) * 0.01;
      const value = Math.round(w * 10) / 10;
      return { date_iso: isoFromDate(d), display: labelShortDate(d), value };
    });
    entries.forEach((e: any, i: number) => {
      e.delta = i === 0 ? 0 : Math.round((e.value - entries[i - 1].value) * 10) / 10;
    });
    return {
      metric: 'weight',
      title_az: 'Çəki — gün üzrə',
      unit: 'kq',
      entries,
    };
  }
  if (metric === 'calories') {
    let base = 1980;
    const entries = days.map((d, i) => {
      base += (i % 5) * 12 - 25;
      const value = Math.min(2300, Math.max(1650, Math.round(base)));
      return { date_iso: isoFromDate(d), display: labelShortDate(d), value };
    });
    entries.forEach((e: any, i: number) => {
      e.delta = i === 0 ? 0 : e.value - entries[i - 1].value;
    });
    return { metric: 'calories', title_az: 'Kalori (istehlak) — gün üzrə', unit: 'kkal', entries };
  }
  if (metric === 'water') {
    const entries = days.map((d, i) => {
      const value = 4 + (i % 5) + (i % 3);
      return { date_iso: isoFromDate(d), display: labelShortDate(d), value: Math.min(10, value) };
    });
    entries.forEach((e: any, i: number) => {
      e.delta = i === 0 ? 0 : e.value - entries[i - 1].value;
    });
    return { metric: 'water', title_az: 'Su — stəkan üzrə', unit: 'stəkan', entries };
  }
  if (metric === 'steps') {
    const entries = days.map((d, i) => {
      const value = 3200 + (i % 7) * 450 + (i % 4) * 200;
      return { date_iso: isoFromDate(d), display: labelShortDate(d), value };
    });
    entries.forEach((e: any, i: number) => {
      e.delta = i === 0 ? 0 : e.value - entries[i - 1].value;
    });
    return { metric: 'steps', title_az: 'Addımlar — gün üzrə', unit: 'addım', entries };
  }
  if (metric === 'summary') {
    let w = 1980;
    const entries = days.map((d, i) => {
      w += (i % 5) * 10 - 20;
      const calories = Math.min(2250, Math.max(1680, Math.round(w)));
      const water = 4 + (i % 5);
      const steps = 3000 + (i % 8) * 500;
      return {
        date_iso: isoFromDate(d),
        display: labelShortDate(d),
        calories,
        water_glasses: Math.min(9, water),
        steps,
      };
    });
    return { metric: 'summary', title_az: 'Bu gün — son günlər (kalori, su, addım)', unit: '', entries };
  }
  if (metric === 'consistency') {
    const entries = days.map((d, i) => {
      const value = 78 + (i % 9) + (i % 4) * 2;
      return { date_iso: isoFromDate(d), display: labelShortDate(d), value: Math.min(98, value) };
    });
    entries.forEach((e: any, i: number) => {
      e.delta = i === 0 ? 0 : e.value - entries[i - 1].value;
    });
    return { metric: 'consistency', title_az: 'Diet davamlılığı — gün üzrə', unit: '%', entries };
  }
  if (metric === 'plan_calories') {
    const entries = days.map((d, i) => {
      const rot = PLAN_ROTATION[i % PLAN_ROTATION.length];
      const value = rot.reduce((s, m) => s + m.calories, 0);
      return { date_iso: isoFromDate(d), display: labelShortDate(d), value };
    });
    entries.forEach((e: any, i: number) => {
      e.delta = i === 0 ? 0 : e.value - entries[i - 1].value;
    });
    return { metric: 'plan_calories', title_az: 'Plan üzrə gündəlik kalori', unit: 'kkal', entries };
  }
  if (metric === 'measurements') {
    let bel = 84;
    let sine = 98;
    let hip = 104;
    const entries = days.filter((_, i) => i % 3 === 0).map(d => {
      bel -= 0.2;
      sine -= 0.15;
      hip -= 0.18;
      return {
        date_iso: isoFromDate(d),
        display: labelShortDate(d),
        waist: Math.round(bel * 10) / 10,
        chest: Math.round(sine * 10) / 10,
        hip: Math.round(hip * 10) / 10,
      };
    });
    return { metric: 'measurements', title_az: 'Bədən ölçüləri — tarix üzrə', unit: 'sm', entries };
  }
  if (metric === 'bmi') {
    let b = 23.4;
    const entries = days.map((d, i) => {
      b += (i % 5) * 0.02 - 0.03;
      const value = Math.round(b * 10) / 10;
      return { date_iso: isoFromDate(d), display: labelShortDate(d), value };
    });
    entries.forEach((e: any, i: number) => {
      e.delta = i === 0 ? 0 : Math.round((e.value - entries[i - 1].value) * 10) / 10;
    });
    return { metric: 'bmi', title_az: 'BMI — gün üzrə', unit: '', entries };
  }
  return { metric: 'unknown', title_az: 'Məlumat yoxdur', unit: '', entries: [] };
}

function parseYmd(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

function enumerateDaysInclusive(start: Date, end: Date): Date[] {
  const out: Date[] = [];
  const a = new Date(start);
  a.setHours(0, 0, 0, 0);
  const b = new Date(end);
  b.setHours(0, 0, 0, 0);
  if (a > b) return [];
  const cur = new Date(a);
  while (cur <= b) {
    out.push(new Date(cur));
    cur.setDate(cur.getDate() + 1);
  }
  return out;
}

const MOCK_BREAKS_POOL = [
  { date_iso: '2024-11-12', display: '12 Noy', note_az: 'Restoranda əlavə desert' },
  { date_iso: '2024-12-03', display: '3 Dek', note_az: 'Qəlyanaltı plandan kənar' },
  { date_iso: '2025-01-08', display: '8 Yan', note_az: 'Şirniyyat' },
  { date_iso: '2025-02-02', display: '2 Fev', note_az: 'Şam yeməyi gecikdi' },
  { date_iso: '2025-03-02', display: '2 Mar', note_az: 'Qəlyanaltı plandan kənar' },
  { date_iso: '2025-03-09', display: '9 Mar', note_az: 'Şam yeməyi buraxıldı' },
  { date_iso: '2025-03-14', display: '14 Mar', note_az: 'Əlavə kalori (tort)' },
];

function getProgressDetailMock(fromIso?: string, toIso?: string): any {
  const end = toIso ? parseYmd(toIso) : new Date();
  end.setHours(0, 0, 0, 0);
  const start = fromIso ? parseYmd(fromIso) : new Date(end);
  if (!fromIso) {
    start.setDate(end.getDate() - 29);
  }
  start.setHours(0, 0, 0, 0);
  if (start > end) {
    return {
      title_az: 'Proqres izləmə — ətraflı',
      range: { from: isoFromDate(end), to: isoFromDate(end) },
      weight: { unit: 'kq', entries: [] },
      consistency: { unit: '%', entries: [] },
      breaks: [],
    };
  }
  const maxDays = 366;
  const days = enumerateDaysInclusive(start, end);
  const limited = days.length > maxDays ? days.slice(-maxDays) : days;
  const rangeStart = limited[0] || start;
  const rangeEnd = limited[limited.length - 1] || end;

  let w = 72.2 + (limited.length % 7) * 0.05;
  const weightEntries = limited.map((d, i) => {
    w -= 0.032 + (i % 5) * 0.004 - (i % 4) * 0.003;
    const value = Math.round(w * 10) / 10;
    return { date_iso: isoFromDate(d), display: labelShortDate(d), value };
  });
  weightEntries.forEach((e: any, i: number) => {
    e.delta = i === 0 ? 0 : Math.round((e.value - weightEntries[i - 1].value) * 10) / 10;
  });

  let c = 80 + (limited.length % 3);
  const consistencyEntries = limited.map((d, i) => {
    c += (i % 6) * 0.8 - (i % 4) * 0.5;
    const value = Math.min(98, Math.max(72, Math.round(c)));
    return { date_iso: isoFromDate(d), display: labelShortDate(d), value };
  });
  consistencyEntries.forEach((e: any, i: number) => {
    e.delta = i === 0 ? 0 : e.value - consistencyEntries[i - 1].value;
  });

  const fromS = isoFromDate(rangeStart);
  const toS = isoFromDate(rangeEnd);
  const breaks = MOCK_BREAKS_POOL.filter(b => b.date_iso >= fromS && b.date_iso <= toS).sort((a, b) => a.date_iso.localeCompare(b.date_iso));
  if (breaks.length === 0 && limited.length > 3) {
    const mid = limited[Math.floor(limited.length / 2)];
    breaks.push({
      date_iso: isoFromDate(mid),
      display: labelShortDate(mid),
      note_az: 'Bu tarix aralığında qeydə alınmış nümunə pozma',
    });
  }

  return {
    title_az: 'Proqres izləmə — ətraflı',
    range: { from: fromS, to: toS },
    weight: { unit: 'kq', entries: weightEntries },
    consistency: { unit: '%', entries: consistencyEntries },
    breaks,
  };
}

function mondayOfWeek(d: Date): Date {
  const copy = new Date(d);
  const day = copy.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diff);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

const PLAN_ROTATION = [
  [
    { type: 'breakfast', name: 'Yulaf sıyığı, banan və bal', calories: 380 },
    { type: 'lunch', name: 'Toyuq döşü, düyü və salat', calories: 520 },
    { type: 'dinner', name: 'Qızardılmış somon və tərəvəz', calories: 450 },
  ],
  [
    { type: 'breakfast', name: 'Protein pankeyk və giləmeyvə', calories: 410 },
    { type: 'lunch', name: 'Qırmızı mercimek şorbası, çörək', calories: 480 },
    { type: 'dinner', name: 'Hinduşka filesi, brokkoli', calories: 440 },
  ],
  [
    { type: 'breakfast', name: 'Yumurta, avokado, tam buğda çörək', calories: 395 },
    { type: 'lunch', name: 'Quşu salatı, zeytun yağı', calories: 510 },
    { type: 'dinner', name: 'Tofu wok, düyü', calories: 465 },
  ],
  [
    { type: 'breakfast', name: 'Qatıq, qranola, alma', calories: 360 },
    { type: 'lunch', name: 'Balıq filesi, qarışıq salat', calories: 530 },
    { type: 'dinner', name: 'Toyuq köftəsi, tərəvəz', calories: 455 },
  ],
  [
    { type: 'breakfast', name: 'Omlet, pomidor, pendir', calories: 385 },
    { type: 'lunch', name: 'Borş, ət ilə', calories: 490 },
    { type: 'dinner', name: 'İndoneziya toyuğu, düyü', calories: 520 },
  ],
  [
    { type: 'breakfast', name: 'Smoothie (ispanaq, banan)', calories: 320 },
    { type: 'lunch', name: 'Dəniz məhsulları salatı', calories: 540 },
    { type: 'dinner', name: 'Mal əti, kartof püresi', calories: 580 },
  ],
  [
    { type: 'breakfast', name: 'Kasha, gilas', calories: 340 },
    { type: 'lunch', name: 'Pizza (nazik xəmir), salat', calories: 620 },
    { type: 'dinner', name: 'Şorba, toyuq filesi', calories: 420 },
  ],
];

function getMockMealWeek() {
  const mon = mondayOfWeek(new Date());
  const now = new Date();
  const days: any[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(mon);
    d.setDate(mon.getDate() + i);
    const wd = d.getDay();
    const idx = wd === 0 ? 6 : wd - 1;
    const y = d.getFullYear();
    const mo = String(d.getMonth() + 1).padStart(2, '0');
    const da = String(d.getDate()).padStart(2, '0');
    const date_iso = `${y}-${mo}-${da}`;
    const meals = PLAN_ROTATION[i % PLAN_ROTATION.length].map((m, j) => ({
      ...m,
      id: `plan_${date_iso}_${j}`,
    }));
    const is_today =
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate();
    days.push({
      date_iso,
      day: d.getDate(),
      month: d.getMonth() + 1,
      month_label: MONTH_AZ[d.getMonth()],
      weekday_short: WEEKDAY_AZ[idx],
      is_today,
      calories_total: meals.reduce((s, m) => s + m.calories, 0),
      meals,
    });
  }
  const ys = mon.getFullYear();
  const ms = String(mon.getMonth() + 1).padStart(2, '0');
  const ds = String(mon.getDate()).padStart(2, '0');
  return { week_start: `${ys}-${ms}-${ds}`, days };
}

let mockWaterGlasses = 0;

const MOCK_MEALS = [
  {
    id: 'meal_1', type: 'breakfast', name: 'Yulaf sıyığı, banan və bal',
    calories: 380, protein: 12, carbs: 62, fat: 8,
    image: 'https://images.unsplash.com/photo-1517673400267-0251440c45dc?w=400',
    status: 'pending', delivery_status: 'preparing',
    ingredients: ['Yulaf', 'Banan', 'Bal', 'Badam südü'],
    allergens: [],
  },
  {
    id: 'meal_2', type: 'lunch', name: 'Toyuq döşü, düyü və salat',
    calories: 520, protein: 42, carbs: 55, fat: 12,
    image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400',
    status: 'pending', delivery_status: 'on_way',
    ingredients: ['Toyuq döşü', 'Əsmər düyü', 'Salat yarpağı', 'Pomidor', 'Xiyar'],
    allergens: [],
  },
  {
    id: 'meal_3', type: 'dinner', name: 'Qızardılmış somon və tərəvəz',
    calories: 450, protein: 38, carbs: 22, fat: 18,
    image: 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?w=400',
    status: 'pending', delivery_status: 'delivered',
    ingredients: ['Somon filesi', 'Brokkoli', 'Havuc', 'Zeytun yağı'],
    allergens: ['Balıq'],
  },
];

let mockMealsState = MOCK_MEALS.map(m => ({ ...m }));

function getMockDaily() {
  let calConsumed = 0, protConsumed = 0, carbConsumed = 0, fatConsumed = 0;
  for (const m of mockMealsState) {
    if (m.status === 'eaten') {
      calConsumed += m.calories;
      protConsumed += m.protein;
      carbConsumed += m.carbs;
      fatConsumed += m.fat;
    }
  }
  return {
    calories_target: 2035,
    calories_consumed: calConsumed,
    protein_target: 152,
    protein_consumed: protConsumed,
    carb_target: 254,
    carb_consumed: carbConsumed,
    fat_target: 45,
    fat_consumed: fatConsumed,
    water_glasses: mockWaterGlasses,
    exercise_burn: 0,
    steps: 3240,
    days_remaining: 166,
    mood: null,
  };
}

const MOCK_FEED = [
  {
    id: 'f1', type: 'recipe', author: 'WellDiet Reseptlər',
    title: 'Protein dolu səhər yeməyi resepti',
    text: 'Yulaf, yoğurt və meyvə ilə hazırlanan bu səhər yeməyi gününüzü enerjili başlatmaq üçün əladır. Cəmi 10 dəqiqəyə hazırdır!',
    likes: 234, image: 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=800',
  },
  {
    id: 'f2', type: 'success_story', author: 'Nigar Hüseynli',
    title: '3 ayda 12 kq arıqladım!',
    text: 'WellDiet ilə həyatım dəyişdi. Düzgün qidalanma planı və motivasiya ilə hədəfimə çatdım.',
    likes: 567, image: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800',
  },
  {
    id: 'f3', type: 'health_tip', author: 'Dr. Əli Həsənov',
    title: 'Gündə 2 litr su için',
    text: 'Kifayət qədər su içmək metabolizmanı sürətləndirir, dərinin sağlamlığını artırır və enerji səviyyənizi yüksəldir.',
    likes: 189, image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=800',
  },
  {
    id: 'f4', type: 'motivation', author: 'WellDiet Motivasiya',
    title: 'Hər addım vacibdir!',
    text: 'Böyük dəyişikliklər kiçik addımlarla başlayır. Bu gün atdığınız hər addım sabah sizə təşəkkür edəcək.',
    likes: 412, image: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=800',
  },
  {
    id: 'f5', type: 'challenge', author: 'WellDiet Çağırış',
    title: '7 günlük su çağırışı',
    text: 'Bu həftə hər gün ən az 8 stəkan su içməyə çalışın. Orqanizminizin nə qədər dəyişdiyini görəcəksiniz!',
    likes: 98, image: 'https://images.unsplash.com/photo-1498837167922-ddd27525d352?w=800',
  },
];

async function mockRequest(method: string, path: string, body?: any): Promise<any> {
  await new Promise(r => setTimeout(r, 200));

  if (path === '/auth/register') {
    return {
      token: MOCK_TOKEN,
      user: {
        ...MOCK_USER,
        name: body?.name,
        email: body?.email,
        phone: body?.phone ?? MOCK_USER.phone,
      },
    };
  }
  if (path === '/auth/login') {
    return { token: MOCK_TOKEN, user: { ...MOCK_USER, onboarding_complete: true } };
  }
  if (path === '/user/profile') {
    if (method === 'PUT') {
      Object.assign(MOCK_PROFILE, body);
      if (body?.body_measurements) {
        MOCK_PROFILE.body_measurements = {
          ...MOCK_PROFILE.body_measurements,
          ...body.body_measurements,
        };
      }
      return { ...MOCK_PROFILE };
    }
    return { ...MOCK_PROFILE };
  }
  if (path === '/user/inbody') return { ...MOCK_INBODY };
  if (path === '/dietitians') {
    return MOCK_DIETITIANS.map(d => ({ ...d, slots: buildSlotsForDietitian(d) }));
  }
  if (path === '/appointments' && method === 'GET') {
    return mockAppointmentsList.map(a => ({ ...a }));
  }
  if (path === '/appointments/book' && method === 'POST') {
    const { dietitian_id, slot_id } = body || {};
    const d = MOCK_DIETITIANS.find(x => x.id === dietitian_id);
    if (!d) return { success: false, error: 'not_found' };
    const raw = buildSlotsForDietitianRaw(d);
    const slot = raw.find(s => s.id === slot_id);
    if (!slot) return { success: false, error: 'invalid_slot' };
    if (bookedSlotIds.has(slot_id)) return { success: false, error: 'already_booked' };
    bookedSlotIds.add(slot_id);
    const booking_id = `BK-${Date.now().toString(36)}`;
    const ap: MockAppointment = {
      id: `ap-${Date.now()}`,
      booking_id,
      dietitian_id,
      dietitian_name: d.name,
      slot_label_az: slot.label_az,
      slot_id,
      date_iso: slot.date,
    };
    mockAppointmentsList.push(ap);
    return { success: true, booking_id, appointment: ap };
  }
  if (path === '/appointments/cancel' && method === 'POST') {
    const id = (body as any)?.appointment_id as string | undefined;
    if (!id) return { success: false, error: 'missing_id' };
    const idx = mockAppointmentsList.findIndex(a => a.id === id || a.booking_id === id);
    if (idx < 0) return { success: false, error: 'not_found' };
    const ap = mockAppointmentsList[idx];
    bookedSlotIds.delete(ap.slot_id);
    mockAppointmentsList.splice(idx, 1);
    return { success: true };
  }
  if (path === '/user/service' && method === 'POST') {
    const t = body?.type as string;
    const labels: Record<string, string> = {
      sample: 'Nümunə menyu (1 gün)',
      week: '1 həftəlik diet proqramı',
      month: '1 aylıq diet proqramı',
    };
    MOCK_PROFILE.active_service = t;
    MOCK_PROFILE.service_label_az = labels[t] || t;
    return { success: true, active_service: t, service_label_az: MOCK_PROFILE.service_label_az };
  }
  if (path === '/user/progress') {
    const start = MOCK_PROFILE.start_weight || 70.5;
    const cur = MOCK_PROFILE.current_weight || 70.2;
    return {
      weight_change_kg: Math.round((start - cur) * 10) / 10,
      diet_consistency_pct: 87,
      diet_breaks_count: 3,
      weight_history: MOCK_WEIGHT_HISTORY.map(x => ({ ...x })),
    };
  }
  if (path === '/notifications/settings') {
    if (method === 'PUT') {
      mockNotificationSettings = { ...mockNotificationSettings, ...body };
      return { ...mockNotificationSettings };
    }
    return { ...mockNotificationSettings };
  }
  if (path === '/notifications' && method === 'GET') {
    return getMockNotificationHistory();
  }
  if (path === '/complaints' && method === 'POST') {
    return { success: true, ticket_id: `CMP-${Date.now().toString(36).toUpperCase()}`, has_image: !!body?.image_uri };
  }
  if (path === '/daily/weight-history') return MOCK_WEIGHT_HISTORY.map(x => ({ ...x }));
  if (path.startsWith('/stats/progress-detail')) {
    const qIdx = path.indexOf('?');
    const qs = qIdx >= 0 ? path.slice(qIdx + 1) : '';
    const params = new URLSearchParams(qs);
    return getProgressDetailMock(params.get('from') || undefined, params.get('to') || undefined);
  }
  if (path.startsWith('/stats/series/')) {
    const metric = path.replace('/stats/series/', '').split(/[?#]/)[0];
    return getStatsSeriesMock(metric);
  }
  if (path === '/meals/week') return getMockMealWeek();
  if (path === '/feedback' && method === 'POST') {
    return { success: true, ticket_id: `WD-${Date.now().toString(36).toUpperCase()}` };
  }
  if (path === '/user/onboarding') {
    return {
      daily_calories: 2035,
      weeks_estimate: 24,
      protein_pct: 30, protein_g: 152,
      carb_pct: 50, carb_g: 254,
      fat_pct: 20, fat_g: 45,
      bmi: body ? body.weight / Math.pow(body.height / 100, 2) : 24.2,
    };
  }
  if (path === '/daily/today') return getMockDaily();
  if (path === '/daily/water') {
    mockWaterGlasses = Math.min(mockWaterGlasses + 1, 8);
    return getMockDaily();
  }
  if (path === '/daily/weight') return { success: true };
  if (path === '/daily/mood') return { success: true };
  if (path === '/meals/today') return mockMealsState.map(m => ({ ...m }));
  if (path === '/meals/confirm') {
    const { meal_id, status } = body || {};
    const idx = mockMealsState.findIndex(m => m.id === meal_id);
    if (idx >= 0) {
      mockMealsState[idx] = { ...mockMealsState[idx], status };
    }
    return { success: true, meal: mockMealsState[idx] };
  }
  if (path === '/feed') return MOCK_FEED.map((f, i) => ({
    ...f,
    verified: i % 2 === 0,
    tags: ['sağlamlıq', 'idman', 'qidalanma'].slice(0, (i % 3) + 1),
  }));
  if (path === '/experts') return MOCK_DIETITIANS.map(d => ({ ...d, role: 'dietitian' }));
  if (path === '/chat/messages' && method === 'POST') {
    const b = body as { message?: string; image_uri?: string | null; expert_type?: string };
    const msg = (b?.message ?? '').trim();
    const img = b?.image_uri;
    const expertKey = typeof b?.expert_type === 'string' && b.expert_type ? b.expert_type : 'default';
    mockChatAutoAckCountByExpert[expertKey] = (mockChatAutoAckCountByExpert[expertKey] ?? 0) + 1;
    const isFirstInSession = mockChatAutoAckCountByExpert[expertKey] === 1;
    const now = Date.now();
    const iso = new Date().toISOString();
    const displayText = msg || (img ? 'Şəkil əlavə olunub.' : '');
    const user_message: Record<string, unknown> = {
      id: `u-${now}`,
      text: displayText,
      sender: 'user',
      timestamp: iso,
    };
    if (img) user_message.image_uri = img;
    const ackFullText =
      'Mesajınız qəbul olundu. WellDiet dəstək komandası iş saatları ərzində sizə qısa müddətdə cavab verəcək. Təşəkkür edirik!';
    const ackShort = 'Qəbul edildi.';
    const ack =
      img && msg
        ? isFirstInSession
          ? 'Mesajınız və şəkliniz qəbul olundu. Dəstək komandamız tezliklə baxacaq.'
          : ackShort
        : img
          ? isFirstInSession
            ? 'Şəkliniz qəbul olundu. Dəstək komandamız tezliklə baxacaq.'
            : ackShort
          : isFirstInSession
            ? ackFullText
            : ackShort;
    return {
      user_message,
      expert_message: {
        id: `b-${now}`,
        text: ack,
        sender: 'expert',
        timestamp: iso,
      },
    };
  }
  if (path.startsWith('/chat/messages')) return [];

  return {};
}

async function smartRequest(method: string, path: string, body?: any) {
  try {
    return await request(method, path, body);
  } catch {
    return await mockRequest(method, path, body);
  }
}

export const api = {
  register: (name: string, email: string, password: string, phone: string) =>
    smartRequest('POST', '/auth/register', { name, email, password, phone }),
  login: (email: string, password: string) => smartRequest('POST', '/auth/login', { email, password }),
  getProfile: () => smartRequest('GET', '/user/profile'),
  updateProfile: (data: any) => smartRequest('PUT', '/user/profile', data),
  saveOnboarding: (data: any) => smartRequest('POST', '/user/onboarding', data),
  getToday: () => smartRequest('GET', '/daily/today'),
  logWater: (amount_ml: number) => smartRequest('POST', '/daily/water', { amount_ml }),
  logWeight: (weight: number) => smartRequest('POST', '/daily/weight', { weight }),
  logMood: (mood: number, note?: string) => smartRequest('POST', '/daily/mood', { mood, note }),
  getWeightHistory: () => smartRequest('GET', '/daily/weight-history'),
  getTodayMeals: () => smartRequest('GET', '/meals/today'),
  getMealWeek: () => smartRequest('GET', '/meals/week'),
  confirmMeal: (meal_id: string, status: string, skip_reason?: string) => smartRequest('POST', '/meals/confirm', { meal_id, status, skip_reason }),
  submitFeedback: (category: string, message: string) => smartRequest('POST', '/feedback', { category, message }),
  getMessages: (expert_type: string) => smartRequest('GET', `/chat/messages/${expert_type}`),
  sendMessage: (expert_type: string, message: string, image_uri?: string | null) =>
    smartRequest('POST', '/chat/messages', {
      expert_type,
      message,
      ...(image_uri ? { image_uri } : {}),
    }),
  getFeed: () => smartRequest('GET', '/feed'),
  likeFeed: (item_id: string) => smartRequest('POST', `/feed/${item_id}/like`),
  getExperts: () => smartRequest('GET', '/experts'),
  getInBody: () => smartRequest('GET', '/user/inbody'),
  getDietitians: () => smartRequest('GET', '/dietitians'),
  getMyAppointments: () => smartRequest('GET', '/appointments'),
  bookAppointment: (dietitian_id: string, slot_id: string) =>
    smartRequest('POST', '/appointments/book', { dietitian_id, slot_id }),
  cancelAppointment: (appointment_id: string) =>
    smartRequest('POST', '/appointments/cancel', { appointment_id }),
  selectService: (type: string) => smartRequest('POST', '/user/service', { type }),
  getProgress: () => smartRequest('GET', '/user/progress'),
  getNotifications: () => smartRequest('GET', '/notifications') as Promise<NotificationHistoryItem[]>,
  getNotificationSettings: () => smartRequest('GET', '/notifications/settings'),
  updateNotificationSettings: (data: any) => smartRequest('PUT', '/notifications/settings', data),
  submitComplaint: (category: string, message: string, image_uri?: string | null) =>
    smartRequest('POST', '/complaints', { category, message, image_uri }),
  getStatsSeries: (metric: string) => smartRequest('GET', `/stats/series/${encodeURIComponent(metric)}`),
  getProgressDetail: (from?: string, to?: string) => {
    const q = new URLSearchParams();
    if (from) q.set('from', from);
    if (to) q.set('to', to);
    const qs = q.toString();
    return smartRequest('GET', `/stats/progress-detail${qs ? `?${qs}` : ''}`);
  },
};
