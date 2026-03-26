import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Svg, { Polyline, Line, Circle as SvgCircle } from 'react-native-svg';
import { Colors, Radius, Spacing, Shadows } from '../src/utils/theme';

type Metric = 'weight' | 'inbody';
type RangeMode = '1m' | '3m' | 'custom';

type HistoryPoint = {
  date: Date;
  weight: number;
  inbody: number;
};

function fmtDate(d: Date) {
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yy = d.getFullYear();
  return `${dd}.${mm}.${yy}`;
}

function addDays(base: Date, days: number) {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return d;
}

function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

function sameDate(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function monthLabel(d: Date) {
  const m = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'İyun', 'İyul', 'Avqust', 'Sentyabr', 'Oktyabr', 'Noyabr', 'Dekabr'];
  return `${m[d.getMonth()]} ${d.getFullYear()}`;
}

function StatCard({
  icon,
  title,
  value,
  subtitle,
  color,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  title: string;
  value: string;
  subtitle: string;
  color: string;
}) {
  return (
    <View style={s.card}>
      <View style={[s.iconWrap, { backgroundColor: `${color}22` }]}>
        <Ionicons name={icon} size={22} color={color} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={s.cardTitle}>{title}</Text>
        <Text style={s.cardValue}>{value}</Text>
        <Text style={s.cardSubtitle}>{subtitle}</Text>
      </View>
    </View>
  );
}

function TrendChart({
  points,
  color,
  yFormatter,
}: {
  points: { label: string; value: number }[];
  color: string;
  yFormatter: (n: number) => string;
}) {
  if (points.length === 0) return null;
  const W = 320;
  const H = 140;
  const PAD_X = 14;
  const PAD_Y = 16;
  const innerW = W - PAD_X * 2;
  const innerH = H - PAD_Y * 2;

  const values = points.map(p => p.value);
  const minV = Math.min(...values);
  const maxV = Math.max(...values);
  const span = Math.max(0.01, maxV - minV);

  const coords = points.map((p, i) => {
    const x = PAD_X + (innerW * i) / Math.max(1, points.length - 1);
    const y = PAD_Y + ((maxV - p.value) / span) * innerH;
    return { x, y };
  });
  const polylinePoints = coords.map(c => `${c.x},${c.y}`).join(' ');

  return (
    <View style={s.chartCard}>
      <View style={s.chartHead}>
        <Text style={s.chartTitle}>İrəliləyiş qrafiki</Text>
        <Text style={s.chartValueRange}>
          Min: {yFormatter(minV)} · Max: {yFormatter(maxV)}
        </Text>
      </View>

      <Svg width={W} height={H}>
        <Line x1={PAD_X} y1={PAD_Y} x2={PAD_X} y2={H - PAD_Y} stroke="#E5E7EB" strokeWidth={1} />
        <Line x1={PAD_X} y1={H - PAD_Y} x2={W - PAD_X} y2={H - PAD_Y} stroke="#E5E7EB" strokeWidth={1} />
        <Polyline points={polylinePoints} fill="none" stroke={color} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
        {coords.map((c, i) => (
          <SvgCircle key={i} cx={c.x} cy={c.y} r={4} fill={color} />
        ))}
      </Svg>

      <View style={s.xLabels}>
        {points.map((p, i) => (
          <Text key={`${p.label}-${i}`} style={s.xLabel}>
            {p.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

function HistoryTable({
  rows,
  metricLabel,
  metricFormatter,
}: {
  rows: { date: string; value: number; delta: number }[];
  metricLabel: string;
  metricFormatter: (n: number) => string;
}) {
  return (
    <View style={s.tableCard}>
      <Text style={s.tableTitle}>Tarixçə cədvəli</Text>
      <View style={s.tableHead}>
        <Text style={[s.th, { flex: 1.2 }]}>Tarix</Text>
        <Text style={[s.th, { flex: 1 }]}>Nəticə</Text>
        <Text style={[s.th, { flex: 1, textAlign: 'right' }]}>Dəyişmə</Text>
      </View>
      {rows.map((r, i) => (
        <View key={`${r.date}-${i}`} style={s.tr}>
          <Text style={[s.td, { flex: 1.2 }]}>{r.date}</Text>
          <Text style={[s.td, { flex: 1 }]}>{metricFormatter(r.value)}</Text>
          <Text style={[s.td, { flex: 1, textAlign: 'right', color: r.delta <= 0 ? Colors.success : '#F59E0B' }]}>
            {r.delta > 0 ? '+' : ''}
            {metricLabel === 'kq' ? `${r.delta.toFixed(1)} ${metricLabel}` : `${r.delta} ${metricLabel}`}
          </Text>
        </View>
      ))}
    </View>
  );
}

export default function MyStatsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    metric?: Metric;
    currentWeight?: string;
    startWeight?: string;
    goalWeight?: string;
    inbodyScore?: string;
  }>();

  const metric: Metric = params.metric === 'inbody' ? 'inbody' : 'weight';
  const currentWeight = Number(params.currentWeight || 70.5);
  const startWeight = Number(params.startWeight || 76);
  const goalWeight = Number(params.goalWeight || 68);
  const inbodyScore = Number(params.inbodyScore || 78);
  const remainToGoal = Math.abs(currentWeight - goalWeight);

  const today = new Date(2026, 2, 24);
  const history = useMemo<HistoryPoint[]>(() => {
    const result: HistoryPoint[] = [];
    const points = [
      { dayOffset: -180, weight: startWeight + 1.2, inbody: Math.max(40, inbodyScore - 12) },
      { dayOffset: -150, weight: startWeight + 0.6, inbody: Math.max(40, inbodyScore - 10) },
      { dayOffset: -120, weight: startWeight, inbody: Math.max(40, inbodyScore - 8) },
      { dayOffset: -90, weight: startWeight - 1.2, inbody: Math.max(40, inbodyScore - 6) },
      { dayOffset: -60, weight: startWeight - 2.1, inbody: Math.max(40, inbodyScore - 4) },
      { dayOffset: -45, weight: startWeight - 3.0, inbody: Math.max(40, inbodyScore - 3) },
      { dayOffset: -30, weight: startWeight - 4.1, inbody: Math.max(40, inbodyScore - 2) },
      { dayOffset: -14, weight: currentWeight + 0.6, inbody: Math.max(40, inbodyScore - 1) },
      { dayOffset: 0, weight: currentWeight, inbody: inbodyScore },
    ];
    for (const p of points) {
      result.push({
        date: addDays(today, p.dayOffset),
        weight: Number(p.weight.toFixed(1)),
        inbody: Math.round(p.inbody),
      });
    }
    return result.sort((a, b) => a.date.getTime() - b.date.getTime());
  }, [currentWeight, inbodyScore, startWeight, today]);

  const [rangeMode, setRangeMode] = useState<RangeMode>('1m');
  const [customStart, setCustomStart] = useState(addDays(today, -30));
  const [customEnd, setCustomEnd] = useState(today);
  const [pickerOpen, setPickerOpen] = useState<null | 'start' | 'end'>(null);
  const [calendarVisible, setCalendarVisible] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(startOfMonth(today));

  const rangeStart = useMemo(() => {
    if (rangeMode === '1m') return addDays(today, -30);
    if (rangeMode === '3m') return addDays(today, -90);
    return customStart;
  }, [rangeMode, today, customStart]);
  const rangeEnd = rangeMode === 'custom' ? customEnd : today;

  const filtered = useMemo(
    () => history.filter(h => h.date.getTime() >= rangeStart.getTime() && h.date.getTime() <= rangeEnd.getTime()),
    [history, rangeStart, rangeEnd],
  );

  const chartPoints = filtered.map(h => ({
    label: fmtDate(h.date).slice(0, 5),
    value: metric === 'weight' ? h.weight : h.inbody,
  }));

  const rows = filtered.map((h, i) => {
    const value = metric === 'weight' ? h.weight : h.inbody;
    const prev = i === 0 ? value : metric === 'weight' ? filtered[i - 1].weight : filtered[i - 1].inbody;
    const delta = metric === 'weight' ? Number((value - prev).toFixed(1)) : value - prev;
    return { date: fmtDate(h.date), value, delta };
  });

  const openCalendar = (kind: 'start' | 'end') => {
    setPickerOpen(kind);
    setCalendarMonth(startOfMonth(kind === 'start' ? customStart : customEnd));
    setCalendarVisible(true);
  };

  const onSelectDate = (date: Date) => {
    if (!pickerOpen) return;
    if (pickerOpen === 'start') {
      if (date.getTime() <= customEnd.getTime()) setCustomStart(date);
      else setCustomStart(customEnd);
    } else {
      if (date.getTime() >= customStart.getTime()) setCustomEnd(date);
      else setCustomEnd(customStart);
    }
    setCalendarVisible(false);
    setPickerOpen(null);
  };

  const monthStart = startOfMonth(calendarMonth);
  const gridStart = addDays(monthStart, -((monthStart.getDay() + 6) % 7));
  const days: Date[] = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));

  return (
    <SafeAreaView style={s.container}>
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </TouchableOpacity>
        <Text style={s.title}>Statistikalarım</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        {metric === 'weight' ? (
          <StatCard
            icon="scale-outline"
            title="Kilo nəzarəti"
            value={`${currentWeight.toFixed(1)} kq`}
            subtitle={`Hədəfə qalan: ${remainToGoal.toFixed(1)} kq`}
            color="#10B981"
          />
        ) : (
          <StatCard
            icon="analytics-outline"
            title="InBody Score"
            value={String(inbodyScore)}
            subtitle="Bədən kompozisiyasının ümumi balı"
            color="#6366F1"
          />
        )}

        <View style={s.rangeCard}>
          <Text style={s.rangeTitle}>Dövr seçimi</Text>
          <View style={s.rangeRow}>
            <TouchableOpacity style={[s.rangeBtn, rangeMode === '1m' && s.rangeBtnActive]} onPress={() => setRangeMode('1m')}>
              <Text style={[s.rangeBtnText, rangeMode === '1m' && s.rangeBtnTextActive]}>1 ay</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[s.rangeBtn, rangeMode === '3m' && s.rangeBtnActive]} onPress={() => setRangeMode('3m')}>
              <Text style={[s.rangeBtnText, rangeMode === '3m' && s.rangeBtnTextActive]}>3 ay</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[s.rangeBtn, rangeMode === 'custom' && s.rangeBtnActive]} onPress={() => setRangeMode('custom')}>
              <Text style={[s.rangeBtnText, rangeMode === 'custom' && s.rangeBtnTextActive]}>Xüsusi</Text>
            </TouchableOpacity>
          </View>

          {rangeMode === 'custom' ? (
            <View style={s.customRow}>
              <TouchableOpacity style={s.dateBtn} onPress={() => openCalendar('start')}>
                <Ionicons name="calendar-outline" size={16} color={Colors.textSecondary} />
                <Text style={s.dateBtnText}>{fmtDate(customStart)}</Text>
              </TouchableOpacity>
              <Text style={s.dateDash}>—</Text>
              <TouchableOpacity style={s.dateBtn} onPress={() => openCalendar('end')}>
                <Ionicons name="calendar-outline" size={16} color={Colors.textSecondary} />
                <Text style={s.dateBtnText}>{fmtDate(customEnd)}</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          <Text style={s.rangeMeta}>
            Göstərilən aralıq: {fmtDate(rangeStart)} - {fmtDate(rangeEnd)}
          </Text>
        </View>

        <TrendChart
          points={chartPoints}
          color={metric === 'weight' ? '#10B981' : '#6366F1'}
          yFormatter={metric === 'weight' ? (v) => `${v.toFixed(1)} kq` : (v) => `${Math.round(v)}`}
        />

        <HistoryTable
          rows={rows}
          metricLabel={metric === 'weight' ? 'kq' : 'bal'}
          metricFormatter={metric === 'weight' ? (v) => `${v.toFixed(1)} kq` : (v) => `${Math.round(v)}`}
        />
      </ScrollView>

      <Modal visible={calendarVisible} transparent animationType="fade" onRequestClose={() => setCalendarVisible(false)}>
        <View style={s.calOverlay}>
          <View style={s.calCard}>
            <View style={s.calHead}>
              <TouchableOpacity onPress={() => setCalendarMonth(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1))}>
                <Ionicons name="chevron-back" size={20} color={Colors.text} />
              </TouchableOpacity>
              <Text style={s.calTitle}>{monthLabel(calendarMonth)}</Text>
              <TouchableOpacity onPress={() => setCalendarMonth(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1))}>
                <Ionicons name="chevron-forward" size={20} color={Colors.text} />
              </TouchableOpacity>
            </View>

            <View style={s.weekRow}>
              {['B.e', 'Ç.a', 'Ç', 'C.a', 'C', 'Ş', 'B'].map(w => (
                <Text key={w} style={s.weekText}>{w}</Text>
              ))}
            </View>

            <View style={s.daysGrid}>
              {days.map((d, i) => {
                const inMonth = d.getMonth() === monthStart.getMonth();
                const isSelected = pickerOpen === 'start' ? sameDate(d, customStart) : sameDate(d, customEnd);
                const disabled =
                  (pickerOpen === 'start' && d.getTime() > customEnd.getTime()) ||
                  (pickerOpen === 'end' && d.getTime() < customStart.getTime()) ||
                  d.getTime() > today.getTime();
                return (
                  <TouchableOpacity
                    key={`${d.toISOString()}-${i}`}
                    style={[s.dayCell, isSelected && s.dayCellActive]}
                    disabled={disabled}
                    onPress={() => onSelectDate(d)}
                  >
                    <Text style={[s.dayText, !inMonth && s.dayTextMuted, isSelected && s.dayTextActive, disabled && s.dayTextDisabled]}>
                      {d.getDate()}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={s.calCloseBtn}
              onPress={() => {
                setCalendarVisible(false);
                setPickerOpen(null);
              }}
            >
              <Text style={s.calCloseText}>Bağla</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl,
    paddingTop: 8,
    marginBottom: 12,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.card,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: { fontSize: 18, fontWeight: '700', color: Colors.text },
  content: { paddingHorizontal: Spacing.xl, paddingBottom: 24, gap: 12 },

  card: {
    backgroundColor: Colors.card,
    borderRadius: Radius.xxl,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    ...Shadows.sm,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardTitle: { fontSize: 14, fontWeight: '700', color: Colors.text, marginBottom: 4 },
  cardValue: { fontSize: 24, fontWeight: '800', color: Colors.button, marginBottom: 2 },
  cardSubtitle: { fontSize: 12, color: Colors.textSecondary },

  rangeCard: {
    backgroundColor: Colors.card,
    borderRadius: Radius.xl,
    padding: 12,
    ...Shadows.xs,
  },
  rangeTitle: { fontSize: 14, fontWeight: '700', color: Colors.text, marginBottom: 10 },
  rangeRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  rangeBtn: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
  },
  rangeBtnActive: { backgroundColor: '#DBEAFE', borderColor: '#93C5FD' },
  rangeBtnText: { fontSize: 13, color: Colors.textSecondary, fontWeight: '600' },
  rangeBtnTextActive: { color: '#1D4ED8' },
  customRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  dateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  dateBtnText: { fontSize: 12, color: Colors.text, fontWeight: '600' },
  dateDash: { marginHorizontal: 8, color: Colors.textSecondary, fontWeight: '700' },
  rangeMeta: { fontSize: 12, color: Colors.textSecondary },

  chartCard: {
    backgroundColor: Colors.card,
    borderRadius: Radius.xl,
    padding: 12,
    ...Shadows.xs,
  },
  chartHead: { marginBottom: 6 },
  chartTitle: { fontSize: 14, fontWeight: '700', color: Colors.text },
  chartValueRange: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  xLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 2, paddingHorizontal: 4 },
  xLabel: { fontSize: 10, color: Colors.textSecondary },

  tableCard: {
    backgroundColor: Colors.card,
    borderRadius: Radius.xl,
    padding: 12,
    ...Shadows.xs,
  },
  tableTitle: { fontSize: 14, fontWeight: '700', color: Colors.text, marginBottom: 8 },
  tableHead: { flexDirection: 'row', paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: '#EEF2F7' },
  th: { fontSize: 11, color: Colors.textSecondary, fontWeight: '700' },
  tr: { flexDirection: 'row', paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  td: { fontSize: 12, color: Colors.text, fontWeight: '500' },

  calOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  calCard: {
    backgroundColor: Colors.card,
    borderRadius: Radius.xxl,
    padding: 14,
    ...Shadows.sm,
  },
  calHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  calTitle: { fontSize: 16, fontWeight: '700', color: Colors.text },
  weekRow: { flexDirection: 'row', marginBottom: 6 },
  weekText: { flex: 1, textAlign: 'center', fontSize: 11, color: Colors.textSecondary, fontWeight: '700' },
  daysGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: {
    width: `${100 / 7}%`,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
  },
  dayCellActive: { backgroundColor: '#DBEAFE' },
  dayText: { fontSize: 13, color: Colors.text, fontWeight: '600' },
  dayTextMuted: { color: '#B6BDC8' },
  dayTextActive: { color: '#1D4ED8' },
  dayTextDisabled: { color: '#D1D5DB' },
  calCloseBtn: {
    marginTop: 10,
    alignSelf: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 10,
    paddingHorizontal: 18,
    paddingVertical: 9,
  },
  calCloseText: { fontSize: 13, color: Colors.text, fontWeight: '700' },
});

