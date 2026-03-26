/**
 * Tərəfdaş zal — məşq cədvəli (demo: tarixə görə dəyişən slotlar; API ilə əvəz oluna bilər).
 */
import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform, Dimensions } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Colors, Radius, Spacing } from '../../src/utils/theme';
import { getPartnerGymById } from '../../src/data/partnerGyms';

const { width: SW } = Dimensions.get('window');
const H_PAD = Spacing.xl;
/** Şəbəkə üçün bir az daha daxili margin — kartlar nazik görünür */
const H_GRID = Spacing.xl + 8;
const GRID_GAP = 10;
const SLOT_W = (SW - H_GRID * 2 - GRID_GAP) / 2;
const MAP_RADIUS = Radius.md;
/** Ağ rəngi azaltmaq üçün slot fonu (səhifə fonuna yaxın) */
const SLOT_BG = 'rgba(255,255,255,0.42)';

export type ScheduleSlot = {
  id: string;
  start: string;
  end: string;
  slotsLeft: number;
  isFull: boolean;
};

function seeded01(seed: number): number {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

function dateSeed(d: Date): number {
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
}

function buildTimeSlotsForDate(selected: Date, gymId: string): ScheduleSlot[] {
  const out: ScheduleSlot[] = [];
  const d0 = dateSeed(selected);
  const gid = gymId.split('').reduce((a, c) => a + c.charCodeAt(0), 0);

  for (let h = 7; h <= 20; h++) {
    const pad = (n: number) => n.toString().padStart(2, '0');
    const start = `${pad(h)}:00`;
    const endH = h + 2;
    const end = `${pad(endH)}:00`;
    const base = d0 * 31 + h * 13 + gid * 7;
    const r1 = seeded01(base);
    const r2 = seeded01(base + 999);

    const isFull = r2 > 0.92;
    let slotsLeft = isFull ? 0 : Math.max(1, Math.min(20, Math.floor(r1 * 19) + 2));
    if (!isFull && seeded01(base + 51) > 0.78) {
      slotsLeft = Math.max(1, Math.min(slotsLeft, 6));
    }

    out.push({
      id: `${h}`,
      start,
      end,
      slotsLeft,
      isFull,
    });
  }
  return out;
}

function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function formatDateChip(d: Date, today: Date): string {
  if (isSameDay(d, today)) return 'Bu gün';
  try {
    return d.toLocaleDateString('az-AZ', { weekday: 'short', day: 'numeric' });
  } catch {
    return `${d.getDate()}.${d.getMonth() + 1}`;
  }
}

export default function PartnerGymScheduleScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const gym = useMemo(() => (id ? getPartnerGymById(String(id)) : undefined), [id]);

  const today = useMemo(() => {
    const t = new Date();
    t.setHours(0, 0, 0, 0);
    return t;
  }, []);

  const weekDays = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(today, i)), [today]);

  const [selectedDate, setSelectedDate] = useState<Date>(() => today);

  const timeSlots = useMemo(
    () => (gym ? buildTimeSlotsForDate(selectedDate, gym.id) : []),
    [selectedDate, gym],
  );

  const womenSlots = useMemo(() => timeSlots.slice(0, 7), [timeSlots]);
  const generalSlots = useMemo(() => timeSlots.slice(7), [timeSlots]);

  const onSelectDay = useCallback((d: Date) => {
    if (Platform.OS === 'ios') Haptics.selectionAsync();
    setSelectedDate(d);
  }, []);

  const dateKey = selectedDate.toDateString();

  if (!gym) {
    return (
      <SafeAreaView style={s.container}>
        <View style={s.header}>
          <TouchableOpacity style={s.back} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={22} color={Colors.text} />
          </TouchableOpacity>
          <Text style={s.headerTitle}>Cədvəl</Text>
          <View style={{ width: 44 }} />
        </View>
        <View style={s.empty}>
          <Text style={s.emptyText}>Zal tapılmadı</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={s.container} edges={['top']}>
      <View style={s.header}>
        <TouchableOpacity
          style={s.back}
          onPress={() => {
            if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.back();
          }}
        >
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </TouchableOpacity>
        <Text style={s.headerTitle} numberOfLines={1}>
          {gym.name}
        </Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <Animated.View entering={FadeInDown.delay(60)}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={s.dateStrip}
          >
            {weekDays.map(d => {
              const selected = isSameDay(d, selectedDate);
              return (
                <TouchableOpacity
                  key={d.toISOString()}
                  style={s.dateChip}
                  onPress={() => onSelectDay(d)}
                  activeOpacity={0.85}
                >
                  <Text style={[s.dateChipText, selected && s.dateChipTextActive]}>
                    {formatDateChip(d, today)}
                  </Text>
                  {selected ? <View style={s.dateUnderline} /> : <View style={s.dateUnderlinePlaceholder} />}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </Animated.View>

        <Animated.View key={dateKey} entering={FadeInDown.delay(80)} style={s.section}>
          <View style={s.sectionHead}>
            <View style={s.sectionHeadLeft}>
              <Text style={s.sectionTitle}>Məşq saatları — qadınlar</Text>
              <View style={s.womenRow}>
                <Ionicons name="woman-outline" size={16} color={Colors.purple} />
                <Text style={s.womenHint}>Yalnız qadınlar üçün</Text>
              </View>
            </View>
          </View>
          <View style={s.grid}>
            {womenSlots.map(slot => (
              <SlotCell key={`w-${slot.id}-${dateKey}`} slot={slot} />
            ))}
          </View>
        </Animated.View>

        <Animated.View key={`${dateKey}-g`} entering={FadeInDown.delay(120)} style={s.section}>
          <View style={s.sectionHead}>
            <Text style={s.sectionTitlePlain}>Məşq saatları</Text>
          </View>
          <View style={s.grid}>
            {generalSlots.map(slot => (
              <SlotCell key={`a-${slot.id}-${dateKey}`} slot={slot} />
            ))}
          </View>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

function SlotCell({ slot }: { slot: ScheduleSlot }) {
  const full = slot.isFull || slot.slotsLeft <= 0;
  return (
    <TouchableOpacity
      style={[s.slotCard, full && s.slotCardFull]}
      activeOpacity={full ? 1 : 0.88}
      disabled={full}
      onPress={() => {
        if (full) return;
        if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }}
    >
      <Text style={[s.slotTime, full && s.slotTimeMuted]}>
        {slot.start} – {slot.end}
      </Text>
      <View style={s.slotMeta}>
        <Ionicons
          name={full ? 'close-circle-outline' : 'person-outline'}
          size={13}
          color={full ? Colors.textMuted : Colors.textLight}
        />
        <Text
          style={[s.slotLeft, full && s.slotLeftFull]}
          numberOfLines={2}
        >
          {full ? 'Dolu' : `${slot.slotsLeft} yer qalıb`}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
    backgroundColor: Colors.card,
  },
  back: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: { fontSize: 16, fontWeight: '700', color: Colors.text, flex: 1, textAlign: 'center' },
  scroll: { paddingBottom: 40 },
  dateStrip: {
    paddingHorizontal: H_PAD,
    paddingVertical: Spacing.sm,
    gap: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  dateChip: {
    alignItems: 'center',
    minWidth: 56,
    paddingBottom: 6,
  },
  dateChipText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textLight,
  },
  dateChipTextActive: {
    color: Colors.info,
    fontWeight: '800',
  },
  dateUnderline: {
    marginTop: 6,
    height: 3,
    width: '100%',
    minWidth: 40,
    borderRadius: 2,
    backgroundColor: Colors.info,
  },
  dateUnderlinePlaceholder: {
    marginTop: 6,
    height: 3,
    opacity: 0,
  },
  section: {
    paddingHorizontal: H_GRID,
    marginTop: Spacing.lg,
  },
  sectionHead: {
    marginBottom: Spacing.md,
  },
  sectionHeadLeft: { flex: 1 },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.text,
  },
  sectionTitlePlain: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.text,
  },
  womenRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },
  womenHint: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.purple,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GRID_GAP,
  },
  slotCard: {
    width: SLOT_W,
    backgroundColor: SLOT_BG,
    borderRadius: MAP_RADIUS,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    paddingVertical: 12,
    paddingHorizontal: 11,
    minHeight: 72,
  },
  slotCardFull: {
    opacity: 0.75,
  },
  slotTime: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 6,
  },
  slotTimeMuted: {
    color: Colors.textSecondary,
  },
  slotMeta: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 5,
  },
  slotLeft: {
    flex: 1,
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '600',
    color: Colors.textLight,
  },
  slotLeftFull: {
    color: Colors.textMuted,
    fontWeight: '700',
  },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { fontSize: 15, color: Colors.textSecondary },
});
