import { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radius } from '../../src/utils/theme';
import { api } from '../../src/utils/api';

const experts = [
  { id: 'dietitian', name: 'Dr. Aytən Musayeva', title: 'Klinik Diyetoloq, PhD', icon: 'medkit', color: '#10B981' },
  { id: 'trainer', name: 'Orxan Həsənov', title: 'Fitness Treneri, NSCA', icon: 'fitness', color: '#F59E0B' },
  { id: 'psychologist', name: 'Leyla Əliyeva', title: 'Klinik Psixoloq, MA', icon: 'heart', color: '#8B5CF6' },
  { id: 'ai', name: 'Velldiet AI Köməkçi', title: '7/24 Sağlamlıq köməkçisi', icon: 'sparkles', color: '#3B82F6' },
];

export default function ChatScreen() {
  const [activeExpert, setActiveExpert] = useState<string | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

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

  async function sendMessage() {
    if (!input.trim() || !activeExpert) return;
    setSending(true);
    try {
      const res = await api.sendMessage(activeExpert, input.trim());
      setMessages(prev => [...prev, res.user_message, res.expert_message]);
      setInput('');
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    } catch {}
    setSending(false);
  }

  if (!activeExpert) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.title}>Ekspert Mərkəzi</Text>
        <Text style={styles.subtitle}>Mütəxəssislər və AI köməkçisi ilə əlaqə saxlayın</Text>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.expertList}>
          {experts.map(e => (
            <TouchableOpacity testID={`expert-${e.id}`} key={e.id} style={styles.expertCard} onPress={() => setActiveExpert(e.id)}>
              <View style={[styles.expertIcon, { backgroundColor: e.color + '20' }]}>
                <Ionicons name={e.icon as any} size={28} color={e.color} />
              </View>
              <View style={styles.expertInfo}>
                <Text style={styles.expertName}>{e.name}</Text>
                <Text style={styles.expertTitle}>{e.title}</Text>
              </View>
              <View style={[styles.onlineDot, { backgroundColor: e.id === 'ai' ? Colors.success : e.id === 'psychologist' ? Colors.textLight : Colors.success }]} />
            </TouchableOpacity>
          ))}
        </ScrollView>
      </SafeAreaView>
    );
  }

  const expert = experts.find(e => e.id === activeExpert)!;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.chatHeader}>
        <TouchableOpacity testID="chat-back-btn" style={styles.backBtn} onPress={() => setActiveExpert(null)}>
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </TouchableOpacity>
        <View style={[styles.chatIcon, { backgroundColor: expert.color + '20' }]}>
          <Ionicons name={expert.icon as any} size={22} color={expert.color} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.chatName}>{expert.name}</Text>
          <Text style={styles.chatStatus}>Onlayndır</Text>
        </View>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }} keyboardVerticalOffset={90}>
        <ScrollView ref={scrollRef} style={styles.messagesArea} contentContainerStyle={styles.messagesContent}>
          {messages.map(msg => (
            <View key={msg.id} style={[styles.bubble, msg.sender === 'user' ? styles.bubbleUser : styles.bubbleExpert]}>
              <Text style={[styles.bubbleText, msg.sender === 'user' && styles.bubbleTextUser]}>{msg.text}</Text>
              <Text style={[styles.bubbleTime, msg.sender === 'user' && styles.bubbleTimeUser]}>
                {new Date(msg.timestamp).toLocaleTimeString('az-AZ', { hour: '2-digit', minute: '2-digit' })}
              </Text>
            </View>
          ))}
        </ScrollView>

        <View style={styles.inputRow}>
          <TextInput testID="chat-input" style={styles.chatInput} placeholder="Mesajınızı yazın..." placeholderTextColor={Colors.textLight} value={input} onChangeText={setInput} multiline />
          <TouchableOpacity testID="send-btn" style={[styles.sendBtn, (!input.trim() || sending) && { opacity: 0.4 }]} onPress={sendMessage} disabled={!input.trim() || sending}>
            <Ionicons name="send" size={20} color="#FFF" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  title: { fontSize: 28, fontWeight: 'bold', color: Colors.text, paddingHorizontal: Spacing.lg, paddingTop: 12 },
  subtitle: { fontSize: 15, color: Colors.textSecondary, paddingHorizontal: Spacing.lg, marginTop: 8, marginBottom: 24 },
  expertList: { paddingHorizontal: Spacing.lg, gap: 10 },
  expertCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.card, borderRadius: Radius.xl, padding: 16, gap: 14 },
  expertIcon: { width: 52, height: 52, borderRadius: 26, justifyContent: 'center', alignItems: 'center' },
  expertInfo: { flex: 1 },
  expertName: { fontSize: 16, fontWeight: '700', color: Colors.text },
  expertTitle: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  onlineDot: { width: 10, height: 10, borderRadius: 5 },
  chatHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.lg, paddingVertical: 12, gap: 12, borderBottomWidth: 1, borderBottomColor: Colors.border },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.card, justifyContent: 'center', alignItems: 'center' },
  chatIcon: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  chatName: { fontSize: 16, fontWeight: '700', color: Colors.text },
  chatStatus: { fontSize: 12, color: Colors.success },
  messagesArea: { flex: 1 },
  messagesContent: { padding: Spacing.lg, gap: 10 },
  bubble: { maxWidth: '80%', borderRadius: Radius.xl, padding: 14 },
  bubbleExpert: { backgroundColor: Colors.card, alignSelf: 'flex-start', borderBottomLeftRadius: 4 },
  bubbleUser: { backgroundColor: Colors.button, alignSelf: 'flex-end', borderBottomRightRadius: 4 },
  bubbleText: { fontSize: 15, color: Colors.text, lineHeight: 22 },
  bubbleTextUser: { color: '#FFF' },
  bubbleTime: { fontSize: 11, color: Colors.textLight, marginTop: 4 },
  bubbleTimeUser: { color: 'rgba(255,255,255,0.6)' },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: Spacing.lg, paddingVertical: 12, gap: 10, borderTopWidth: 1, borderTopColor: Colors.border },
  chatInput: { flex: 1, backgroundColor: Colors.card, borderRadius: Radius.xl, paddingHorizontal: 16, paddingVertical: 12, fontSize: 15, color: Colors.text, maxHeight: 100 },
  sendBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.button, justifyContent: 'center', alignItems: 'center' },
});
