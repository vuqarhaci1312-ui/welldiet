import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Image, Alert, Platform, KeyboardAvoidingView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Colors } from '../src/utils/theme';
import { api } from '../src/utils/api';

const CATS = [
  { id: 'courier', label: 'Kuryer problemi' },
  { id: 'quality', label: 'Yeməyin keyfiyyəti' },
  { id: 'wrong_menu', label: 'Səhv menyu' },
  { id: 'late', label: 'Gecikmiş çatdırılma' },
  { id: 'other', label: 'Digər problem' },
];

export default function ComplaintsScreen() {
  const router = useRouter();
  const [cat, setCat] = useState('courier');
  const [msg, setMsg] = useState('');
  const [uri, setUri] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  async function pickImage() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('İcazə', 'Şəkil əlavə etmək üçün qalereya icazəsi lazımdır');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });
    if (!res.canceled && res.assets?.[0]) {
      setUri(res.assets[0].uri);
      if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  }

  async function send() {
    const t = msg.trim();
    if (t.length < 6) {
      Alert.alert('Diqqət', 'Problemi qısa da olsa izah edin');
      return;
    }
    setSending(true);
    try {
      await api.submitComplaint(cat, t, uri);
      if (Platform.OS === 'ios') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Göndərildi', 'Şikayətiniz qəbul olundu. Əməliyyat komandası baxacaq.');
      setMsg('');
      setUri(null);
      router.back();
    } catch {
      Alert.alert('Xəta', 'Göndərilmədi');
    } finally {
      setSending(false);
    }
  }

  return (
    <SafeAreaView style={s.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={s.header}>
          <TouchableOpacity style={s.back} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={22} color="#1A1A2E" />
          </TouchableOpacity>
          <Text style={s.title}>Şikayət</Text>
          <View style={{ width: 44 }} />
        </View>
        <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
          <Text style={s.intro}>Problem növünü seçin, izah yazın və istəsəniz şəkil əlavə edin.</Text>
          {CATS.map((c, i) => (
            <Animated.View key={c.id} entering={FadeInDown.delay(60 + i * 40)}>
              <TouchableOpacity
                style={[s.chip, cat === c.id && s.chipOn]}
                onPress={() => setCat(c.id)}
              >
                <Text style={[s.chipText, cat === c.id && s.chipTextOn]}>{c.label}</Text>
              </TouchableOpacity>
            </Animated.View>
          ))}
          <Text style={s.label}>İzah</Text>
          <TextInput
            style={s.input}
            value={msg}
            onChangeText={setMsg}
            multiline
            textAlignVertical="top"
            placeholder="Nə baş verib?"
            placeholderTextColor="#AAA"
          />
          <Text style={s.label}>Şəkil (istəyə bağlı)</Text>
          <View style={s.imgRow}>
            {uri ? (
              <View>
                <Image source={{ uri }} style={s.preview} />
                <TouchableOpacity style={s.removeImg} onPress={() => setUri(null)}>
                  <Ionicons name="close-circle" size={28} color="#EF4444" />
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity style={s.addImg} onPress={pickImage}>
                <Ionicons name="image-outline" size={32} color={Colors.button} />
                <Text style={s.addImgText}>Qalereyadan əlavə et</Text>
              </TouchableOpacity>
            )}
          </View>
          <TouchableOpacity style={[s.send, sending && { opacity: 0.6 }]} onPress={send} disabled={sending}>
            <Text style={s.sendText}>{sending ? 'Göndərilir...' : 'Şikayəti göndər'}</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAFBFC' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 8 },
  back: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFF', justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 18, fontWeight: '700', color: '#1A1A2E' },
  scroll: { padding: 20, paddingBottom: 40 },
  intro: { fontSize: 14, color: '#6B7280', marginBottom: 16, lineHeight: 20 },
  chip: { paddingVertical: 12, paddingHorizontal: 16, borderRadius: 14, backgroundColor: '#FFF', marginBottom: 8, borderWidth: 2, borderColor: 'transparent' },
  chipOn: { borderColor: Colors.primary, backgroundColor: Colors.primaryLight + '60' },
  chipText: { fontSize: 15, fontWeight: '600', color: '#374151' },
  chipTextOn: { color: '#1A1A2E' },
  label: { fontSize: 14, fontWeight: '700', color: '#1A1A2E', marginTop: 12, marginBottom: 8 },
  input: {
    minHeight: 120, backgroundColor: '#FFF', borderRadius: 16, borderWidth: 1, borderColor: '#E5E7EB',
    padding: 14, fontSize: 15, color: '#1A1A2E',
  },
  imgRow: { marginTop: 4, marginBottom: 8 },
  addImg: {
    borderWidth: 2, borderColor: '#E5E7EB', borderStyle: 'dashed', borderRadius: 16, padding: 24,
    alignItems: 'center', backgroundColor: '#FFF',
  },
  addImgText: { marginTop: 8, fontSize: 14, fontWeight: '600', color: Colors.button },
  preview: { width: '100%', height: 180, borderRadius: 16 },
  removeImg: { position: 'absolute', top: 8, right: 8 },
  send: { backgroundColor: Colors.button, borderRadius: 16, paddingVertical: 16, alignItems: 'center', marginTop: 16 },
  sendText: { color: '#FFF', fontSize: 16, fontWeight: '700' },
});
