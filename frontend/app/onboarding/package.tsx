import { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radius, Shadows } from '../../src/utils/theme';

const packages = [
  { id: 'basic', name: 'Əsas', price: '89', features: ['Gündəlik 3 öğün çatdırılma', 'Dietoloqla həftəlik yoxlama', 'Əsas analitika'] },
  { id: 'premium', name: 'Premium', price: '149', recommended: true, features: ['Əsas paketdəki hər şey', 'İdman zalı girişi', 'Fitness treneri', 'Psixoloqla aylıq görüş', 'Genişləndirilmiş analitika'] },
  { id: 'elite', name: 'Elite', price: '249', features: ['Premium paketdəki hər şey', 'Gündəlik ekspert çatı', 'Qrup sessiyaları', 'Ev ziyarəti', 'Tam bədən analizi'] },
];

export default function PackageScreen() {
  const router = useRouter();
  const [selected, setSelected] = useState('premium');

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerRow}>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: '100%' }]} />
        </View>
      </View>
      <Text style={styles.title}>Paketinizi seçin</Text>
      <Text style={styles.subtitle}>İstənilən vaxt planınızı dəyişdirə bilərsiniz</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.packagesRow} snapToInterval={300} decelerationRate="fast">
        {packages.map(p => (
          <TouchableOpacity testID={`pkg-${p.id}`} key={p.id} style={[styles.packageCard, selected === p.id && styles.packageCardSelected]} onPress={() => setSelected(p.id)}>
            {p.recommended && (
              <View style={styles.recommendBadge}>
                <Text style={styles.recommendText}>Tövsiyə olunur</Text>
              </View>
            )}
            <Text style={styles.pkgName}>{p.name}</Text>
            <View style={styles.priceRow}>
              <Text style={styles.priceValue}>{p.price}</Text>
              <Text style={styles.priceCurrency}> AZN/ay</Text>
            </View>
            <View style={styles.featuresList}>
              {p.features.map((f, i) => (
                <View key={i} style={styles.featureRow}>
                  <Ionicons name="checkmark-circle" size={18} color={selected === p.id ? Colors.primary : Colors.success} />
                  <Text style={styles.featureText}>{f}</Text>
                </View>
              ))}
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
      <View style={styles.bottom}>
        <TouchableOpacity testID="start-btn" style={styles.startBtn} onPress={() => router.replace('/(tabs)')}>
          <Text style={styles.startBtnText}>Başla — {packages.find(p => p.id === selected)?.price} AZN/ay</Text>
        </TouchableOpacity>
        <Text style={styles.trialText}>7 gün pulsuz sınaq müddəti</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  headerRow: { paddingHorizontal: Spacing.lg, paddingTop: 12 },
  progressBar: { height: 4, backgroundColor: Colors.border, borderRadius: 2 },
  progressFill: { height: 4, backgroundColor: Colors.primary, borderRadius: 2 },
  title: { fontSize: 28, fontWeight: 'bold', color: Colors.text, paddingHorizontal: Spacing.lg, marginTop: 24 },
  subtitle: { fontSize: 15, color: Colors.textSecondary, paddingHorizontal: Spacing.lg, marginTop: 8, marginBottom: 24 },
  packagesRow: { paddingHorizontal: Spacing.lg, gap: 14, paddingBottom: 16 },
  packageCard: { width: 280, backgroundColor: Colors.card, borderRadius: Radius.xl, padding: 24, borderWidth: 2, borderColor: 'transparent' },
  packageCardSelected: { borderColor: Colors.primary, backgroundColor: '#FAFFF0' },
  recommendBadge: { backgroundColor: Colors.primary, borderRadius: Radius.pill, paddingVertical: 4, paddingHorizontal: 12, alignSelf: 'flex-start', marginBottom: 12 },
  recommendText: { fontSize: 12, fontWeight: '700', color: Colors.button },
  pkgName: { fontSize: 22, fontWeight: 'bold', color: Colors.text, marginBottom: 8 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', marginBottom: 20 },
  priceValue: { fontSize: 36, fontWeight: 'bold', color: Colors.text },
  priceCurrency: { fontSize: 16, color: Colors.textSecondary },
  featuresList: { gap: 10 },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  featureText: { fontSize: 14, color: Colors.text, flex: 1 },
  bottom: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.lg, gap: 12 },
  startBtn: { backgroundColor: Colors.button, borderRadius: Radius.xl, paddingVertical: 18, alignItems: 'center' },
  startBtnText: { color: '#FFF', fontSize: 17, fontWeight: '700' },
  trialText: { fontSize: 14, color: Colors.textSecondary, textAlign: 'center' },
});
