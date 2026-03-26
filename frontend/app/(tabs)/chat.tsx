import React, { useEffect, useState, useRef } from 'react';
import { useRouter } from 'expo-router';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  Image,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import Animated, { FadeIn, FadeInRight, FadeInUp, SlideInRight } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Spacing, Radius, Shadows } from '../../src/utils/theme';
import { api } from '../../src/utils/api';

const QUICK_GAP = 8;

const SUPPORT = {
  id: 'support' as const,
  name: 'WellDiet Dəstək',
  icon: 'headset' as const,
  accent: '#16A34A',
  accentDark: '#15803D',
};

type QuickOption = { title: string; sendText: string };

const SUPPORT_QUICK: QuickOption[] = [
  {
    title: 'Abunəlik',
    sendText: 'Abunəlik planı, qiymət, ödəniş və ya faktura ilə bağlı kömək istəyirəm.',
  },
  {
    title: 'Texniki problem',
    sendText: 'Tətbiqdə texniki problem var (donma, xəta mesajı və ya giriş). Kömək lazımdır.',
  },
  {
    title: 'Menyu və sifariş',
    sendText: 'Menyu, sifariş və ya çatdırılma ilə bağlı sualım var.',
  },
  {
    title: 'Hesab',
    sendText: 'Hesabım (e-poçt, şifrə və ya şəxsi məlumatlar) ilə bağlı dəstək istəyirəm.',
  },
  {
    title: 'Təklif və rəy',
    sendText: 'Tətbiq haqqında təklif və ya rəy bildirmək istəyirəm.',
  },
  {
    title: 'Digər sual',
    sendText: 'Başqa bir mövzu ilə bağlı dəstək lazımdır.',
  },
];

function MessageBubble({ message, isUser, accent }: { message: any; isUser: boolean; accent: string }) {
  const uri = message.image_uri as string | undefined;
  return (
    <Animated.View
      entering={isUser ? SlideInRight.springify() : FadeInUp.springify()}
      style={[st.bubbleRow, isUser && st.bubbleRowUser]}
    >
      {!isUser && (
        <View style={[st.bubbleAvatar, { backgroundColor: accent + '18' }]}>
          <Ionicons name="headset" size={15} color={accent} />
        </View>
      )}
      <View style={[st.bubble, isUser ? st.bubbleUser : st.bubbleExpert]}>
        {uri ? (
          <Image source={{ uri }} style={st.bubbleImage} resizeMode="cover" accessibilityLabel="Əlavə şəkil" />
        ) : null}
        <Text style={[st.bubbleText, isUser && st.bubbleTextUser]}>{message.text}</Text>
        <View style={st.bubbleMeta}>
          <Text style={[st.bubbleTime, isUser && st.bubbleTimeUser]}>
            {new Date(message.timestamp).toLocaleTimeString('az-AZ', { hour: '2-digit', minute: '2-digit' })}
          </Text>
          {isUser && (
            <Ionicons name="checkmark-done" size={13} color="rgba(255,255,255,0.55)" style={{ marginLeft: 6 }} />
          )}
        </View>
      </View>
    </Animated.View>
  );
}

function QuickPickGrid({ options, onPick }: { options: QuickOption[]; onPick: (text: string) => void }) {
  return (
    <View style={st.quickFlow}>
      {options.map((opt, i) => (
        <Animated.View
          key={opt.title}
          entering={FadeInRight.delay(Math.min(i * 55, 400))}
        >
          <TouchableOpacity
            style={st.quickChip}
            onPress={() => onPick(opt.sendText)}
            activeOpacity={0.88}
          >
            <Text style={st.quickChipText} numberOfLines={1}>
              {opt.title}
            </Text>
          </TouchableOpacity>
        </Animated.View>
      ))}
    </View>
  );
}

export default function ChatScreen() {
  const router = useRouter();
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState('');
  const [pendingImageUri, setPendingImageUri] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    loadMessages();
  }, []);

  async function loadMessages() {
    try {
      const msgs = await api.getMessages(SUPPORT.id);
      setMessages(msgs);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    } catch {}
  }

  async function onRefresh() {
    setRefreshing(true);
    await loadMessages();
    setRefreshing(false);
  }

  async function pickImage() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('İcazə', 'Şəkil seçmək üçün qalereyaya icazə verin.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.85,
      allowsEditing: Platform.OS === 'ios',
    });
    if (!res.canceled && res.assets?.[0]?.uri) {
      setPendingImageUri(res.assets[0].uri);
      if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  }

  async function sendMessage(textOverride?: string) {
    const text = (textOverride ?? input).trim();
    if (!text && !pendingImageUri) return;

    if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSending(true);
    const img = pendingImageUri;
    setInput('');
    setPendingImageUri(null);

    try {
      const res = await api.sendMessage(SUPPORT.id, text, img);
      setMessages(prev => [...prev, res.user_message, res.expert_message]);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    } catch {}
    setSending(false);
  }

  const canSend = (input.trim().length > 0 || !!pendingImageUri) && !sending;

  return (
    <SafeAreaView style={st.safe} edges={['top']}>
      <View style={st.header}>
        <TouchableOpacity
          style={st.backBtn}
          onPress={() => {
            if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.back();
          }}
          hitSlop={12}
        >
          <Ionicons name="chevron-back" size={24} color={Colors.text} />
        </TouchableOpacity>

        <View style={st.headerMain}>
          <View style={st.avatarRing}>
            <LinearGradient colors={['#DCFCE7', '#BBF7D0']} style={st.avatarGrad}>
              <View style={[st.avatarInner, { backgroundColor: SUPPORT.accent }]}>
                <Ionicons name={SUPPORT.icon} size={22} color="#FFF" />
              </View>
            </LinearGradient>
            <View style={st.onlineDot} />
          </View>
          <View style={st.headerText}>
            <Text style={st.headerTitle} numberOfLines={1}>
              {SUPPORT.name}
            </Text>
            <View style={st.statusPill}>
              <View style={st.statusDot} />
              <Text style={st.statusLabel}>Dəstək xətti aktiv</Text>
            </View>
          </View>
        </View>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={st.flex}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 88 : 0}
      >
        <ScrollView
          ref={scrollRef}
          style={st.thread}
          contentContainerStyle={st.threadContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={SUPPORT.accent} />
          }
        >
          {messages.length === 0 && (
            <Animated.View entering={FadeIn.duration(280)} style={st.introCard}>
              <View style={st.introTop}>
                <View style={[st.introIconBox, { backgroundColor: SUPPORT.accent + '14' }]}>
                  <Ionicons name="chatbubbles-outline" size={26} color={SUPPORT.accent} />
                </View>
                <View style={st.introTextCol}>
                  <Text style={st.introTitle}>Sizə necə kömək edə bilərik?</Text>
                  <Text style={st.introBody}>
                    Aşağıdan mesaj yazın və ya şəkil əlavə edin. Komandamız tezliklə cavab verəcək.
                  </Text>
                </View>
              </View>
              <Text style={st.quickSectionLabel}>Tez seçim</Text>
              <QuickPickGrid options={SUPPORT_QUICK} onPick={sendMessage} />
            </Animated.View>
          )}

          {messages.map((msg, i) => (
            <MessageBubble
              key={msg.id || i}
              message={msg}
              isUser={msg.sender === 'user'}
              accent={SUPPORT.accent}
            />
          ))}

          {sending && (
            <Animated.View entering={FadeIn} style={st.typingWrap}>
              <View style={st.typingBubble}>
                <View style={[st.typingDot, st.typingDot1]} />
                <View style={[st.typingDot, st.typingDot2]} />
                <View style={[st.typingDot, st.typingDot3]} />
              </View>
            </Animated.View>
          )}
        </ScrollView>

        {messages.length > 0 && messages.length < 4 && (
          <View style={st.quickBar}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={st.quickBarRow}
            >
              {SUPPORT_QUICK.map(opt => (
                <TouchableOpacity
                  key={opt.title}
                  style={[st.quickChip, st.quickChipBar]}
                  onPress={() => sendMessage(opt.sendText)}
                  activeOpacity={0.85}
                >
                  <Text style={st.quickChipText} numberOfLines={1}>
                    {opt.title}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        <View style={st.composer}>
          {pendingImageUri ? (
            <View style={st.previewRow}>
              <Image source={{ uri: pendingImageUri }} style={st.previewImg} resizeMode="cover" />
              <TouchableOpacity
                style={st.previewRemove}
                onPress={() => setPendingImageUri(null)}
                hitSlop={10}
              >
                <Ionicons name="close-circle" size={26} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>
          ) : null}
          <View style={st.composerInner}>
            <TouchableOpacity style={st.attachBtn} onPress={pickImage} activeOpacity={0.75}>
              <Ionicons name="image-outline" size={24} color={SUPPORT.accentDark} />
            </TouchableOpacity>
            <TextInput
              style={st.input}
              placeholder="Mesajınızı yazın..."
              placeholderTextColor={Colors.textMuted}
              value={input}
              onChangeText={setInput}
              multiline
              maxLength={1000}
            />
            <TouchableOpacity
              style={[st.sendFab, canSend && st.sendFabActive]}
              onPress={() => sendMessage()}
              disabled={!canSend}
              activeOpacity={0.88}
            >
              <Ionicons name="arrow-up" size={22} color={canSend ? '#FFF' : Colors.textMuted} />
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.card },
  flex: { flex: 1 },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    backgroundColor: Colors.card,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
    ...Shadows.xs,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.cardAlt,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  headerMain: { flex: 1, flexDirection: 'row', alignItems: 'center', minWidth: 0 },
  avatarRing: {
    width: 52,
    height: 52,
    borderRadius: 26,
    padding: 2,
    marginRight: 12,
    position: 'relative',
  },
  avatarGrad: {
    width: '100%',
    height: '100%',
    borderRadius: 24,
    padding: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarInner: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  onlineDot: {
    position: 'absolute',
    right: 2,
    bottom: 2,
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: Colors.success,
    borderWidth: 2,
    borderColor: Colors.card,
  },
  headerText: { flex: 1, minWidth: 0 },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
    letterSpacing: -0.3,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginTop: 5,
    backgroundColor: Colors.successLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.pill,
    gap: 5,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.success,
  },
  statusLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#047857',
  },

  thread: {
    flex: 1,
    backgroundColor: '#F0F4F8',
  },
  threadContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xl,
  },

  introCard: {
    backgroundColor: Colors.card,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: '#DCFCE7',
    ...Shadows.sm,
  },
  introTop: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: Spacing.md },
  introIconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  introTextCol: { flex: 1, minWidth: 0 },
  introTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
    letterSpacing: -0.2,
    marginBottom: 8,
  },
  introBody: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 21,
  },
  quickSectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 10,
  },
  quickFlow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: QUICK_GAP,
    alignItems: 'flex-start',
  },
  quickChip: {
    backgroundColor: Colors.cardAlt,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: '#BBF7D0',
    ...Shadows.xs,
  },
  quickChipBar: {
    maxWidth: 200,
  },
  quickChipText: {
    fontSize: 14,
    fontWeight: '600',
    color: SUPPORT.accentDark,
  },

  bubbleRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: 14,
    maxWidth: '100%',
  },
  bubbleRowUser: { justifyContent: 'flex-end' },
  bubbleAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
    marginBottom: 2,
  },
  bubble: {
    maxWidth: '78%',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 10,
    overflow: 'hidden',
  },
  bubbleImage: {
    width: '100%',
    maxWidth: 220,
    height: 140,
    borderRadius: 12,
    marginBottom: 8,
    backgroundColor: Colors.borderLight,
  },
  bubbleExpert: {
    backgroundColor: Colors.card,
    borderBottomLeftRadius: 5,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    ...Shadows.xs,
  },
  bubbleUser: {
    backgroundColor: SUPPORT.accentDark,
    borderBottomRightRadius: 5,
  },
  bubbleText: {
    fontSize: 15,
    color: Colors.text,
    lineHeight: 22,
  },
  bubbleTextUser: { color: '#FFF' },
  bubbleMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  bubbleTime: {
    fontSize: 11,
    fontWeight: '500',
    color: Colors.textLight,
  },
  bubbleTimeUser: { color: 'rgba(255,255,255,0.65)' },

  typingWrap: { alignSelf: 'flex-start', marginBottom: 8 },
  typingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 5,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    ...Shadows.xs,
  },
  typingDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Colors.textMuted,
    opacity: 0.7,
  },
  typingDot1: { opacity: 0.4 },
  typingDot2: { opacity: 0.65 },
  typingDot3: { opacity: 0.9 },

  quickBar: {
    backgroundColor: '#F0F4F8',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.borderLight,
    paddingVertical: 8,
  },
  quickBarRow: {
    paddingHorizontal: Spacing.lg,
    gap: 8,
    alignItems: 'center',
  },

  composer: {
    paddingHorizontal: Spacing.lg,
    paddingTop: 8,
    paddingBottom: Platform.OS === 'ios' ? 10 : 12,
    backgroundColor: Colors.card,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  previewImg: {
    width: 64,
    height: 64,
    borderRadius: 12,
    backgroundColor: Colors.borderLight,
  },
  previewRemove: { marginLeft: 10 },
  composerInner: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: Colors.cardAlt,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    paddingLeft: 6,
    paddingRight: 6,
    paddingVertical: 6,
    minHeight: 48,
  },
  attachBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 2,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: Colors.text,
    maxHeight: 120,
    paddingTop: Platform.OS === 'ios' ? 10 : 8,
    paddingBottom: Platform.OS === 'ios' ? 10 : 8,
    lineHeight: 22,
  },
  sendFab: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.borderLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 4,
    marginBottom: 1,
  },
  sendFabActive: {
    backgroundColor: SUPPORT.accent,
  },
});
