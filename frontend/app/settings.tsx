import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Platform,
  Linking,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Constants from 'expo-constants';
import { Colors, Spacing, Radius } from '../src/utils/theme';

function SettingsRow({
  icon,
  label,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={st.row}
      onPress={() => {
        if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
      activeOpacity={0.65}
    >
      <View style={st.iconCircle}>
        <Ionicons name={icon} size={22} color={Colors.button} />
      </View>
      <Text style={st.rowLabel}>{label}</Text>
      <Ionicons name="chevron-forward" size={20} color="#C7C7CC" />
    </TouchableOpacity>
  );
}

function SettingsRowPlain({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <TouchableOpacity
      style={st.rowPlain}
      onPress={() => {
        if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
      activeOpacity={0.65}
    >
      <Text style={st.rowLabel}>{label}</Text>
      <Ionicons name="chevron-forward" size={20} color="#C7C7CC" />
    </TouchableOpacity>
  );
}

export default function SettingsScreen() {
  const router = useRouter();
  const appVersion = Constants.expoConfig?.version ?? '1.0.0';

  function soon() {
    Alert.alert('Tezliklə', 'Bu funksiya tezliklə əlavə ediləcək.');
  }

  return (
    <SafeAreaView style={st.safe} edges={['top']}>
      <View style={st.header}>
        <TouchableOpacity style={st.headerBtn} onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={26} color={Colors.text} />
        </TouchableOpacity>
        <Text style={st.headerTitle}>Tənzimləmələr</Text>
        <View style={st.headerBtn} />
      </View>

      <ScrollView style={st.scroll} contentContainerStyle={st.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={st.card}>
          <SettingsRow
            icon="person-outline"
            label="Şəxsi məlumatlar"
            onPress={() => router.push('/profile-details')}
          />
          <View style={st.divider} />
          <SettingsRow icon="shield-checkmark-outline" label="Məxfilik" onPress={soon} />
          <View style={st.divider} />
          <SettingsRow icon="location-outline" label="Ünvanı dəyiş" onPress={() => router.push('/addresses')} />
          <View style={st.divider} />
          <SettingsRow icon="flag-outline" label="Hədəfi dəyiş" onPress={soon} />
          <View style={st.divider} />
          <SettingsRow
            icon="receipt-outline"
            label="Ödəniş tarixçəsi"
            onPress={() => router.push('/subscription')}
          />
        </View>

        <View style={st.spacer} />

        <View style={st.card}>
          <SettingsRowPlain label="Sənədlər" onPress={() => Alert.alert('Sənədlər', 'Tezliklə əlavə ediləcək.')} />
          <View style={st.dividerPlain} />
          <SettingsRowPlain
            label="Tətbiq haqqında"
            onPress={() =>
              Alert.alert(
                'WellDiet',
                `Versiya ${appVersion}\nFərdi qidalanma və izləmə.\nhttps://welldiet.az`,
              )
            }
          />
        </View>

        <Text style={st.socialTitle}>WellDiet sosial şəbəkələr</Text>
        <TouchableOpacity
          style={st.instaBtn}
          onPress={() => Linking.openURL('https://instagram.com/welldiet.az').catch(() => {})}
          activeOpacity={0.8}
        >
          <Ionicons name="logo-instagram" size={36} color="#E4405F" />
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E5E5EA',
  },
  headerBtn: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 17, fontWeight: '700', color: Colors.text },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: Spacing.lg, paddingTop: 16 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#E5E5EA',
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 14,
    minHeight: 52,
  },
  rowPlain: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    minHeight: 48,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(197, 232, 77, 0.28)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  rowLabel: { flex: 1, fontSize: 16, color: Colors.text, fontWeight: '500' },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: '#E5E5EA', marginLeft: 66 },
  dividerPlain: { height: StyleSheet.hairlineWidth, backgroundColor: '#E5E5EA', marginLeft: 16 },
  spacer: { height: 20 },
  socialTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 28,
    marginBottom: 14,
  },
  instaBtn: { alignSelf: 'flex-start', padding: 4 },
});
