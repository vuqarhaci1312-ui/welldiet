import { useState, useMemo, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { Picker } from '@react-native-picker/picker';
import { Colors } from '../../src/utils/theme';

const MONTHS = ['Yan', 'Fev', 'Mar', 'Apr', 'May', 'İyn', 'İyl', 'Avq', 'Sen', 'Okt', 'Noy', 'Dek'];
const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 10 }, (_, i) => CURRENT_YEAR + i);

function range(start: number, end: number) {
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}

function daysInMonth(year: number, month1to12: number) {
  return new Date(year, month1to12, 0).getDate();
}

export default function DatePickerScreen() {
  const router = useRouter();
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  const currentDay = now.getDate();

  // Default selection starts from real current date.
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [selectedDay, setSelectedDay] = useState(currentDay);

  const monthOptions = useMemo(
    () => (selectedYear === currentYear ? range(currentMonth, 12) : range(1, 12)),
    [selectedYear, currentYear, currentMonth],
  );

  const dayOptions = useMemo(() => {
    const maxDay = daysInMonth(selectedYear, selectedMonth);
    return range(1, maxDay);
  }, [selectedYear, selectedMonth]);

  const emitHaptic = useCallback(() => {
    if (Platform.OS === 'ios') {
      Haptics.selectionAsync();
    }
  }, []);

  useEffect(() => {
    const minMonth = selectedYear === currentYear ? currentMonth : 1;
    if (selectedMonth < minMonth) {
      setSelectedMonth(minMonth);
    }
  }, [selectedYear, selectedMonth, currentYear, currentMonth]);

  useEffect(() => {
    const maxDay = daysInMonth(selectedYear, selectedMonth);
    if (selectedDay > maxDay) {
      setSelectedDay(maxDay);
    }
  }, [selectedYear, selectedMonth, selectedDay]);

  async function handleNext() {
    const dateStr = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-${String(selectedDay).padStart(2, '0')}`;
    await AsyncStorage.setItem('onb_target_date', dateStr);
    await AsyncStorage.setItem('onboarding_done', 'true');
    router.replace('/(tabs)');
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => {
            if (router.canGoBack()) router.back();
            else router.replace('/onboarding');
          }}
        >
          <Ionicons name="arrow-back" size={22} color="#1A1A2E" />
        </TouchableOpacity>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: '84%' }]} />
        </View>
      </View>

      <Text style={styles.title}>Hədəf çəkinizə hansı tarixə qədər çatmaq istəyirsiniz?</Text>

      <View style={styles.pickerArea}>
        <View style={styles.pickersRow}>
          <View style={styles.pickerCol}>
            <Picker
              selectedValue={selectedMonth}
              onValueChange={v => {
                setSelectedMonth(Number(v));
                emitHaptic();
              }}
              style={styles.picker}
              {...(Platform.OS === 'ios' ? { itemStyle: styles.pickerItem } : { mode: 'dialog' as const })}
            >
              {monthOptions.map(m => (
                <Picker.Item key={m} label={MONTHS[m - 1]} value={m} />
              ))}
            </Picker>
          </View>
          <View style={styles.pickerCol}>
            <Picker
              selectedValue={selectedDay}
              onValueChange={v => {
                setSelectedDay(Number(v));
                emitHaptic();
              }}
              style={styles.picker}
              {...(Platform.OS === 'ios' ? { itemStyle: styles.pickerItem } : { mode: 'dialog' as const })}
            >
              {dayOptions.map(d => (
                <Picker.Item key={d} label={String(d)} value={d} />
              ))}
            </Picker>
          </View>
          <View style={styles.pickerColYear}>
            <Picker
              selectedValue={selectedYear}
              onValueChange={v => {
                setSelectedYear(Number(v));
                emitHaptic();
              }}
              style={styles.picker}
              {...(Platform.OS === 'ios' ? { itemStyle: styles.pickerItem } : { mode: 'dialog' as const })}
            >
              {YEARS.map(y => (
                <Picker.Item key={y} label={String(y)} value={y} />
              ))}
            </Picker>
          </View>
        </View>
      </View>

      <View style={styles.bottom}>
        <TouchableOpacity style={styles.nextBtn} onPress={handleNext}>
          <Text style={styles.nextBtnText}>Davam et</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 12, gap: 14 },
  backBtn: {
    width: 48, height: 48, borderRadius: 24, backgroundColor: '#FFFFFF',
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 1.5, borderColor: '#ECECEC',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
  },
  progressBar: { flex: 1, height: 6, backgroundColor: '#E8E8E8', borderRadius: 3 },
  progressFill: { height: 6, backgroundColor: Colors.button, borderRadius: 3 },
  title: {
    fontSize: 28, fontWeight: '800', color: '#1A1A2E',
    textAlign: 'center', marginTop: 32, letterSpacing: -0.3,
  },
  pickerArea: { flex: 1, justifyContent: 'center', paddingHorizontal: 24 },
  pickersRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  pickerCol: { width: 96, backgroundColor: 'transparent' },
  pickerColYear: { width: 118, backgroundColor: 'transparent' },
  picker: { width: '100%', backgroundColor: 'transparent' },
  pickerItem: { fontSize: 22, color: '#1A1A2E' },
  bottom: { paddingHorizontal: 24, paddingBottom: 36 },
  nextBtn: { backgroundColor: Colors.button, borderRadius: 16, paddingVertical: 20, alignItems: 'center' },
  nextBtnText: { color: '#FFF', fontSize: 18, fontWeight: '700', letterSpacing: 0.2 },
});
