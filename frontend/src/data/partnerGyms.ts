/**
 * Əməkdaşlıq fitnes zalları — demo üçün statik məlumat (sonradan API ilə əvəz oluna bilər).
 */

/** Bütün tərəfdaş zallar üçün ümumi imkanlar siyahısı (detalda hamısı göstərilir; olmayanlar üstündən xəttlə) */
export const PARTNER_AMENITY_CATALOG = [
  { id: 'parking', label: 'Parking', icon: 'car-outline' as const },
  { id: 'shower', label: 'Duş', icon: 'rainy-outline' as const },
  { id: 'sauna', label: 'Sauna', icon: 'flame-outline' as const },
  { id: 'pool', label: 'Hovuz', icon: 'water-outline' as const },
  { id: 'cardio', label: 'Kardio zona', icon: 'pulse-outline' as const },
  { id: 'group_classes', label: 'Qrup dərsləri', icon: 'people-outline' as const },
  { id: 'kids_room', label: 'Uşaq otağı', icon: 'happy-outline' as const },
  { id: 'smoothie_bar', label: 'Smoothie bar', icon: 'cafe-outline' as const },
  { id: 'pilates_reformer', label: 'Pilates / reformer', icon: 'body-outline' as const },
  { id: 'yoga', label: 'Yoga', icon: 'leaf-outline' as const },
  { id: 'massage', label: 'Masaj', icon: 'hand-left-outline' as const },
  { id: 'small_groups', label: 'Kiçik qruplar', icon: 'people-circle-outline' as const },
  { id: 'personal_training', label: 'Fərdi məşq', icon: 'person-outline' as const },
  { id: 'b2b_discount', label: 'B2B endirim', icon: 'pricetag-outline' as const },
  { id: 'rig', label: 'Rig / çəngəl', icon: 'barbell-outline' as const },
  { id: 'bumper', label: 'Bumper disklər', icon: 'disc-outline' as const },
  { id: 'wod', label: 'WOD zonası', icon: 'barbell-outline' as const },
  { id: 'outdoor', label: 'Açıq hava məşqi', icon: 'sunny-outline' as const },
  { id: 'aqua_group', label: 'Aqua qrup', icon: 'color-filter-outline' as const },
  { id: 'physio', label: 'Fizioterapiya məsləhəti', icon: 'medical-outline' as const },
] as const;

export type PartnerAmenityId = (typeof PARTNER_AMENITY_CATALOG)[number]['id'];

export type PartnerGym = {
  id: string;
  name: string;
  tagline: string;
  address: string;
  city: string;
  description: string;
  /** Əsas kart şəkli */
  coverImage: string;
  /** Qalereya (tam ekran detallar) */
  gallery: string[];
  /** `PARTNER_AMENITY_CATALOG` içindən bu zalda olan imkanların id-ləri */
  amenityIds: PartnerAmenityId[];
  /** Xəritə önizləməsi və xarici xəritə keçidləri üçün (demo; API-dən dəqiq koordinat gələ bilər) */
  latitude: number;
  longitude: number;
  hours: string;
  phone: string;
  partnerSince: string;
};

export const PARTNER_GYMS: PartnerGym[] = [
  {
    id: '1',
    name: 'IronPulse',
    tagline: 'Premium güc və funksional zona',
    address: 'Nizami küç. 203',
    city: 'Bakı',
    description:
      'Müasir qüvvət və funksional məşq zonası, peşəkar məşqçilər və fərdi proqramlar. Wellnew Diet istifadəçilərinə xüsusi endirim və ilk məşqdə bədən analizi daxildir.',
    coverImage: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=1200&q=80',
      'https://images.unsplash.com/photo-1571902943202-507ec2618e8f?w=1200&q=80',
      'https://images.unsplash.com/photo-1540497077202-7c8a3999166f?w=1200&q=80',
      'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=1200&q=80',
    ],
    amenityIds: ['parking', 'shower', 'sauna', 'personal_training', 'b2b_discount'],
    latitude: 40.3847,
    longitude: 49.8568,
    hours: 'B.e.–Cüm 07:00–23:00, Şən–Baz 09:00–21:00',
    phone: '+994 12 555 01 01',
    partnerSince: '2024',
  },
  {
    id: '2',
    name: 'Zenith Sport Club',
    tagline: 'Üzgüçülük, kardio və qrup dərsləri',
    address: 'Xətai pr. 45',
    city: 'Bakı',
    description:
      '25 m hovuz, geniş kardio parkı və yüksək səviyyəli qrup proqramları. Qidalanma planınızı məşq günlərinizə uyğunlaşdırmaq üçün klub dietoloqu ilə əlaqə imkanı.',
    coverImage: 'https://images.unsplash.com/photo-1571902943202-507ec2618e8f?w=800&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1571902943202-507ec2618e8f?w=1200&q=80',
      'https://images.unsplash.com/photo-1540497077202-7c8a3999166f?w=1200&q=80',
      'https://images.unsplash.com/photo-1518611012118-696072aa96dd?w=1200&q=80',
    ],
    amenityIds: ['pool', 'cardio', 'group_classes', 'kids_room', 'smoothie_bar'],
    latitude: 40.4032,
    longitude: 49.8748,
    hours: 'Hər gün 06:00–24:00',
    phone: '+994 12 555 02 02',
    partnerSince: '2023',
  },
  {
    id: '3',
    name: 'Core Studio Baku',
    tagline: 'Pilates, yoga və bərpa',
    address: '28 May, Landmark 2',
    city: 'Bakı',
    description:
      'Kiçik qruplar, bərpa məşqləri və düzgün postur üçün pilates apparatları. Wellnew Diet tərəfdaşlarına ayda 4 məşqə qədər paket daxilidir.',
    coverImage: 'https://images.unsplash.com/photo-1518611012118-696072aa96dd?w=800&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1518611012118-696072aa96dd?w=1200&q=80',
      'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=1200&q=80',
      'https://images.unsplash.com/photo-1599901860904-17e6ed7083a0?w=1200&q=80',
      'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=1200&q=80',
    ],
    amenityIds: ['pilates_reformer', 'yoga', 'massage', 'small_groups'],
    latitude: 40.3772,
    longitude: 49.8514,
    hours: 'B.e.–Şənb 08:00–22:00',
    phone: '+994 12 555 03 03',
    partnerSince: '2024',
  },
  {
    id: '4',
    name: 'Velocity CrossFit',
    tagline: 'WOD, Olimpiya qaldırışı',
    address: 'Bakıxanov qəs., 8-ci km',
    city: 'Bakı',
    description:
      'Rəsmi CrossFit affiliate, təcrübəli təlimçilər və ölçülən nəticələr. İlk ayda bədən kompozisiya ölçümü üçün InBody sessiyası hədiyyə.',
    coverImage: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=800&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=1200&q=80',
      'https://images.unsplash.com/photo-1599058945522-0d6d56de63fa?w=1200&q=80',
      'https://images.unsplash.com/photo-1574680096141-7419e424a558?w=1200&q=80',
    ],
    amenityIds: ['rig', 'bumper', 'wod', 'outdoor'],
    latitude: 40.4518,
    longitude: 49.9929,
    hours: 'B.e.–Cüm 06:00–22:00, Şən–Baz 09:00–18:00',
    phone: '+994 12 555 04 04',
    partnerSince: '2022',
  },
  {
    id: '5',
    name: 'AquaFit Wellness',
    tagline: 'Aqua-aerobika və bərpa',
    address: 'Sumqayıt, 9-cu mkr.',
    city: 'Sumqayıt',
    description:
      'Su aerobikası və yüngül reabilitasiya üçün hovuz zonası. Obezitet və oynaqlara yüngül yük profili üçün tövsiyə olunan tərəfdaş.',
    coverImage: 'https://images.unsplash.com/photo-1540497077202-7c8a3999166f?w=800&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1540497077202-7c8a3999166f?w=1200&q=80',
      'https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=1200&q=80',
      'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=1200&q=80',
    ],
    amenityIds: ['pool', 'aqua_group', 'physio'],
    latitude: 40.5885,
    longitude: 49.6715,
    hours: 'B.e.–Cüm 07:00–21:00',
    phone: '+994 18 555 05 05',
    partnerSince: '2025',
  },
];

export function getPartnerGymById(id: string): PartnerGym | undefined {
  return PARTNER_GYMS.find(g => g.id === id);
}
