import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, Pressable, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Radius, Shadows, Spacing } from '../src/utils/theme';

export default function PromoCodeScreen() {
  const router = useRouter();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [promoCode, setPromoCode] = useState('');

  return (
    <SafeAreaView style={s.container}>
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()} hitSlop={8}>
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </TouchableOpacity>
        <Text style={s.title}>Promokodu aktivləşdir</Text>
        <View style={s.rightSpace} />
      </View>

      <View style={s.content}>
        <LinearGradient colors={['#5B2CFF', '#2D6CF6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.iconWrap}>
          <Ionicons name="gift-outline" size={48} color="#FFFFFF" />
        </LinearGradient>

        <Text style={s.headline}>Promokodu aktivləşdir</Text>
        <Text style={s.desc}>
          Dostunuz abunəlik aldıqda bonus gün qazanacaq. Siz də WellDiet ilə sağlam qidalanmanı kəşf edin.
        </Text>
      </View>

      <View style={s.bottom}>
        <TouchableOpacity style={s.cta} onPress={() => setSheetOpen(true)}>
          <Text style={s.ctaText}>Promokodu daxil et</Text>
        </TouchableOpacity>
      </View>

      <Modal visible={sheetOpen} transparent animationType="fade" onRequestClose={() => setSheetOpen(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.modalRoot}>
          <Pressable style={s.overlay} onPress={() => setSheetOpen(false)} />
          <View style={s.sheet}>
            <View style={s.sheetHandle} />
            <Text style={s.sheetTitle}>Promokodu daxil edin</Text>
            <Text style={s.sheetDesc}>Kod yazın və aktivləşdirin.</Text>
            <View style={s.inputWrap}>
              <Ionicons name="pricetag-outline" size={18} color={Colors.textSecondary} />
              <TextInput
                value={promoCode}
                onChangeText={setPromoCode}
                placeholder="Məs: WELL2026"
                placeholderTextColor={Colors.textMuted}
                autoCapitalize="characters"
                style={s.input}
              />
            </View>
            <TouchableOpacity style={s.applyBtn} onPress={() => setSheetOpen(false)} activeOpacity={0.92}>
              <Text style={s.applyText}>Aktivləşdir</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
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
    paddingBottom: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.card,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: { fontSize: 21, fontWeight: '800', color: Colors.text, letterSpacing: -0.2 },
  rightSpace: { width: 40, height: 40 },
  content: { alignItems: 'center', paddingHorizontal: 26, paddingTop: 34 },
  iconWrap: {
    width: 112,
    height: 112,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 28,
    ...Shadows.sm,
  },
  headline: { fontSize: 27, lineHeight: 34, fontWeight: '800', color: Colors.text, textAlign: 'center', marginBottom: 10 },
  desc: { fontSize: 16, lineHeight: 24, color: Colors.textSecondary, textAlign: 'center' },
  bottom: { marginTop: 'auto', paddingHorizontal: Spacing.xl, paddingBottom: 20 },
  cta: {
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.button,
    ...Shadows.sm,
  },
  ctaText: { color: '#FFFFFF', fontSize: 17, fontWeight: '700' },

  modalRoot: { flex: 1, justifyContent: 'flex-end' },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: Radius.xxl,
    borderTopRightRadius: Radius.xxl,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 22,
  },
  sheetHandle: {
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetTitle: { fontSize: 18, fontWeight: '800', color: Colors.text },
  sheetDesc: { marginTop: 4, fontSize: 14, color: Colors.textSecondary, marginBottom: 14 },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 50,
    backgroundColor: Colors.background,
  },
  input: { flex: 1, fontSize: 15, color: Colors.text, fontWeight: '600' },
  applyBtn: {
    marginTop: 14,
    height: 50,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.button,
  },
  applyText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});

