import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, Platform,
  KeyboardAvoidingView, Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Animated, { FadeInDown } from 'react-native-reanimated';
import * as ImagePicker from 'expo-image-picker';
import { Colors } from '../src/utils/theme';
import { api } from '../src/utils/api';

export default function ProfileDetailsScreen() {
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('');
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  const [health, setHealth] = useState('');
  const [files, setFiles] = useState<{ id: string; name: string; uri?: string }[]>([]);
  const fullNameRef = useRef<TextInput>(null);
  const ageRef = useRef<TextInput>(null);
  const healthRef = useRef<TextInput>(null);

  const load = useCallback(async () => {
    try {
      const p = await api.getProfile();
      setFullName(p.name || '');
      setAge(p.age != null ? String(p.age) : '');
      setHeight(p.height != null ? String(p.height) : '');
      setWeight(p.current_weight != null ? String(p.current_weight) : '');
      setHealth(p.health_notes || '');
      setFiles((p.analysis_files || []).map((f: any, i: number) => ({ id: f.id || `f${i}`, name: f.name, uri: f.uri })));
    } catch {}
  }, []);

  useEffect(() => { load(); }, [load]);

  async function pickDocImage() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('İcazə', 'Qalereya icazəsi lazımdır');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.85,
    });
    if (res.canceled || !res.assets?.[0]) return;
    const asset = res.assets[0];
    const id = `af_${Date.now()}`;
    const name = asset.fileName || `analiz_${files.length + 1}.jpg`;
    setFiles(prev => [...prev, { id, name, uri: asset.uri }]);
    if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }

  async function save() {
    const a = parseInt(age, 10);
    if (!fullName.trim()) {
      Alert.alert('Diqqət', 'Ad və soyad daxil edin');
      return;
    }
    try {
      await api.updateProfile({
        name: fullName.trim(),
        age: isNaN(a) ? undefined : a,
        health_notes: health.trim(),
        analysis_files: files.map(f => ({ id: f.id, name: f.name, uri: f.uri })),
      });
      if (Platform.OS === 'ios') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Saxlanıldı', 'Profil məlumatları yeniləndi');
      router.back();
    } catch {
      Alert.alert('Xəta', 'Saxlanılmadı');
    }
  }

  return (
    <SafeAreaView style={s.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={s.header}>
          <TouchableOpacity style={s.back} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={22} color="#1A1A2E" />
          </TouchableOpacity>
          <Text style={s.title}>Profil məlumatları</Text>
          <View style={{ width: 44 }} />
        </View>

        <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
          <Animated.View entering={FadeInDown.delay(80)} style={s.card}>
            <Text style={s.label}>Ad və soyad</Text>
            <View style={s.inputWrap}>
              <TextInput
                ref={fullNameRef}
                style={[s.input, s.inputWithIcon]}
                value={fullName}
                onChangeText={setFullName}
                placeholder="Məs: Nigar Hüseynli"
                placeholderTextColor="#BBB"
              />
              <TouchableOpacity style={s.inlineEditBtn} onPress={() => fullNameRef.current?.focus()}>
                <Ionicons name="create-outline" size={16} color="#9CA3AF" />
              </TouchableOpacity>
            </View>

            <Text style={s.label}>Yaş</Text>
            <View style={s.inputWrap}>
              <TextInput
                ref={ageRef}
                style={[s.input, s.inputWithIcon]}
                value={age}
                onChangeText={setAge}
                keyboardType="number-pad"
                placeholder="28"
                placeholderTextColor="#BBB"
              />
              <TouchableOpacity style={s.inlineEditBtn} onPress={() => ageRef.current?.focus()}>
                <Ionicons name="create-outline" size={16} color="#9CA3AF" />
              </TouchableOpacity>
            </View>

            <Text style={s.label}>Boy (sm)</Text>
            <View style={s.readonlyField}>
              <Ionicons name="lock-closed-outline" size={16} color="#9CA3AF" />
              <Text style={s.readonlyText}>{height || 'Məlumat yoxdur'}</Text>
            </View>

            <Text style={s.label}>Çəki (kq)</Text>
            <View style={s.readonlyField}>
              <Ionicons name="lock-closed-outline" size={16} color="#9CA3AF" />
              <Text style={s.readonlyText}>{weight || 'Məlumat yoxdur'}</Text>
            </View>

            <View style={s.healthCard}>
              <Text style={s.label}>Sağlamlıq məlumatları</Text>
              <Text style={s.hint}>Allergiyalar, qəbul etdiyiniz dərmanlar, xroniki xəstəliklər</Text>
              <View style={s.inputWrap}>
                <TextInput
                  ref={healthRef}
                  style={[s.input, s.textarea, s.inputWithIcon]}
                  value={health}
                  onChangeText={setHealth}
                  multiline
                  textAlignVertical="top"
                  placeholder="Buraya yazın..."
                  placeholderTextColor="#BBB"
                />
                <TouchableOpacity style={[s.inlineEditBtn, s.inlineEditBtnTextarea]} onPress={() => healthRef.current?.focus()}>
                  <Ionicons name="create-outline" size={16} color="#9CA3AF" />
                </TouchableOpacity>
              </View>
            </View>

          </Animated.View>

          <Animated.View entering={FadeInDown.delay(120)} style={s.card}>
            <Text style={s.label}>Analiz faylları</Text>
            <Text style={s.hint}>Qan analizi və s. şəkil və ya PDF üçün skan yükləyə bilərsiniz (demo)</Text>
            <View style={s.filesWrap}>
              {files.length === 0 ? (
                <View style={s.emptyFiles}>
                  <Ionicons name="document-outline" size={18} color="#9CA3AF" />
                  <Text style={s.emptyFilesText}>Hələ analiz faylı əlavə edilməyib</Text>
                </View>
              ) : (
                files.map(f => (
                  <View key={f.id} style={s.fileRow}>
                    <View style={s.fileIconWrap}>
                      <Ionicons name="document-text-outline" size={18} color={Colors.button} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={s.fileName} numberOfLines={1}>{f.name}</Text>
                      <Text style={s.fileMeta}>{f.uri ? 'Şəkil əlavə olunub' : 'Sənəd'}</Text>
                    </View>
                    {f.uri ? <Image source={{ uri: f.uri }} style={s.thumb} /> : null}
                    <TouchableOpacity style={s.fileDeleteBtn} onPress={() => setFiles(prev => prev.filter(x => x.id !== f.id))}>
                      <Ionicons name="trash-outline" size={18} color="#EF4444" />
                    </TouchableOpacity>
                  </View>
                ))
              )}
            </View>
            <TouchableOpacity style={s.addFile} onPress={pickDocImage}>
              <Ionicons name="cloud-upload-outline" size={20} color={Colors.button} />
              <Text style={s.addFileText}>Analiz faylı əlavə et</Text>
            </TouchableOpacity>
          </Animated.View>

          <TouchableOpacity style={s.saveBtn} onPress={save}>
            <Text style={s.saveBtnText}>Saxla</Text>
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
  card: { backgroundColor: '#FFF', borderRadius: 24, padding: 20, marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 8, elevation: 2 },
  label: { fontSize: 14, fontWeight: '700', color: '#1A1A2E', marginBottom: 8, marginTop: 2 },
  hint: { fontSize: 12, color: '#9CA3AF', marginBottom: 8, lineHeight: 17 },
  inputWrap: { position: 'relative', marginBottom: 14, width: '100%' },
  input: {
    height: 52, backgroundColor: '#F5F5F5', borderRadius: 14, borderWidth: 1, borderColor: '#E8E8E8',
    paddingHorizontal: 16, fontSize: 16, color: '#1A1A2E',
  },
  inputWithIcon: { paddingRight: 44 },
  inlineEditBtn: {
    position: 'absolute',
    right: 12,
    top: 13,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#EEF2F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineEditBtnTextarea: { top: 10 },
  textarea: {
    height: 120,
    minHeight: 120,
    paddingTop: 12,
    paddingBottom: 12,
    paddingRight: 44,
  },
  healthCard: {
    marginTop: 2,
    marginBottom: 8,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#ECEFF3',
    backgroundColor: '#FBFCFD',
  },
  filesSection: {
    marginTop: 4,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#EEF2F7',
  },
  readonlyField: {
    minHeight: 52,
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  readonlyText: { fontSize: 15, color: '#4B5563', fontWeight: '500' },
  readonlyTextArea: { alignItems: 'flex-start', minHeight: 82 },
  filesWrap: {
    backgroundColor: '#F9FAFB',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#ECEFF3',
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 10,
  },
  emptyFiles: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 12, paddingHorizontal: 4 },
  emptyFilesText: { fontSize: 13, color: '#9CA3AF' },
  fileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF2F7',
  },
  fileIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#EAF2FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fileName: { flex: 1, fontSize: 14, color: '#111827', fontWeight: '600' },
  fileMeta: { fontSize: 12, color: '#9CA3AF', marginTop: 1 },
  thumb: { width: 36, height: 36, borderRadius: 8 },
  fileDeleteBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#FEF2F2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addFile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  addFileText: { fontSize: 15, fontWeight: '600', color: Colors.button },
  saveBtn: { backgroundColor: Colors.button, borderRadius: 16, paddingVertical: 18, alignItems: 'center' },
  saveBtnText: { color: '#FFF', fontSize: 17, fontWeight: '700' },
});
