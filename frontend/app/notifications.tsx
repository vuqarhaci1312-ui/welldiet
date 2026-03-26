import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SectionList,
  ScrollView,
  Platform,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Colors, Spacing, Radius, Shadows } from '../src/utils/theme';
import { api, type NotificationHistoryItem } from '../src/utils/api';

const MONTHS_AZ = ['Yan', 'Fev', 'Mar', 'Apr', 'May', 'İyn', 'İyl', 'Avq', 'Sen', 'Okt', 'Noy', 'Dek'];

type FilterKey = 'all' | NotificationHistoryItem['category'];

const FILTER_CHIPS: { key: FilterKey; label: string }[] = [
  { key: 'all', label: 'Hamısı' },
  { key: 'promo', label: 'Kampaniyalar' },
  { key: 'order', label: 'Sifariş və çatdırılma' },
];

function formatNotifTime(iso: string): string {
  const d = new Date(iso);
  const h = String(d.getHours()).padStart(2, '0');
  const m = String(d.getMinutes()).padStart(2, '0');
  return `${d.getDate()} ${MONTHS_AZ[d.getMonth()]}, ${h}:${m}`;
}

function ageDays(iso: string): number {
  const diff = Date.now() - new Date(iso).getTime();
  return diff / 86400000;
}

function buildSections(items: NotificationHistoryItem[]) {
  const last7: NotificationHistoryItem[] = [];
  const last30: NotificationHistoryItem[] = [];
  const older: NotificationHistoryItem[] = [];
  for (const it of items) {
    const a = ageDays(it.created_at);
    if (a < 7) last7.push(it);
    else if (a < 30) last30.push(it);
    else older.push(it);
  }
  const sections: { title: string; data: NotificationHistoryItem[] }[] = [];
  if (last7.length) sections.push({ title: 'Son 7 gün', data: last7 });
  if (last30.length) sections.push({ title: 'Son 30 gün', data: last30 });
  if (older.length) sections.push({ title: 'Daha əvvəl', data: older });
  return sections;
}

export default function NotificationsScreen() {
  const router = useRouter();
  const [items, setItems] = useState<NotificationHistoryItem[]>([]);
  const [filter, setFilter] = useState<FilterKey>('all');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const list = await api.getNotifications();
      setItems(Array.isArray(list) ? list : []);
    } catch {
      setItems([]);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(
    () => (filter === 'all' ? items : items.filter(i => i.category === filter)),
    [items, filter],
  );

  const sections = useMemo(() => buildSections(filtered), [filtered]);

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  function selectChip(key: FilterKey) {
    setFilter(key);
    if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }

  return (
    <SafeAreaView style={st.container} edges={['top']}>
      <View style={st.header}>
        <TouchableOpacity style={st.back} onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={st.title}>Bildirişlər</Text>
        <View style={st.headerSpacer} />
      </View>

      <View style={st.chipsWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={st.chipsRow}
          nestedScrollEnabled
        >
          {FILTER_CHIPS.map(chip => {
            const active = filter === chip.key;
            return (
              <TouchableOpacity
                key={chip.key}
                style={[st.chip, active && st.chipActive]}
                onPress={() => selectChip(chip.key)}
                activeOpacity={0.85}
              >
                <Text style={[st.chipText, active && st.chipTextActive]} numberOfLines={1}>
                  {chip.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <SectionList
        style={st.list}
        sections={sections}
        keyExtractor={it => it.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.button} />}
        contentContainerStyle={sections.length === 0 ? st.emptyList : st.listContent}
        stickySectionHeadersEnabled={false}
        renderSectionHeader={({ section: { title } }) => (
          <Text style={st.sectionTitle}>{title}</Text>
        )}
        renderItem={({ item }) => (
          <View style={st.card}>
            <View style={st.cardTop}>
              <View style={st.bellCircle}>
                <Ionicons name="notifications-outline" size={22} color={Colors.textLight} />
              </View>
              <View style={st.cardBody}>
                <Text style={st.cardTitle}>{item.title}</Text>
                <Text style={st.cardDesc}>{item.body}</Text>
                <Text style={st.cardTime}>{formatNotifTime(item.created_at)}</Text>
              </View>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <View style={st.empty}>
            <Ionicons name="notifications-off-outline" size={48} color={Colors.textMuted} />
            <Text style={st.emptyTitle}>Bildiriş yoxdur</Text>
            <Text style={st.emptySub}>Bu filtr üzrə heç bir bildiriş tapılmadı.</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  back: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.card,
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadows.xs,
  },
  title: { fontSize: 18, fontWeight: '700', color: Colors.text },
  headerSpacer: { width: 44 },
  chipsWrap: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.background,
  },
  chipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingTop: 14,
    paddingBottom: 14,
    flexGrow: 1,
  },
  chip: {
    marginRight: 8,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: Radius.pill,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 42,
  },
  chipActive: {
    backgroundColor: Colors.button,
    borderColor: Colors.button,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textSecondary,
    lineHeight: 20,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  chipTextActive: { color: '#FFF' },
  list: { flex: 1 },
  listContent: { paddingHorizontal: Spacing.lg, paddingTop: 8, paddingBottom: Spacing.xxl },
  emptyList: { flexGrow: 1 },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginTop: Spacing.lg,
    marginBottom: Spacing.sm,
    lineHeight: 18,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    ...Shadows.sm,
  },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start' },
  bellCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  cardBody: { flex: 1, minWidth: 0 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: Colors.text, lineHeight: 22 },
  cardDesc: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 21,
    marginTop: 6,
  },
  cardTime: { fontSize: 12, color: Colors.textLight, marginTop: 8, lineHeight: 16 },
  empty: { alignItems: 'center', justifyContent: 'center', paddingTop: 80, paddingHorizontal: Spacing.xl },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: Colors.text, marginTop: 16 },
  emptySub: { fontSize: 14, color: Colors.textSecondary, textAlign: 'center', marginTop: 8, lineHeight: 21 },
});
