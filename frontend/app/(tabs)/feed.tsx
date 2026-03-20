import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radius } from '../../src/utils/theme';
import { api } from '../../src/utils/api';

const { width: SW } = Dimensions.get('window');

const typeColors: any = {
  announcement: '#C5E84D', health_tip: '#E8F5E9', recipe: '#FFF7ED',
  success_story: '#F0F9FF', challenge: '#ECFDF5', motivation: '#FEF3C7'
};
const typeIcons: any = {
  announcement: 'megaphone', health_tip: 'leaf', recipe: 'restaurant',
  success_story: 'star', challenge: 'trophy', motivation: 'sunny'
};

export default function FeedScreen() {
  const [feed, setFeed] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try { const f = await api.getFeed(); setFeed(f); } catch {}
  }, []);

  useEffect(() => { loadData(); }, []);
  async function onRefresh() { setRefreshing(true); await loadData(); setRefreshing(false); }

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Velldiet Lenti</Text>
      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />} showsVerticalScrollIndicator={false} contentContainerStyle={styles.feedContent}>
        {feed.map(item => (
          <View key={item.id} style={[styles.feedCard, { backgroundColor: typeColors[item.type] || Colors.card }]}>
            <View style={styles.feedHeader}>
              <View style={styles.feedAuthorRow}>
                <View style={styles.feedAuthorIcon}>
                  <Ionicons name={typeIcons[item.type] || 'newspaper'} size={18} color={Colors.button} />
                </View>
                <Text style={styles.feedAuthor}>{item.author}</Text>
              </View>
              <Text style={styles.feedTime}>2 saat əvvəl</Text>
            </View>
            <Text style={styles.feedTitle}>{item.title}</Text>
            <Text style={styles.feedText}>{item.text}</Text>
            <View style={styles.feedActions}>
              <TouchableOpacity testID={`like-${item.id}`} style={styles.feedAction} onPress={async () => {
                try { await api.likeFeed(item.id); loadData(); } catch {}
              }}>
                <Ionicons name="heart-outline" size={20} color={Colors.text} />
                <Text style={styles.feedActionText}>{item.likes}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.feedAction}>
                <Ionicons name="chatbubble-outline" size={18} color={Colors.text} />
                <Text style={styles.feedActionText}>Şərh</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.feedAction}>
                <Ionicons name="share-social-outline" size={18} color={Colors.text} />
                <Text style={styles.feedActionText}>Paylaş</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.feedAction}>
                <Ionicons name="bookmark-outline" size={18} color={Colors.text} />
              </TouchableOpacity>
            </View>
          </View>
        ))}
        <View style={{ height: 24 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  title: { fontSize: 28, fontWeight: 'bold', color: Colors.text, paddingHorizontal: Spacing.lg, paddingTop: 12, marginBottom: 16 },
  feedContent: { paddingHorizontal: Spacing.lg, gap: 14 },
  feedCard: { borderRadius: Radius.xl, padding: 20 },
  feedHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  feedAuthorRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  feedAuthorIcon: { width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.6)', justifyContent: 'center', alignItems: 'center' },
  feedAuthor: { fontSize: 13, fontWeight: '600', color: Colors.text },
  feedTime: { fontSize: 12, color: Colors.textSecondary },
  feedTitle: { fontSize: 18, fontWeight: 'bold', color: Colors.text, marginBottom: 8 },
  feedText: { fontSize: 15, color: Colors.text, lineHeight: 22, marginBottom: 16 },
  feedActions: { flexDirection: 'row', gap: 20, borderTopWidth: 1, borderTopColor: 'rgba(0,0,0,0.05)', paddingTop: 12 },
  feedAction: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  feedActionText: { fontSize: 13, color: Colors.text, fontWeight: '500' },
});
