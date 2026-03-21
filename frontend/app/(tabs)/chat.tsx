import React, { useEffect, useState, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform, Image, Dimensions, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Animated, { FadeIn, FadeInDown, FadeInUp, FadeInRight, SlideInRight, useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { Colors, Spacing, Radius, Shadows } from '../../src/utils/theme';
import { api } from '../../src/utils/api';

const { width: SW } = Dimensions.get('window');
const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

const experts = [
  { 
    id: 'dietitian', 
    name: 'Dr. Aytən Musayeva', 
    title: 'Klinik Diyetoloq, PhD', 
    icon: 'nutrition',
    avatar: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=200',
    color: '#10B981',
    gradient: ['#10B981', '#059669'],
    specialties: ['Çəki idarəetmə', 'Diabet', 'Qida allergiyası'],
    rating: 4.9,
    reviews: 847,
    online: true,
    responseTime: '~5 dəq'
  },
  { 
    id: 'trainer', 
    name: 'Orxan Həsənov', 
    title: 'Fitness Məşqçisi, NSCA', 
    icon: 'fitness',
    avatar: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=200',
    color: '#F59E0B',
    gradient: ['#F59E0B', '#D97706'],
    specialties: ['Güc məşqi', 'HIIT', 'Funksional fitness'],
    rating: 4.8,
    reviews: 623,
    online: true,
    responseTime: '~10 dəq'
  },
  { 
    id: 'psychologist', 
    name: 'Leyla Əliyeva', 
    title: 'Klinik Psixoloq, MA', 
    icon: 'heart',
    avatar: 'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=200',
    color: '#8B5CF6',
    gradient: ['#8B5CF6', '#7C3AED'],
    specialties: ['Yemə pozuntuları', 'Stress idarəetmə', 'Motivasiya'],
    rating: 4.9,
    reviews: 412,
    online: false,
    responseTime: '~30 dəq'
  },
  { 
    id: 'ai', 
    name: 'WellDiet AI', 
    title: '7/24 Sağlamlıq köməkçisi', 
    icon: 'sparkles',
    avatar: null,
    color: '#3B82F6',
    gradient: ['#3B82F6', '#2563EB'],
    specialties: ['Anlıq cavab', 'Qida analizi', 'Fərdi tövsiyələr'],
    rating: 4.7,
    reviews: 15420,
    online: true,
    responseTime: 'Dərhal'
  },
];

// Expert Card Component
function ExpertCard({ expert, index, onPress }: { expert: any; index: number; onPress: () => void }) {
  const scale = useSharedValue(1);
  
  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View entering={FadeInUp.delay(200 + index * 100).springify()}>
      <AnimatedTouchable 
        style={[st.expertCard, animStyle]}
        onPressIn={() => { scale.value = withSpring(0.98); }}
        onPressOut={() => { scale.value = withSpring(1); }}
        onPress={() => {
          if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          onPress();
        }}
        activeOpacity={1}
      >
        {/* Avatar */}
        <View style={st.expertAvatarWrap}>
          {expert.avatar ? (
            <Image source={{ uri: expert.avatar }} style={st.expertAvatar} />
          ) : (
            <View style={[st.expertAvatarPlaceholder, { backgroundColor: expert.color }]}>
              <Ionicons name={expert.icon} size={28} color="#FFF" />
            </View>
          )}
          <View style={[st.onlineIndicator, !expert.online && st.offlineIndicator]} />
        </View>

        {/* Info */}
        <View style={st.expertInfo}>
          <View style={st.expertNameRow}>
            <Text style={st.expertName}>{expert.name}</Text>
            {expert.id === 'ai' && (
              <View style={st.aiBadge}>
                <Ionicons name="sparkles" size={10} color="#FFF" />
                <Text style={st.aiBadgeText}>AI</Text>
              </View>
            )}
          </View>
          <Text style={st.expertTitle}>{expert.title}</Text>
          
          {/* Specialties */}
          <View style={st.specialtiesRow}>
            {expert.specialties.slice(0, 2).map((s: string, i: number) => (
              <View key={i} style={[st.specialtyChip, { backgroundColor: expert.color + '15' }]}>
                <Text style={[st.specialtyText, { color: expert.color }]}>{s}</Text>
              </View>
            ))}
          </View>

          {/* Stats */}
          <View style={st.expertStats}>
            <View style={st.expertStat}>
              <Ionicons name="star" size={14} color={Colors.warning} />
              <Text style={st.expertStatText}>{expert.rating}</Text>
              <Text style={st.expertStatSub}>({expert.reviews})</Text>
            </View>
            <View style={st.expertStatDivider} />
            <View style={st.expertStat}>
              <Ionicons name="time-outline" size={14} color={Colors.textSecondary} />
              <Text style={st.expertStatText}>{expert.responseTime}</Text>
            </View>
          </View>
        </View>

        {/* Arrow */}
        <View style={[st.expertArrow, { backgroundColor: expert.color + '15' }]}>
          <Ionicons name="chatbubble-ellipses" size={20} color={expert.color} />
        </View>
      </AnimatedTouchable>
    </Animated.View>
  );
}

// Message Bubble Component
function MessageBubble({ message, isUser, expert }: { message: any; isUser: boolean; expert: any }) {
  return (
    <Animated.View 
      entering={isUser ? SlideInRight.springify() : FadeInUp.springify()}
      style={[st.bubbleWrap, isUser && st.bubbleWrapUser]}
    >
      {!isUser && (
        <View style={[st.bubbleAvatar, { backgroundColor: expert.color + '20' }]}>
          {expert.avatar ? (
            <Image source={{ uri: expert.avatar }} style={st.bubbleAvatarImg} />
          ) : (
            <Ionicons name={expert.icon} size={16} color={expert.color} />
          )}
        </View>
      )}
      <View style={[st.bubble, isUser ? st.bubbleUser : st.bubbleExpert]}>
        <Text style={[st.bubbleText, isUser && st.bubbleTextUser]}>{message.text}</Text>
        <View style={st.bubbleFooter}>
          <Text style={[st.bubbleTime, isUser && st.bubbleTimeUser]}>
            {new Date(message.timestamp).toLocaleTimeString('az-AZ', { hour: '2-digit', minute: '2-digit' })}
          </Text>
          {isUser && (
            <Ionicons name="checkmark-done" size={14} color="rgba(255,255,255,0.6)" style={{ marginLeft: 4 }} />
          )}
        </View>
      </View>
    </Animated.View>
  );
}

// Quick Reply Suggestions
function QuickReplies({ suggestions, onSelect }: { suggestions: string[]; onSelect: (s: string) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.quickRepliesRow}>
      {suggestions.map((s, i) => (
        <Animated.View key={i} entering={FadeInRight.delay(i * 80)}>
          <TouchableOpacity style={st.quickReplyChip} onPress={() => onSelect(s)}>
            <Text style={st.quickReplyText}>{s}</Text>
          </TouchableOpacity>
        </Animated.View>
      ))}
    </ScrollView>
  );
}

export default function ChatScreen() {
  const [activeExpert, setActiveExpert] = useState<string | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  const quickSuggestions = {
    dietitian: ['Günlük kalori hədəfim nədir?', 'Protein mənbələri tövsiyə edin', 'Axşam yeməyi üçün alternativ'],
    trainer: ['Bu günün məşqi necə olmalıdır?', 'Ev məşqi proqramı', 'Əzələ ağrısını azaltmaq'],
    psychologist: ['Stress idarəetmə üsulları', 'Yemə vərdişlərimi dəyişmək', 'Motivasiya qalmaq üçün'],
    ai: ['Qida tərkibini analiz et', 'Sağlam atıştırmalıq tövsiyəsi', 'Su içmə xatırlatması'],
  };

  useEffect(() => {
    if (activeExpert) loadMessages();
  }, [activeExpert]);

  async function loadMessages() {
    try {
      const msgs = await api.getMessages(activeExpert!);
      setMessages(msgs);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    } catch {}
  }

  async function onRefresh() {
    setRefreshing(true);
    await loadMessages();
    setRefreshing(false);
  }

  async function sendMessage(text?: string) {
    const msgText = text || input.trim();
    if (!msgText || !activeExpert) return;
    
    if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSending(true);
    setInput('');
    
    try {
      const res = await api.sendMessage(activeExpert, msgText);
      setMessages(prev => [...prev, res.user_message, res.expert_message]);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    } catch {}
    setSending(false);
  }

  // Expert Selection Screen
  if (!activeExpert) {
    return (
      <SafeAreaView style={st.container}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={st.scrollContent}>
          {/* Header */}
          <Animated.View entering={FadeInDown.delay(100)} style={st.header}>
            <Image source={require('../../assets/images/logo-light.png')} style={st.headerLogo} resizeMode="contain" />
            <Text style={st.headerTitle}>Ekspert Mərkəzi</Text>
            <Text style={st.headerSubtitle}>Peşəkar mütəxəssislər və AI köməkçisi ilə əlaqə saxlayın</Text>
          </Animated.View>

          {/* AI Banner */}
          <Animated.View entering={FadeInUp.delay(150).springify()}>
            <TouchableOpacity 
              style={st.aiBanner} 
              onPress={() => setActiveExpert('ai')}
              activeOpacity={0.9}
            >
              <View style={st.aiBannerIcon}>
                <Ionicons name="sparkles" size={32} color="#FFF" />
              </View>
              <View style={st.aiBannerContent}>
                <Text style={st.aiBannerTitle}>WellDiet AI Köməkçi</Text>
                <Text style={st.aiBannerText}>7/24 dərhal cavab, qida analizi və fərdi tövsiyələr</Text>
              </View>
              <Ionicons name="arrow-forward" size={20} color="#FFF" />
            </TouchableOpacity>
          </Animated.View>

          {/* Expert List */}
          <Text style={st.sectionTitle}>Mütəxəssislər</Text>
          {experts.filter(e => e.id !== 'ai').map((expert, index) => (
            <ExpertCard 
              key={expert.id} 
              expert={expert} 
              index={index}
              onPress={() => setActiveExpert(expert.id)} 
            />
          ))}

          {/* Info Card */}
          <Animated.View entering={FadeInUp.delay(600).springify()} style={st.infoCard}>
            <Ionicons name="shield-checkmark" size={24} color={Colors.success} />
            <View style={st.infoCardContent}>
              <Text style={st.infoCardTitle}>Məxfi və Təhlükəsiz</Text>
              <Text style={st.infoCardText}>Bütün söhbətləriniz şifrələnmiş və gizli saxlanılır</Text>
            </View>
          </Animated.View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  const expert = experts.find(e => e.id === activeExpert)!;
  const suggestions = quickSuggestions[activeExpert as keyof typeof quickSuggestions] || [];

  // Chat Screen
  return (
    <SafeAreaView style={st.container}>
      {/* Chat Header */}
      <Animated.View entering={FadeIn} style={st.chatHeader}>
        <TouchableOpacity 
          style={st.backBtn} 
          onPress={() => {
            if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setActiveExpert(null);
          }}
        >
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </TouchableOpacity>
        
        <View style={st.chatHeaderInfo}>
          <View style={st.chatAvatarWrap}>
            {expert.avatar ? (
              <Image source={{ uri: expert.avatar }} style={st.chatAvatar} />
            ) : (
              <View style={[st.chatAvatarPlaceholder, { backgroundColor: expert.color }]}>
                <Ionicons name={expert.icon as any} size={20} color="#FFF" />
              </View>
            )}
            <View style={[st.chatOnline, !expert.online && st.chatOffline]} />
          </View>
          <View>
            <Text style={st.chatName}>{expert.name}</Text>
            <Text style={[st.chatStatus, !expert.online && st.chatStatusOffline]}>
              {expert.online ? 'Onlayndır' : 'Oflayn · ' + expert.responseTime}
            </Text>
          </View>
        </View>

        <TouchableOpacity style={st.chatMenuBtn}>
          <Ionicons name="ellipsis-vertical" size={20} color={Colors.text} />
        </TouchableOpacity>
      </Animated.View>

      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
        style={{ flex: 1 }} 
        keyboardVerticalOffset={90}
      >
        {/* Messages */}
        <ScrollView 
          ref={scrollRef} 
          style={st.messagesArea} 
          contentContainerStyle={st.messagesContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
        >
          {/* Welcome Message */}
          {messages.length === 0 && (
            <Animated.View entering={FadeIn} style={st.welcomeCard}>
              <View style={[st.welcomeIcon, { backgroundColor: expert.color + '15' }]}>
                <Ionicons name={expert.icon as any} size={32} color={expert.color} />
              </View>
              <Text style={st.welcomeTitle}>{expert.name} ilə söhbət</Text>
              <Text style={st.welcomeText}>
                {expert.id === 'ai' 
                  ? 'Salam! Mən WellDiet AI köməkçisiyəm. Sağlamlıq, qidalanma və fitness haqqında istənilən sualınızı cavablandıra bilərəm.'
                  : `Salam! Mən ${expert.title.toLowerCase()}am. Sizə necə kömək edə bilərəm?`
                }
              </Text>
            </Animated.View>
          )}

          {messages.map((msg, i) => (
            <MessageBubble 
              key={msg.id || i} 
              message={msg} 
              isUser={msg.sender === 'user'} 
              expert={expert}
            />
          ))}

          {sending && (
            <Animated.View entering={FadeIn} style={st.typingIndicator}>
              <View style={[st.typingDot, { animationDelay: '0ms' }]} />
              <View style={[st.typingDot, { animationDelay: '150ms' }]} />
              <View style={[st.typingDot, { animationDelay: '300ms' }]} />
            </Animated.View>
          )}
        </ScrollView>

        {/* Quick Replies */}
        {messages.length < 3 && suggestions.length > 0 && (
          <QuickReplies suggestions={suggestions} onSelect={sendMessage} />
        )}

        {/* Input Area */}
        <View style={st.inputArea}>
          <TouchableOpacity style={st.attachBtn}>
            <Ionicons name="add-circle-outline" size={26} color={Colors.textSecondary} />
          </TouchableOpacity>
          
          <View style={st.inputWrap}>
            <TextInput 
              style={st.chatInput} 
              placeholder="Mesajınızı yazın..." 
              placeholderTextColor={Colors.textLight} 
              value={input} 
              onChangeText={setInput} 
              multiline
              maxLength={1000}
            />
          </View>
          
          <TouchableOpacity 
            style={[st.sendBtn, { backgroundColor: input.trim() ? expert.color : Colors.borderLight }]} 
            onPress={() => sendMessage()} 
            disabled={!input.trim() || sending}
          >
            <Ionicons name="send" size={18} color={input.trim() ? '#FFF' : Colors.textLight} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scrollContent: { paddingBottom: 20 },
  
  // Header
  header: { paddingHorizontal: Spacing.xl, paddingTop: 12, marginBottom: 20 },
  headerLogo: { width: 48, height: 48, marginBottom: 12 },
  headerTitle: { fontSize: 28, fontWeight: '700', color: Colors.text },
  headerSubtitle: { fontSize: 15, color: Colors.textSecondary, marginTop: 6, lineHeight: 22 },
  
  // AI Banner
  aiBanner: { marginHorizontal: Spacing.xl, backgroundColor: '#3B82F6', borderRadius: Radius.xxl, padding: 20, flexDirection: 'row', alignItems: 'center', marginBottom: 24 },
  aiBannerIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  aiBannerContent: { flex: 1 },
  aiBannerTitle: { fontSize: 18, fontWeight: '700', color: '#FFF' },
  aiBannerText: { fontSize: 13, color: 'rgba(255,255,255,0.8)', marginTop: 4 },
  
  sectionTitle: { fontSize: 18, fontWeight: '700', color: Colors.text, paddingHorizontal: Spacing.xl, marginBottom: 16 },
  
  // Expert Card
  expertCard: { marginHorizontal: Spacing.xl, backgroundColor: Colors.card, borderRadius: Radius.xxl, padding: 16, flexDirection: 'row', alignItems: 'center', marginBottom: 12, ...Shadows.sm },
  expertAvatarWrap: { position: 'relative' },
  expertAvatar: { width: 60, height: 60, borderRadius: 30 },
  expertAvatarPlaceholder: { width: 60, height: 60, borderRadius: 30, justifyContent: 'center', alignItems: 'center' },
  onlineIndicator: { position: 'absolute', bottom: 2, right: 2, width: 14, height: 14, borderRadius: 7, backgroundColor: Colors.success, borderWidth: 2, borderColor: Colors.card },
  offlineIndicator: { backgroundColor: Colors.textLight },
  expertInfo: { flex: 1, marginLeft: 14 },
  expertNameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  expertName: { fontSize: 16, fontWeight: '700', color: Colors.text },
  aiBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#3B82F6', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8, gap: 3 },
  aiBadgeText: { fontSize: 10, fontWeight: '700', color: '#FFF' },
  expertTitle: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  specialtiesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  specialtyChip: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  specialtyText: { fontSize: 11, fontWeight: '600' },
  expertStats: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  expertStat: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  expertStatText: { fontSize: 13, fontWeight: '600', color: Colors.text },
  expertStatSub: { fontSize: 12, color: Colors.textSecondary },
  expertStatDivider: { width: 1, height: 12, backgroundColor: Colors.border, marginHorizontal: 10 },
  expertArrow: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
  
  // Info Card
  infoCard: { marginHorizontal: Spacing.xl, backgroundColor: Colors.successLight, borderRadius: Radius.xl, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 12 },
  infoCardContent: { flex: 1 },
  infoCardTitle: { fontSize: 14, fontWeight: '700', color: Colors.text },
  infoCardText: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  
  // Chat Header
  chatHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.xl, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.card, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  chatHeaderInfo: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  chatAvatarWrap: { position: 'relative', marginRight: 12 },
  chatAvatar: { width: 44, height: 44, borderRadius: 22 },
  chatAvatarPlaceholder: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
  chatOnline: { position: 'absolute', bottom: 0, right: 0, width: 12, height: 12, borderRadius: 6, backgroundColor: Colors.success, borderWidth: 2, borderColor: Colors.background },
  chatOffline: { backgroundColor: Colors.textLight },
  chatName: { fontSize: 16, fontWeight: '700', color: Colors.text },
  chatStatus: { fontSize: 12, color: Colors.success, marginTop: 2 },
  chatStatusOffline: { color: Colors.textSecondary },
  chatMenuBtn: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  
  // Messages
  messagesArea: { flex: 1 },
  messagesContent: { padding: Spacing.lg, paddingBottom: 20 },
  
  welcomeCard: { alignItems: 'center', padding: 24, marginBottom: 20 },
  welcomeIcon: { width: 72, height: 72, borderRadius: 36, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  welcomeTitle: { fontSize: 18, fontWeight: '700', color: Colors.text, marginBottom: 8 },
  welcomeText: { fontSize: 15, color: Colors.textSecondary, textAlign: 'center', lineHeight: 24 },
  
  bubbleWrap: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: 12 },
  bubbleWrapUser: { justifyContent: 'flex-end' },
  bubbleAvatar: { width: 28, height: 28, borderRadius: 14, justifyContent: 'center', alignItems: 'center', marginRight: 8 },
  bubbleAvatarImg: { width: 28, height: 28, borderRadius: 14 },
  bubble: { maxWidth: '75%', borderRadius: 20, padding: 14 },
  bubbleExpert: { backgroundColor: Colors.card, borderBottomLeftRadius: 4 },
  bubbleUser: { backgroundColor: Colors.button, borderBottomRightRadius: 4 },
  bubbleText: { fontSize: 15, color: Colors.text, lineHeight: 22 },
  bubbleTextUser: { color: '#FFF' },
  bubbleFooter: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  bubbleTime: { fontSize: 11, color: Colors.textLight },
  bubbleTimeUser: { color: 'rgba(255,255,255,0.6)' },
  
  typingIndicator: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.card, borderRadius: 20, padding: 14, alignSelf: 'flex-start', gap: 6 },
  typingDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.textLight },
  
  // Quick Replies
  quickRepliesRow: { paddingHorizontal: Spacing.lg, paddingVertical: 12, gap: 8 },
  quickReplyChip: { backgroundColor: Colors.card, borderRadius: Radius.pill, paddingHorizontal: 16, paddingVertical: 10, borderWidth: 1, borderColor: Colors.border },
  quickReplyText: { fontSize: 13, fontWeight: '500', color: Colors.text },
  
  // Input
  inputArea: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: Spacing.lg, paddingVertical: 12, borderTopWidth: 1, borderTopColor: Colors.borderLight, backgroundColor: Colors.background },
  attachBtn: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  inputWrap: { flex: 1, backgroundColor: Colors.card, borderRadius: 24, borderWidth: 1, borderColor: Colors.border, marginHorizontal: 8 },
  chatInput: { paddingHorizontal: 18, paddingVertical: 12, fontSize: 15, color: Colors.text, maxHeight: 100 },
  sendBtn: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
});
