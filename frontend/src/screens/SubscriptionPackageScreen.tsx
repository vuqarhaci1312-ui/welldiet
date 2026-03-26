import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Radius } from '../utils/theme';

const PACKAGES = [
  {
    id: 'year_plus',
    title: '12 + 3 ay',
    monthly: '133.25',
    perText: '₼133.25 x 12 ay',
    oldPrice: '₼1,999',
    total: '₼1,599',
    code: '365',
    promo: 'Xüsusi endirim -20%',
  },
  {
    id: 'half',
    title: '6 ay',
    monthly: '116.67',
    perText: '₼116.67 x 6 ay',
    oldPrice: '',
    total: '₼700',
    code: '180',
  },
  {
    id: 'year',
    title: '12 ay',
    monthly: '108.25',
    perText: '₼108.25 x 12 ay',
    oldPrice: '',
    total: '₼1,299',
    code: '365',
  },
  {
    id: 'quarter',
    title: '3 ay',
    monthly: '183.34',
    perText: '₼183.34 x 3 ay',
    oldPrice: '',
    total: '₼550',
    code: '90',
  },
];

export type SubscriptionPackageVariant = 'onboarding' | 'stack';

type Props = {
  /** onboarding: onboarding axını; stack: /subscription marşrutundan (geri düyməsi, membership-ə qayıdış) */
  variant: SubscriptionPackageVariant;
};

/**
 * Abunə paket seçimi — onboarding və `/subscription` üçün ortaq UI.
 * Köhnə `app/onboarding/package.tsx` yolu `../onboarding/package` idxalı Metro-da `package` adı ilə qarışıq ola bilərdi.
 */
export default function SubscriptionPackageScreen({ variant }: Props) {
  const router = useRouter();
  const [selected, setSelected] = useState('year_plus');

  const goAfterSubscribe = () => {
    if (variant === 'onboarding') {
      router.replace('/(tabs)');
    } else {
      router.replace('/(tabs)/membership');
    }
  };

  useEffect(() => {
    (async () => {
      const saved = await AsyncStorage.getItem('subscription_tier');
      if (saved && PACKAGES.some(p => p.id === saved)) {
        setSelected(saved);
      }
    })();
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.stackHeader}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} accessibilityRole="button">
          <Ionicons name="arrow-back" size={22} color="#121212" />
        </TouchableOpacity>
        <Text style={styles.screenTitle}>Abunəliklər</Text>
        <View style={styles.headerRightSpacer} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <Text style={styles.heroTitle}>WellDiet ilə sağlam qidalanma proqramını seçin</Text>
        <Text style={styles.heroSub}>Sizə uyğun abunəlik planını seçin</Text>

        <View style={styles.listWrap}>
          {PACKAGES.map(p => {
            const isSelected = selected === p.id;
            return (
              <TouchableOpacity
                key={p.id}
                testID={`pkg-${p.id}`}
                style={[styles.planCard, isSelected && styles.planCardSelected]}
                onPress={() => setSelected(p.id)}
                activeOpacity={0.92}
              >
                {p.promo ? (
                  <LinearGradient colors={['#3963FF', '#A634F6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.promoBar}>
                    <Text style={styles.promoText}>{p.promo}</Text>
                  </LinearGradient>
                ) : null}
                <View style={styles.planRow}>
                  <LinearGradient
                    colors={p.id === 'quarter' ? ['#3ADC8B', '#0EA5E9'] : ['#3B82F6', '#9333EA']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.planBadge}
                  >
                    <Text style={styles.planBadgeText}>{p.code}</Text>
                  </LinearGradient>
                  <View style={styles.planMain}>
                    <Text style={styles.planTitle}>{p.title}</Text>
                    <Text style={styles.planMonthly}>{p.perText}</Text>
                    <View style={styles.totalRow}>
                      <Text style={styles.planTotal}>{p.total}</Text>
                      {p.oldPrice ? <Text style={styles.planOld}>{p.oldPrice}</Text> : null}
                    </View>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color="#C8CBD3" />
                </View>
              </TouchableOpacity>
            );
          })}

          <TouchableOpacity style={styles.faqCard} activeOpacity={0.8}>
            <View style={styles.faqLeft}>
              <Ionicons name="help-circle" size={22} color="#8B91A5" />
              <Text style={styles.faqText}>FAQ</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#C8CBD3" />
          </TouchableOpacity>
        </View>
      </ScrollView>

      <View style={styles.bottom}>
        <TouchableOpacity
          testID="start-btn"
          style={styles.startBtn}
          onPress={async () => {
            await AsyncStorage.multiSet([
              ['subscription_tier', selected],
              ['subscription_active', 'true'],
            ]);
            goAfterSubscribe();
          }}
          activeOpacity={0.95}
        >
          <Text style={styles.startBtnText}>Abunəlik al</Text>
        </TouchableOpacity>

        {variant === 'onboarding' ? (
          <TouchableOpacity style={styles.skipBtn} onPress={() => router.replace('/(tabs)')} activeOpacity={0.8}>
            <Text style={styles.skipText}>Sonra</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  stackHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#EFEFF3',
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
  },
  screenTitle: { fontSize: 30, fontWeight: '800', color: '#111827', letterSpacing: -0.4 },
  headerRightSpacer: { width: 38, height: 38 },
  content: { paddingBottom: 20 },
  heroTitle: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '800',
    color: '#151826',
    textAlign: 'center',
    paddingHorizontal: 20,
    marginTop: 8,
  },
  heroSub: {
    marginTop: 8,
    fontSize: 15,
    lineHeight: 21,
    color: '#9AA0AE',
    textAlign: 'center',
    paddingHorizontal: 28,
    marginBottom: 14,
  },
  listWrap: { paddingHorizontal: 14, gap: 10 },
  planCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: '#E6E8EE',
    overflow: 'hidden',
  },
  planCardSelected: {
    borderColor: '#4F46E5',
    borderWidth: 2,
  },
  promoBar: {
    paddingVertical: 6,
    alignItems: 'center',
  },
  promoText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  planRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    gap: 10,
  },
  planBadge: {
    width: 78,
    height: 62,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  planBadgeText: {
    color: '#7CF9E6',
    fontSize: 30,
    fontWeight: '900',
    letterSpacing: -0.8,
    textShadowColor: 'rgba(15, 23, 42, 0.35)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 3,
  },
  planMain: { flex: 1 },
  planTitle: { fontSize: 24, lineHeight: 28, fontWeight: '800', color: '#101827' },
  planMonthly: { marginTop: 4, fontSize: 16, fontWeight: '700', color: '#2E46D6' },
  totalRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  planTotal: { fontSize: 22, fontWeight: '700', color: '#9AA0AE' },
  planOld: {
    fontSize: 18,
    color: '#B6BBC8',
    textDecorationLine: 'line-through',
  },
  faqCard: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#E6E8EE',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 15,
    backgroundColor: '#FFFFFF',
  },
  faqLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  faqText: { fontSize: 18, fontWeight: '700', color: '#262C3D' },
  bottom: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16 },
  startBtn: {
    backgroundColor: Colors.button,
    borderRadius: 16,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  startBtnText: { color: '#FFF', fontSize: 18, fontWeight: '800', letterSpacing: 0.2 },
  skipBtn: { marginTop: 8, alignItems: 'center', justifyContent: 'center', paddingVertical: 8 },
  skipText: { fontSize: 15, color: '#7B8191', fontWeight: '600' },
});
