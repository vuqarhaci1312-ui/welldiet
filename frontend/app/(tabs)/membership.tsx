import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, usePathname } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ProductTourAnchor } from '../../src/components/ProductTourAnchor';
import { useTourTabScrollRef } from '../../src/context/ProductTourContext';

function MenuRow({
  icon,
  iconBg,
  iconColor,
  title,
  titleColor = '#1A1A2E',
  onPress,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  iconBg: string;
  iconColor: string;
  title: string;
  titleColor?: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={st.menuRow} onPress={onPress} activeOpacity={0.75}>
      <View style={[st.menuIconWrap, { backgroundColor: iconBg }]}>
        <Ionicons name={icon} size={22} color={iconColor} />
      </View>
      <Text style={[st.menuTitle, { color: titleColor }]}>{title}</Text>
      <Ionicons name="chevron-forward" size={20} color="#C4C4C4" />
    </TouchableOpacity>
  );
}

export default function MembershipScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const tourScrollRef = useTourTabScrollRef('membership');
  const [hasSubscription, setHasSubscription] = useState(false);
  const [tierLabel, setTierLabel] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [active, tier] = await Promise.all([
        AsyncStorage.getItem('subscription_active'),
        AsyncStorage.getItem('subscription_tier'),
      ]);
      const ok = active === 'true';
      setHasSubscription(ok);
      if (!ok) {
        setTierLabel(null);
        return;
      }
      const t = tier === 'elite' ? 'Elite' : tier === 'premium' ? 'Premium' : tier === 'basic' ? 'Sadə' : '';
      setTierLabel(t || 'Aktiv');
    } catch {
      setHasSubscription(false);
      setTierLabel(null);
    }
  }, []);

  /** `@react-navigation/native` useFocusEffect bəzən Expo Router-da "NavigationContainer" xətası verir — pathname ilə yeniləyirik */
  useEffect(() => {
    if (pathname.includes('membership')) {
      load();
    }
  }, [pathname, load]);

  function tap() {
    if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }

  return (
    <SafeAreaView style={st.root} edges={['top']}>
      <ScrollView
        ref={tourScrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={st.scroll}
      >
        <View style={st.header}>
          <Text style={st.headerTitle}>Mənim abunəliyim</Text>
          <TouchableOpacity
            style={st.bellBtn}
            onPress={() => {
              tap();
              router.push('/notifications' as any);
            }}
            hitSlop={10}
          >
            <Ionicons name="notifications-outline" size={26} color="#1A1A2E" />
          </TouchableOpacity>
        </View>

        <ProductTourAnchor tourKey="membership_status">
          <View style={st.statusCard}>
            <Text style={st.statusText}>
              {hasSubscription && tierLabel ? `${tierLabel} abunəlik` : 'Abunəlik yoxdur'}
            </Text>
          </View>
        </ProductTourAnchor>

        <Text style={st.sectionLabel}>Abunəlik və əlavələr al</Text>

        <ProductTourAnchor tourKey="membership_menu">
          <View style={st.menuCard}>
            <MenuRow
              icon="bag-check"
              iconBg="#E8F1FF"
              iconColor="#2563EB"
              title="Abunəlik al"
              titleColor="#2563EB"
              onPress={() => {
                tap();
                router.push('/subscription' as any);
              }}
            />
            <View style={st.menuDivider} />
            <MenuRow
              icon="pricetag"
              iconBg="#E8F8EF"
              iconColor="#16A34A"
              title="Promokodu aktivləşdir"
              onPress={() => {
                tap();
                router.push('/promo-code' as any);
              }}
            />
            <View style={st.menuDivider} />
            <MenuRow
              icon="gift"
              iconBg="#FCE7F3"
              iconColor="#DB2777"
              title="Hədiyyə olaraq abunəlik al"
              onPress={() => {
                tap();
                router.push('/subscription' as any);
              }}
            />
          </View>
        </ProductTourAnchor>

        <View style={st.menuCard}>
          <MenuRow
            icon="help-circle"
            iconBg="#EDE9FE"
            iconColor="#7C3AED"
            title="Tez-tez verilən suallar"
            onPress={() => {
              tap();
              router.push('/complaints' as any);
            }}
          />
        </View>

        <View style={{ height: 24 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  scroll: { paddingBottom: 32 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 16,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1A1A2E',
    letterSpacing: -0.5,
  },
  bellBtn: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusCard: {
    marginHorizontal: 20,
    backgroundColor: '#EDE9FE',
    borderRadius: 20,
    minHeight: 120,
    padding: 20,
    justifyContent: 'center',
    marginBottom: 20,
  },
  statusText: {
    fontSize: 17,
    fontWeight: '600',
    color: '#9CA3AF',
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#9CA3AF',
    paddingHorizontal: 24,
    marginBottom: 10,
  },
  menuCard: {
    marginHorizontal: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F0F0F0',
    overflow: 'hidden',
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    gap: 14,
  },
  menuIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
  },
  menuDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#ECECEC',
    marginLeft: 70,
  },
});
