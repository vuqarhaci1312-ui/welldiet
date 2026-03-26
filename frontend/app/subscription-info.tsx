import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../src/utils/theme';

export default function SubscriptionInfoScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={s.container}>
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color="#1A1A2E" />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Ətraflı məlumat</Text>
        <View style={s.headerSpacer} />
      </View>

      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <Text style={s.title}>Abunəlik niyə lazımdır?</Text>
        <Text style={s.body}>
          Bu bölmədəki bəzi funksiyalar premium xidmətdir və fərdiləşdirilmiş qidalanma analizi, hədəf izləmə
          və inkişaf etmiş tövsiyələri əhatə edir.
        </Text>
        <Text style={s.body}>
          Abunə aktivləşdirildikdən sonra kalori hədəfi kartı açılır və bütün bağlı funksiyalardan tam istifadə
          edə bilirsiniz.
        </Text>
        <Text style={s.body}>
          Hazır olduqda abunə səhifəsinə keçib sizə uyğun paketi seçə bilərsiniz.
        </Text>

        <TouchableOpacity style={s.ctaBtn} onPress={() => router.push('/subscription' as any)} activeOpacity={0.92}>
          <Text style={s.ctaText}>Abunə ol</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 10,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ECECEC',
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#1A1A2E' },
  headerSpacer: { width: 44, height: 44 },
  content: { paddingHorizontal: 24, paddingTop: 18, paddingBottom: 36 },
  title: { fontSize: 26, fontWeight: '800', color: '#1A1A2E', marginBottom: 16, letterSpacing: -0.2 },
  body: { fontSize: 15, color: '#4B5563', lineHeight: 24, marginBottom: 14 },
  ctaBtn: {
    marginTop: 16,
    backgroundColor: Colors.button,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
