import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Colors } from '../src/utils/theme';
import { api } from '../src/utils/api';

export default function InBodyScreen() {
  const router = useRouter();
  const [d, setD] = useState<any>(null);

  const load = useCallback(async () => {
    try { setD(await api.getInBody()); } catch {}
  }, []);

  useEffect(() => { load(); }, [load]);

  const rows = d
    ? [
        { label: 'Çəki (Weight)', value: `${d.weight_kg} kq`, icon: 'scale-outline' as const, color: '#10B981' },
        { label: 'Bədən yağı %', value: `${d.body_fat_pct}%`, icon: 'pie-chart-outline' as const, color: '#F59E0B' },
        { label: 'Əzələ kütləsi', value: `${d.muscle_mass_kg} kq`, icon: 'barbell-outline' as const, color: '#3B82F6' },
        { label: 'Bədən suyu %', value: `${d.body_water_pct}%`, icon: 'water-outline' as const, color: '#06B6D4' },
        { label: 'InBody Score', value: String(d.inbody_score), icon: 'trophy-outline' as const, color: '#8B5CF6' },
      ]
    : [];

  return (
    <SafeAreaView style={s.container}>
      <View style={s.header}>
        <TouchableOpacity style={s.back} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color="#1A1A2E" />
        </TouchableOpacity>
        <Text style={s.title}>InBody nəticələri</Text>
        <View style={{ width: 44 }} />
      </View>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <Text style={s.note}>
          Nəticələr dietoloq tərəfindən InBody aparatına əsasən daxil edilir (demo məlumat).
        </Text>
        {d?.measured_at && (
          <Text style={s.date}>Ölçüm: {d.measured_at.replace('T', ' ').slice(0, 16)}</Text>
        )}
        {rows.map((r, i) => (
          <Animated.View key={r.label} entering={FadeInDown.delay(80 + i * 60)} style={s.row}>
            <View style={[s.iconBox, { backgroundColor: r.color + '18' }]}>
              <Ionicons name={r.icon} size={22} color={r.color} />
            </View>
            <Text style={s.rowLabel}>{r.label}</Text>
            <Text style={s.rowVal}>{r.value}</Text>
          </Animated.View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAFBFC' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 8 },
  back: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFF', justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 18, fontWeight: '700', color: '#1A1A2E' },
  scroll: { padding: 20 },
  note: { fontSize: 13, color: '#6B7280', lineHeight: 19, marginBottom: 8 },
  date: { fontSize: 12, color: '#9CA3AF', marginBottom: 16 },
  row: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', borderRadius: 16, padding: 16, marginBottom: 10,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 4, elevation: 1,
  },
  iconBox: { width: 44, height: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginRight: 14 },
  rowLabel: { flex: 1, fontSize: 15, fontWeight: '600', color: '#374151' },
  rowVal: { fontSize: 17, fontWeight: '800', color: '#1A1A2E' },
});
