/**
 * Çəki seçimi — native Picker (iOS/Android). FlatList/skroll snap etibarlı olmadığı üçün.
 */
import React, { useMemo, useCallback } from 'react';
import { View, Text, StyleSheet, Platform, TextInput } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import * as Haptics from 'expo-haptics';

const MIN_KG = 30;
const MAX_KG = 200;

function round1(n: number) {
  return Math.round(n * 10) / 10;
}

const INT_OPTIONS = Array.from({ length: MAX_KG - MIN_KG + 1 }, (_, i) => MIN_KG + i);

function clampIntKg(n: number): number {
  const r = Math.round(n);
  return Math.max(MIN_KG, Math.min(MAX_KG, r));
}

type Props = {
  valueKg: number;
  onChangeKg: (kg: number) => void;
};

/** Yalnız tam kq — tək çarx */
export function WeightKgPickers({ valueKg, onChangeKg }: Props) {
  const intVal = useMemo(() => clampIntKg(valueKg), [valueKg]);

  const onPick = useCallback(
    (nextInt: number) => {
      onChangeKg(clampIntKg(nextInt));
      if (Platform.OS === 'ios') {
        Haptics.selectionAsync();
      }
    },
    [onChangeKg],
  );

  if (Platform.OS === 'web') {
    return <WebWeightInteger valueKg={valueKg} onChangeKg={onChangeKg} />;
  }

  return (
    <View style={styles.row}>
      <View style={styles.pickerColWide}>
        <Picker
          selectedValue={intVal}
          onValueChange={v => onPick(Number(v))}
          style={styles.picker}
          {...(Platform.OS === 'ios' ? { itemStyle: styles.itemStyle } : { mode: 'dialog' as const })}
        >
          {INT_OPTIONS.map(n => (
            <Picker.Item key={n} label={String(n)} value={n} />
          ))}
        </Picker>
      </View>
      <Text style={styles.unit}>kq</Text>
    </View>
  );
}

function WebWeightInteger({ valueKg, onChangeKg }: Props) {
  const whole = useMemo(() => clampIntKg(valueKg), [valueKg]);

  return (
    <View style={styles.webRow}>
      <TextInput
        style={[styles.webInput, { width: 120 }]}
        keyboardType="number-pad"
        value={String(whole)}
        onChangeText={t => {
          const w = parseInt(t.replace(/\D/g, ''), 10);
          if (Number.isNaN(w)) return;
          onChangeKg(clampIntKg(w));
        }}
      />
      <Text style={styles.unit}>kq</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    height: Platform.OS === 'ios' ? 200 : 56,
  },
  pickerColWide: { width: 160 },
  picker: { width: '100%' },
  itemStyle: { fontSize: 22, color: '#1A1A2E' },
  unit: { fontSize: 22, fontWeight: '700', color: '#999', marginLeft: 8 },
  webRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 16 },
  webInput: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 14,
    fontSize: 28,
    fontWeight: '800',
    width: 88,
    textAlign: 'center',
    color: '#1A1A2E',
  },
});

const MIN_G = 30;
const MAX_G = 200;
const STEP_G = 0.5;

const GOAL_ITEMS = Array.from(
  { length: Math.round((MAX_G - MIN_G) / STEP_G) + 1 },
  (_, i) => round1(MIN_G + i * STEP_G),
);

/**
 * Kilo alma: yalnız cari çəkidən ən azı 1 kq yuxarı hədəflər.
 * Arıqlama: yalnız cari çəkidən ən azı 1 kq aşağı hədəflər.
 * Digər məqsədlər: tam aralıq.
 */
export function getGoalPickerItems(
  currentWeightKg: number,
  mode: 'gain' | 'lose' | 'any',
): number[] {
  const cw = round1(currentWeightKg);
  if (mode === 'any') return GOAL_ITEMS;
  if (mode === 'gain') {
    const f = GOAL_ITEMS.filter(x => x >= cw + 1);
    return f.length ? f : GOAL_ITEMS.slice(-1);
  }
  const f = GOAL_ITEMS.filter(x => x <= cw - 1);
  return f.length ? f : GOAL_ITEMS.slice(0, 1);
}

type GoalProps = {
  valueKg: number;
  onChangeKg: (kg: number) => void;
  /** Verilməzsə 30–200. `getGoalPickerItems` nəticəsini ötürün. */
  pickerItems?: number[];
};

/** Hədəf çəki — 0.5 kq addım, tək çarx */
export function GoalWeightPicker({ valueKg, onChangeKg, pickerItems }: GoalProps) {
  const items = useMemo(() => {
    const raw = pickerItems ?? GOAL_ITEMS;
    return raw.length ? raw : GOAL_ITEMS;
  }, [pickerItems]);

  const selected = useMemo(() => {
    const v = round1(valueKg);
    let best = items[0];
    let bestD = Math.abs(best - v);
    for (const x of items) {
      const d = Math.abs(x - v);
      if (d < bestD) {
        best = x;
        bestD = d;
      }
    }
    return best;
  }, [valueKg, items]);

  const onPick = useCallback(
    (v: number) => {
      onChangeKg(round1(v));
      if (Platform.OS === 'ios') Haptics.selectionAsync();
    },
    [onChangeKg],
  );

  if (Platform.OS === 'web') {
    const minW = items[0];
    const maxW = items[items.length - 1];
    return (
      <View style={styles.webRow}>
        <TextInput
          style={[styles.webInput, { width: 120 }]}
          keyboardType="decimal-pad"
          value={String(selected)}
          onChangeText={t => {
            const n = parseFloat(t.replace(',', '.'));
            if (Number.isNaN(n)) return;
            const r = round1(Math.max(minW, Math.min(maxW, n)));
            const snap = items.reduce((a, b) => (Math.abs(b - r) < Math.abs(a - r) ? b : a));
            onChangeKg(snap);
          }}
        />
        <Text style={styles.unit}>kq</Text>
      </View>
    );
  }

  return (
    <View style={[styles.row, { height: Platform.OS === 'ios' ? 200 : 56 }]}>
      <View style={{ width: 200 }}>
        <Picker
          selectedValue={selected}
          onValueChange={v => onPick(Number(v))}
          style={styles.picker}
          {...(Platform.OS === 'ios' ? { itemStyle: styles.itemStyle } : { mode: 'dialog' as const })}
        >
          {items.map(v => (
            <Picker.Item key={String(v)} label={`${v.toFixed(1)}`} value={v} />
          ))}
        </Picker>
      </View>
      <Text style={styles.unit}>kq</Text>
    </View>
  );
}
