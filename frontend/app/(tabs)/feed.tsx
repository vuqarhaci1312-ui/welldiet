import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, Image, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radius } from '../../src/utils/theme';
import { api } from '../../src/utils/api';

const { width: SW } = Dimensions.get('window');

const feedImages = [
  'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=600',
  'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600',
  'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=600',
  'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=600',
  'https://images.unsplash.com/photo-1498837167922-ddd27525d352?w=600',
  'https://images.unsplash.com/photo-1505576399279-0d4f91517561?w=600',
];

const typeIcons: any = {
  announcement: 'megaphone', health_tip: 'leaf', recipe: 'restaurant',
  success_story: 'star', challenge: 'trophy', motivation: 'sunny'
};

export default function FeedScreen() {
  const [feed, setFeed] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [likedPosts, setLikedPosts] = useState<Set<string>>(new Set());

  const loadData = useCallback(async () => {
    try { const f = await api.getFeed(); setFeed(f); } catch {}
  }, []);
  useEffect(() => { loadData(); }, []);
  async function onRefresh() { setRefreshing(true); await loadData(); setRefreshing(false); }

  async function toggleLike(id: string) {
    const newLiked = new Set(likedPosts);
    if (newLiked.has(id)) newLiked.delete(id); else { newLiked.add(id); try { await api.likeFeed(id); } catch {} }
    setLikedPosts(newLiked);
  }

  return (
    <SafeAreaView style={st.container}>
      <View style={st.headerBar}>
        <Text style={st.headerTitle}>Velldiet</Text>
        <View style={st.headerIcons}>
          <TouchableOpacity><Ionicons name="heart-outline" size={26} color={Colors.text} /></TouchableOpacity>
          <TouchableOpacity><Ionicons name="paper-plane-outline" size={24} color={Colors.text} /></TouchableOpacity>
        </View>
      </View>
      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />} showsVerticalScrollIndicator={false}>
        {feed.map((item, idx) => (
          <View key={item.id} style={st.post}>
            {/* Header */}
            <View style={st.postHeader}>
              <View style={st.postAuthorAvatar}>
                <Ionicons name={typeIcons[item.type] || 'newspaper'} size={18} color={Colors.button} />
              </View>
              <View style={{flex:1}}>
                <Text style={st.postAuthor}>{item.author}</Text>
                <Text style={st.postTime}>2 saat əvvəl</Text>
              </View>
              <TouchableOpacity><Ionicons name="ellipsis-horizontal" size={20} color={Colors.textSecondary} /></TouchableOpacity>
            </View>
            {/* Image */}
            <Image source={{ uri: feedImages[idx % feedImages.length] }} style={st.postImage} resizeMode="cover" />
            {/* Actions */}
            <View style={st.postActions}>
              <View style={st.postActionsLeft}>
                <TouchableOpacity testID={`feed-like-${item.id}`} onPress={() => toggleLike(item.id)}>
                  <Ionicons name={likedPosts.has(item.id) ? 'heart' : 'heart-outline'} size={26} color={likedPosts.has(item.id) ? '#EF4444' : Colors.text} />
                </TouchableOpacity>
                <TouchableOpacity>
                  <Ionicons name="share-social-outline" size={24} color={Colors.text} />
                </TouchableOpacity>
              </View>
            </View>
            {/* Likes */}
            <Text style={st.postLikes}>{(item.likes || 0) + (likedPosts.has(item.id) ? 1 : 0)} bəyənmə</Text>
            {/* Caption */}
            <View style={st.postCaption}>
              <Text style={st.postCaptionAuthor}>{item.author} </Text>
              <Text style={st.postCaptionText}>{item.title}</Text>
            </View>
            <Text style={st.postDescription} numberOfLines={3}>{item.text}</Text>
          </View>
        ))}
        <View style={{height:24}} />
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  headerBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.lg, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: Colors.border },
  headerTitle: { fontSize: 26, fontWeight: 'bold', color: Colors.text },
  headerIcons: { flexDirection: 'row', gap: 18 },
  post: { marginBottom: 8 },
  postHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, gap: 10 },
  postAuthorAvatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.card, justifyContent: 'center', alignItems: 'center' },
  postAuthor: { fontSize: 14, fontWeight: '700', color: Colors.text },
  postTime: { fontSize: 11, color: Colors.textSecondary },
  postImage: { width: SW, height: SW * 0.85 },
  postActions: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 10 },
  postActionsLeft: { flexDirection: 'row', gap: 16 },
  postLikes: { fontSize: 14, fontWeight: '700', color: Colors.text, paddingHorizontal: 14 },
  postCaption: { flexDirection: 'row', paddingHorizontal: 14, marginTop: 4, flexWrap: 'wrap' },
  postCaptionAuthor: { fontSize: 14, fontWeight: '700', color: Colors.text },
  postCaptionText: { fontSize: 14, color: Colors.text },
  postDescription: { fontSize: 14, color: Colors.textSecondary, paddingHorizontal: 14, marginTop: 2, lineHeight: 20 },
});
