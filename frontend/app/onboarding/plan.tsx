import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors, Spacing, Radius } from '../../src/utils/theme';

export default function PlanScreen() {
  const router = useRouter();
  const [plan, setPlan] = useState<any>(null);

  useEffect(() => {
    AsyncStorage.getItem('onb_result').then(r => { if (r) setPlan(JSON.parse(r)); });
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: '87%' }]} />
          </View>
        </View>
        <View style={styles.iconWrap}>
          <Ionicons name="sparkles" size={40} color={Colors.primary} />
        </View>
        <Text style={styles.title}>Sizin fərdi planınız hazırdır!</Text>

        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{plan?.daily_calories || 1800}</Text>
            <Text style={styles.statLabel}>kkal / gün</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{plan?.weeks_estimate || 12}</Text>
            <Text style={styles.statLabel}>həftə müddət</Text>
          </View>
        </View>

        <View style={styles.macroCard}>
          <Text style={styles.macroTitle}>Makro bölgüsü</Text>
          <View style={styles.macroRow}>
            <View style={styles.macroItem}>
              <View style={[styles.macroDot, { backgroundColor: Colors.success }]} />
              <Text style={styles.macroLabel}>Zülal {plan?.protein_pct || 30}%</Text>
              <Text style={styles.macroValue}>{plan?.protein_g || 120}q</Text>
            </View>
            <View style={styles.macroItem}>
              <View style={[styles.macroDot, { backgroundColor: Colors.warning }]} />
              <Text style={styles.macroLabel}>Karbohidrat {plan?.carb_pct || 45}%</Text>
              <Text style={styles.macroValue}>{plan?.carb_g || 200}q</Text>
            </View>
            <View style={styles.macroItem}>
              <View style={[styles.macroDot, { backgroundColor: Colors.coral }]} />
              <Text style={styles.macroLabel}>Yağ {plan?.fat_pct || 25}%</Text>
              <Text style={styles.macroValue}>{plan?.fat_g || 55}q</Text>
            </View>
          </View>
        </View>

        <View style={styles.bmiCard}>
          <Text style={styles.bmiTitle}>BMİ: {plan?.bmi || 24.5}</Text>
          <Text style={styles.bmiDesc}>
            {(plan?.bmi || 24.5) < 18.5 ? 'Çəki çatışmazlığı' :
             (plan?.bmi || 24.5) < 25 ? 'Normal çəki' :
             (plan?.bmi || 24.5) < 30 ? 'Artıq çəki' : 'Piylənmə'} kateqoriyası
          </Text>
        </View>

        <View style={styles.expertCard}>
          <View style={styles.expertAvatar}>
            <Ionicons name="person" size={28} color={Colors.button} />
          </View>
          <View style={styles.expertInfo}>
            <Text style={styles.expertName}>Dr. Aytən Musayeva</Text>
            <Text style={styles.expertSpec}>Klinik Diyetoloq, PhD</Text>
          </View>
        </View>
      </ScrollView>

      <View style={styles.bottom}>
        <TouchableOpacity testID="next-btn" style={styles.nextBtn} onPress={() => router.push('/onboarding/package')}>
          <Text style={styles.nextBtnText}>Paketi seç</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: Spacing.lg, paddingBottom: 100 },
  header: { paddingTop: 12 },
  progressBar: { height: 4, backgroundColor: Colors.border, borderRadius: 2 },
  progressFill: { height: 4, backgroundColor: Colors.button, borderRadius: 2 },
  iconWrap: { width: 80, height: 80, borderRadius: 40, backgroundColor: Colors.card, justifyContent: 'center', alignItems: 'center', alignSelf: 'center', marginTop: 32 },
  title: { fontSize: 26, fontWeight: 'bold', color: Colors.text, textAlign: 'center', marginTop: 20, marginBottom: 28 },
  statsGrid: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  statCard: { flex: 1, backgroundColor: Colors.card, borderRadius: Radius.xl, padding: 20, alignItems: 'center' },
  statValue: { fontSize: 32, fontWeight: 'bold', color: Colors.text },
  statLabel: { fontSize: 14, color: Colors.textSecondary, marginTop: 4 },
  macroCard: { backgroundColor: Colors.card, borderRadius: Radius.xl, padding: 20, marginBottom: 16 },
  macroTitle: { fontSize: 17, fontWeight: '700', color: Colors.text, marginBottom: 16 },
  macroRow: { gap: 12 },
  macroItem: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  macroDot: { width: 12, height: 12, borderRadius: 6 },
  macroLabel: { flex: 1, fontSize: 15, color: Colors.text },
  macroValue: { fontSize: 15, fontWeight: '700', color: Colors.text },
  bmiCard: { backgroundColor: '#FEF3C7', borderRadius: Radius.xl, padding: 20, marginBottom: 16 },
  bmiTitle: { fontSize: 18, fontWeight: '700', color: Colors.text },
  bmiDesc: { fontSize: 14, color: Colors.textSecondary, marginTop: 4 },
  expertCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.card, borderRadius: Radius.xl, padding: 16, gap: 14 },
  expertAvatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#E8F5E9', justifyContent: 'center', alignItems: 'center' },
  expertInfo: { flex: 1 },
  expertName: { fontSize: 16, fontWeight: '700', color: Colors.text },
  expertSpec: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  bottom: { position: 'absolute', bottom: 0, left: 0, right: 0, paddingHorizontal: Spacing.lg, paddingBottom: Spacing.lg, backgroundColor: Colors.background },
  nextBtn: { backgroundColor: Colors.button, borderRadius: Radius.xl, paddingVertical: 18, alignItems: 'center' },
  nextBtnText: { color: '#FFF', fontSize: 17, fontWeight: '700' },
});
