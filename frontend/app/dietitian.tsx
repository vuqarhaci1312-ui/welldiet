import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  Platform,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Colors, Radius } from '../src/utils/theme';
import { api } from '../src/utils/api';

type Slot = { id: string; date: string; time: string; label_az: string };
type Dietitian = {
  id: string;
  name: string;
  title: string;
  avatar: string;
  rating: number;
  bio_az?: string;
  address_az?: string;
  session_minutes?: number;
  slots?: Slot[];
};
type Appointment = {
  id: string;
  booking_id: string;
  dietitian_id: string;
  dietitian_name: string;
  slot_label_az: string;
  slot_id: string;
  date_iso: string;
};

export default function DietitianScreen() {
  const router = useRouter();
  const [list, setList] = useState<Dietitian[]>([]);
  const [myAppointments, setMyAppointments] = useState<Appointment[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [bookingKey, setBookingKey] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      const [dietitians, appointments] = await Promise.all([
        api.getDietitians(),
        api.getMyAppointments().catch(() => []),
      ]);
      setList(Array.isArray(dietitians) ? dietitians : []);
      setMyAppointments(Array.isArray(appointments) ? appointments : []);
    } catch {
      setList([]);
      setMyAppointments([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadAll();
    }, [loadAll]),
  );

  async function onRefresh() {
    setRefreshing(true);
    await loadAll();
    setRefreshing(false);
  }

  function confirmBook(d: Dietitian, sl: Slot) {
    const mins = d.session_minutes ?? 45;
    if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert(
      'Rezervasiyanı təsdiqlə',
      `${d.name}\n${sl.label_az}\n\n• Offline görüş • təxminən ${mins} dəq\n• Ünvanda InBody ölçümü mümkündür`,
      [
        { text: 'Geri', style: 'cancel' },
        {
          text: 'Qeydə al',
          onPress: () => book(d, sl),
        },
      ],
    );
  }

  async function book(d: Dietitian, sl: Slot) {
    const key = `${d.id}:${sl.id}`;
    setBookingKey(key);
    try {
      const res = await api.bookAppointment(d.id, sl.id);
      if (res && res.success === false) {
        const msg =
          res.error === 'already_booked'
            ? 'Bu vaxt artıq götürülüb.'
            : res.error === 'invalid_slot'
              ? 'Seçilmiş slot tapılmadı.'
              : 'Rezervasiya alınmadı.';
        Alert.alert('Xəta', msg);
        return;
      }
      if (Platform.OS === 'ios') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      const bid = res?.booking_id ?? res?.appointment?.booking_id ?? '';
      Alert.alert(
        'Rezervasiya qeydə alındı',
        `Görüş: ${sl.label_az}\n${d.name}\n\n${bid ? `ID: ${bid}\n` : ''}Xatırlatma bildirişi göndəriləcək.`,
      );
      await loadAll();
    } catch {
      Alert.alert('Xəta', 'Rezervasiya alınmadı. İnternet bağlantısını yoxlayın.');
    } finally {
      setBookingKey(null);
    }
  }

  function confirmCancel(ap: Appointment) {
    if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert(
      'Rezervasiyanı ləğv et?',
      `${ap.dietitian_name}\n${ap.slot_label_az}`,
      [
        { text: 'Geri', style: 'cancel' },
        {
          text: 'Ləğv et',
          style: 'destructive',
          onPress: () => cancelAppointment(ap.id),
        },
      ],
    );
  }

  async function cancelAppointment(id: string) {
    setCancellingId(id);
    try {
      const res = await api.cancelAppointment(id);
      if (res && res.success === false) {
        Alert.alert('Xəta', 'Ləğv etmək mümkün olmadı.');
        return;
      }
      if (Platform.OS === 'ios') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await loadAll();
    } catch {
      Alert.alert('Xəta', 'Əməliyyat uğursuz oldu.');
    } finally {
      setCancellingId(null);
    }
  }

  if (loading) {
    return (
      <SafeAreaView style={s.container}>
        <View style={s.header}>
          <TouchableOpacity style={s.back} onPress={() => router.back()} accessibilityLabel="Geri">
            <Ionicons name="arrow-back" size={22} color="#1A1A2E" />
          </TouchableOpacity>
          <Text style={s.title}>Dietoloq görüşü</Text>
          <View style={{ width: 44 }} />
        </View>
        <View style={s.loadingWrap}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={s.loadingText}>Dietoloqlar yüklənir…</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={s.container} edges={['top']}>
      <View style={s.header}>
        <TouchableOpacity style={s.back} onPress={() => router.back()} accessibilityLabel="Geri">
          <Ionicons name="arrow-back" size={22} color="#1A1A2E" />
        </TouchableOpacity>
        <View style={s.headerTitleBlock}>
          <Text style={s.title}>Dietoloq görüşü</Text>
          <Text style={s.headerSub}>Rezervasiya — fiziki görüş</Text>
        </View>
        <View style={s.headerSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={s.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
        }
      >
        <View style={s.hero}>
          <View style={s.heroIconWrap}>
            <Ionicons name="calendar-outline" size={26} color={Colors.button} />
          </View>
          <Text style={s.heroTitle}>Necə işləyir?</Text>
          <View style={s.heroStepsCol}>
            <View style={s.heroStepRow}>
              <View style={s.heroStepBadge}>
                <Text style={s.heroStepBadgeText}>1</Text>
              </View>
              <Text style={s.heroStepText}>Dietoloq seçin</Text>
            </View>
            <View style={s.heroStepRow}>
              <View style={s.heroStepBadge}>
                <Text style={s.heroStepBadgeText}>2</Text>
              </View>
              <Text style={s.heroStepText}>Uyğun vaxtı seçin</Text>
            </View>
            <View style={s.heroStepRow}>
              <View style={s.heroStepBadge}>
                <Text style={s.heroStepBadgeText}>3</Text>
              </View>
              <Text style={s.heroStepText}>Rezervasiyanı təsdiqləyin</Text>
            </View>
          </View>
          <Text style={s.heroHint}>
            Görüşdə çəki məqsədi, sağlamlıq qeydləri və pəhriz üstünlükləri müzakirə olunur; dietoloq ilk görüşdə InBody ölçümü də edə bilər.
          </Text>
        </View>

        {myAppointments.length > 0 ? (
          <View style={s.section}>
            <Text style={s.sectionTitle}>Rezervasiyalarım</Text>
            {myAppointments.map((ap, i) => (
              <Animated.View key={ap.id} entering={FadeInDown.delay(40 + i * 50)} style={s.apptCard}>
                <View style={s.apptRow}>
                  <View style={s.apptIcon}>
                    <Ionicons name="checkmark-circle" size={22} color={Colors.success} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.apptName}>{ap.dietitian_name}</Text>
                    <Text style={s.apptTime}>
                      <Ionicons name="time-outline" size={14} color="#6B7280" /> {ap.slot_label_az}
                    </Text>
                    <Text style={s.apptId}>Kod: {ap.booking_id}</Text>
                  </View>
                </View>
                <TouchableOpacity
                  style={s.cancelBtn}
                  onPress={() => confirmCancel(ap)}
                  disabled={cancellingId === ap.id}
                >
                  {cancellingId === ap.id ? (
                    <ActivityIndicator size="small" color={Colors.error} />
                  ) : (
                    <>
                      <Ionicons name="close-circle-outline" size={18} color={Colors.error} />
                      <Text style={s.cancelBtnText}>Ləğv et</Text>
                    </>
                  )}
                </TouchableOpacity>
              </Animated.View>
            ))}
          </View>
        ) : null}

        <Text style={s.sectionTitle}>Dietoloqlar</Text>
        {list.length === 0 ? (
          <View style={s.empty}>
            <Ionicons name="people-outline" size={48} color="#D1D5DB" />
            <Text style={s.emptyText}>Hazırda dietoloq siyahısı boşdur.</Text>
            <TouchableOpacity style={s.retryBtn} onPress={loadAll}>
              <Text style={s.retryBtnText}>Yenidən yüklə</Text>
            </TouchableOpacity>
          </View>
        ) : (
          list.map((d, i) => (
            <Animated.View key={d.id} entering={FadeInDown.delay(80 + i * 70)} style={s.card}>
              <TouchableOpacity
                style={s.docRow}
                onPress={() => setSel(sel === d.id ? null : d.id)}
                activeOpacity={0.85}
              >
                <Image source={{ uri: d.avatar }} style={s.avatar} />
                <View style={{ flex: 1 }}>
                  <Text style={s.name}>{d.name}</Text>
                  <Text style={s.sub}>{d.title}</Text>
                  <View style={s.metaRow}>
                    <View style={s.ratingRow}>
                      <Ionicons name="star" size={14} color="#FBBF24" />
                      <Text style={s.rating}>{d.rating}</Text>
                    </View>
                    {d.session_minutes ? (
                      <View style={s.chip}>
                        <Ionicons name="hourglass-outline" size={12} color="#6B7280" />
                        <Text style={s.chipText}>{d.session_minutes} dəq</Text>
                      </View>
                    ) : null}
                  </View>
                </View>
                <Ionicons name={sel === d.id ? 'chevron-up' : 'chevron-down'} size={22} color="#9CA3AF" />
              </TouchableOpacity>

              {sel === d.id ? (
                <View style={s.expanded}>
                  {d.address_az ? (
                    <View style={s.infoRow}>
                      <Ionicons name="location-outline" size={18} color={Colors.button} />
                      <Text style={s.infoText}>{d.address_az}</Text>
                    </View>
                  ) : null}
                  {d.bio_az ? <Text style={s.bio}>{d.bio_az}</Text> : null}

                  {d.slots?.length ? (
                    <>
                      <Text style={s.slotsTitle}>Mövcud vaxtlar</Text>
                      {d.slots.map(sl => {
                        const busy = bookingKey === `${d.id}:${sl.id}`;
                        return (
                          <TouchableOpacity
                            key={sl.id}
                            style={[s.slotBtn, busy && s.slotBtnDisabled]}
                            onPress={() => confirmBook(d, sl)}
                            disabled={!!bookingKey}
                          >
                            {busy ? (
                              <ActivityIndicator size="small" color={Colors.button} />
                            ) : (
                              <Ionicons name="time-outline" size={18} color={Colors.button} />
                            )}
                            <Text style={s.slotText}>{sl.label_az}</Text>
                            <Ionicons name="calendar-outline" size={18} color="#9CA3AF" />
                          </TouchableOpacity>
                        );
                      })}
                    </>
                  ) : (
                    <View style={s.noSlots}>
                      <Ionicons name="calendar-clear-outline" size={20} color="#9CA3AF" />
                      <Text style={s.noSlotsText}>Bu mütəxəssis üçün boş slot yoxdur.</Text>
                    </View>
                  )}
                </View>
              ) : null}
            </Animated.View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  loadingWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingBottom: 80 },
  loadingText: { marginTop: 12, fontSize: 14, color: Colors.textSecondary },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  headerTitleBlock: { flex: 1, alignItems: 'center' },
  headerSub: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  back: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.card,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  title: { fontSize: 18, fontWeight: '700', color: '#1A1A2E' },
  headerSpacer: { width: 44, height: 44 },
  scroll: { padding: 20, paddingBottom: 48 },
  hero: {
    borderRadius: Radius.lg,
    padding: 18,
    marginBottom: 22,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderLeftWidth: 4,
    borderLeftColor: Colors.primary,
  },
  heroIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
    alignSelf: 'flex-start',
  },
  heroTitle: { fontSize: 17, fontWeight: '800', color: Colors.text, marginBottom: 12 },
  heroStepsCol: { marginBottom: 2 },
  heroStepRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  heroStepBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  heroStepBadgeText: { fontSize: 13, fontWeight: '800', color: Colors.button },
  heroStepText: { flex: 1, fontSize: 14, fontWeight: '600', color: Colors.text, lineHeight: 20 },
  heroHint: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 14,
    lineHeight: 20,
  },
  section: { marginBottom: 8 },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1A1A2E',
    marginBottom: 12,
  },
  apptCard: {
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  apptRow: { flexDirection: 'row', alignItems: 'flex-start' },
  apptIcon: { marginRight: 10, marginTop: 2 },
  apptName: { fontSize: 15, fontWeight: '700', color: '#1A1A2E' },
  apptTime: { fontSize: 13, color: '#6B7280', marginTop: 4 },
  apptId: { fontSize: 11, color: '#9CA3AF', marginTop: 6, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
  cancelBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 12,
    paddingVertical: 10,
    borderRadius: Radius.md,
    backgroundColor: Colors.errorLight,
  },
  cancelBtnText: { fontSize: 14, fontWeight: '700', color: Colors.error },
  card: {
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    marginBottom: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.borderLight,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  docRow: { flexDirection: 'row', alignItems: 'center', padding: 16 },
  avatar: { width: 56, height: 56, borderRadius: 28, marginRight: 12, backgroundColor: Colors.borderLight },
  name: { fontSize: 16, fontWeight: '700', color: '#1A1A2E' },
  sub: { fontSize: 13, color: '#6B7280', marginTop: 2 },
  metaRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginTop: 8 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  rating: { fontSize: 13, fontWeight: '600', color: '#374151' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  chipText: { fontSize: 12, fontWeight: '600', color: '#6B7280' },
  expanded: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginTop: 12 },
  infoText: { flex: 1, fontSize: 13, color: '#4B5563', lineHeight: 18 },
  bio: { fontSize: 13, color: '#6B7280', lineHeight: 19, marginTop: 10 },
  slotsTitle: { fontSize: 13, fontWeight: '700', color: '#374151', marginBottom: 10, marginTop: 14 },
  slotBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#F9FAFB',
    borderRadius: 14,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  slotBtnDisabled: { opacity: 0.65 },
  slotText: { flex: 1, fontSize: 15, fontWeight: '600', color: '#1A1A2E' },
  noSlots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    padding: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: Radius.md,
  },
  noSlotsText: { fontSize: 13, color: '#6B7280', flex: 1 },
  empty: { alignItems: 'center', paddingVertical: 40 },
  emptyText: { fontSize: 14, color: '#9CA3AF', marginTop: 12, textAlign: 'center' },
  retryBtn: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: Colors.primary,
    borderRadius: Radius.pill,
  },
  retryBtnText: { fontSize: 14, fontWeight: '700', color: Colors.button },
});
