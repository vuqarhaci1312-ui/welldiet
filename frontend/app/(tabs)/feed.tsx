import React, { useEffect, useState, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, Image, Dimensions, Share, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Animated, { FadeIn, FadeInDown, FadeInUp, useSharedValue, useAnimatedStyle, withSpring, withSequence, withTiming } from 'react-native-reanimated';
import { Colors, Spacing, Radius, Shadows } from '../../src/utils/theme';
import { api } from '../../src/utils/api';

const { width: SW } = Dimensions.get('window');
const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

const feedImages = [
  'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=800',
  'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=800',
  'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800',
  'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=800',
  'https://images.unsplash.com/photo-1498837167922-ddd27525d352?w=800',
  'https://images.unsplash.com/photo-1505576399279-0d4f91717561?w=800',
  'https://images.unsplash.com/photo-1547592180-85f173990554?w=800',
  'https://images.unsplash.com/photo-1476224203421-9ac39bcb3327?w=800',
];

const avatars = [
  'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=100',
  'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=100',
  'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=100',
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100',
];

const typeColors: any = {
  announcement: '#3B82F6',
  health_tip: '#10B981',
  recipe: '#F59E0B',
  success_story: '#8B5CF6',
  challenge: '#EF4444',
  motivation: '#EC4899'
};

const typeLabels: any = {
  announcement: 'Elan',
  health_tip: 'Sağlamlıq',
  recipe: 'Resept',
  success_story: 'Uğur hekayəsi',
  challenge: 'Çağırış',
  motivation: 'Motivasiya'
};

// Animated Heart for double tap
function AnimatedHeart({ visible }: { visible: boolean }) {
  const scale = useSharedValue(0);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      scale.value = withSequence(
        withSpring(1.2, { damping: 5 }),
        withTiming(1, { duration: 100 }),
        withTiming(0, { duration: 300 })
      );
      opacity.value = withSequence(
        withTiming(1, { duration: 100 }),
        withTiming(1, { duration: 400 }),
        withTiming(0, { duration: 200 })
      );
    }
  }, [visible]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <Animated.View style={[st.animatedHeart, animStyle]}>
      <Ionicons name="heart" size={100} color="#FFF" />
    </Animated.View>
  );
}

// Post Card Component
function PostCard({ item, index, onLike, isLiked }: { item: any; index: number; onLike: () => void; isLiked: boolean }) {
  const [showHeart, setShowHeart] = useState(false);
  const lastTap = useRef<number>(0);
  const likeScale = useSharedValue(1);

  const handleDoubleTap = () => {
    const now = Date.now();
    if (now - lastTap.current < 300) {
      // Double tap detected
      if (!isLiked) {
        onLike();
      }
      setShowHeart(true);
      if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      setTimeout(() => setShowHeart(false), 800);
    }
    lastTap.current = now;
  };

  const handleLikePress = () => {
    onLike();
    likeScale.value = withSequence(
      withSpring(1.3, { damping: 5 }),
      withSpring(1)
    );
    if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const likeAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: likeScale.value }],
  }));

  const handleShare = async () => {
    if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await Share.share({
        message: `${item.title}\n\n${item.text}\n\nWellDiet tətbiqi ilə paylaşıldı`,
      });
    } catch {}
  };

  const postColor = typeColors[item.type] || Colors.primary;
  const postLabel = typeLabels[item.type] || '';

  return (
    <Animated.View entering={FadeInUp.delay(index * 100).springify()} style={st.post}>
      {/* Header */}
      <View style={st.postHeader}>
        <TouchableOpacity style={st.postAuthorWrap}>
          <View style={[st.postAvatarRing, { borderColor: postColor }]}>
            <Image source={{ uri: avatars[index % avatars.length] }} style={st.postAvatar} />
          </View>
          <View style={st.postAuthorInfo}>
            <View style={st.postAuthorRow}>
              <Text style={st.postAuthor}>{item.author}</Text>
              {item.verified && <Ionicons name="checkmark-circle" size={14} color="#3B82F6" style={{ marginLeft: 4 }} />}
            </View>
            <View style={st.postMeta}>
              <View style={[st.postTypeBadge, { backgroundColor: postColor + '15' }]}>
                <Text style={[st.postTypeText, { color: postColor }]}>{postLabel}</Text>
              </View>
              <Text style={st.postTime}>2 saat</Text>
            </View>
          </View>
        </TouchableOpacity>
        <TouchableOpacity style={st.postMenuBtn}>
          <Ionicons name="ellipsis-horizontal" size={20} color={Colors.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* Image */}
      <TouchableOpacity activeOpacity={1} onPress={handleDoubleTap}>
        <View style={st.postImageWrap}>
          <Image source={{ uri: feedImages[index % feedImages.length] }} style={st.postImage} resizeMode="cover" />
          <AnimatedHeart visible={showHeart} />
        </View>
      </TouchableOpacity>

      {/* Actions */}
      <View style={st.postActions}>
        <View style={st.postActionsLeft}>
          <AnimatedTouchable onPress={handleLikePress} style={likeAnimStyle}>
            <Ionicons 
              name={isLiked ? 'heart' : 'heart-outline'} 
              size={28} 
              color={isLiked ? '#EF4444' : Colors.text} 
            />
          </AnimatedTouchable>
          <TouchableOpacity onPress={handleShare}>
            <Ionicons name="paper-plane-outline" size={26} color={Colors.text} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Likes */}
      <View style={st.likesRow}>
        <View style={st.likeAvatars}>
          {[0, 1, 2].map(i => (
            <Image key={i} source={{ uri: avatars[(index + i) % avatars.length] }} style={[st.likeAvatar, { marginLeft: i > 0 ? -10 : 0 }]} />
          ))}
        </View>
        <Text style={st.likesText}>
          <Text style={st.likesCount}>{(item.likes || 0) + (isLiked ? 1 : 0)}</Text> nəfər bəyəndi
        </Text>
      </View>

      {/* Caption */}
      <View style={st.captionWrap}>
        <Text style={st.caption}>
          <Text style={st.captionAuthor}>{item.author} </Text>
          {item.title}
        </Text>
        <Text style={st.description} numberOfLines={2}>{item.text}</Text>
      </View>

      {/* Tags */}
      {item.tags && (
        <View style={st.tagsRow}>
          {item.tags.slice(0, 3).map((tag: string, i: number) => (
            <Text key={i} style={st.tag}>#{tag}</Text>
          ))}
        </View>
      )}
    </Animated.View>
  );
}

// Story circles at top
function StoryCircles() {
  const stories = [
    { id: 'add', name: 'Paylaş', isAdd: true },
    { id: '1', name: 'Reseptlər', image: feedImages[0], color: '#F59E0B' },
    { id: '2', name: 'Məşqlər', image: feedImages[2], color: '#8B5CF6' },
    { id: '3', name: 'Yeniliklər', image: feedImages[4], color: '#3B82F6' },
    { id: '4', name: 'Çağırışlar', image: feedImages[5], color: '#EF4444' },
  ];

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.storiesRow}>
      {stories.map((story, i) => (
        <Animated.View key={story.id} entering={FadeInDown.delay(i * 80)}>
          <TouchableOpacity style={st.storyItem}>
            {story.isAdd ? (
              <View style={st.storyAddWrap}>
                <View style={st.storyAdd}>
                  <Ionicons name="add" size={28} color={Colors.primary} />
                </View>
              </View>
            ) : (
              <View style={[st.storyRing, { borderColor: story.color }]}>
                <Image source={{ uri: story.image }} style={st.storyImage} />
              </View>
            )}
            <Text style={st.storyName} numberOfLines={1}>{story.name}</Text>
          </TouchableOpacity>
        </Animated.View>
      ))}
    </ScrollView>
  );
}

export default function FeedScreen() {
  const [feed, setFeed] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [likedPosts, setLikedPosts] = useState<Set<string>>(new Set());

  const loadData = useCallback(async () => {
    try { 
      const f = await api.getFeed(); 
      // Add some mock data enrichments
      const enrichedFeed = f.map((item: any, i: number) => ({
        ...item,
        verified: i % 2 === 0,
        tags: ['sağlamlıq', 'fitness', 'qidalanma'].slice(0, (i % 3) + 1),
      }));
      setFeed(enrichedFeed); 
    } catch {}
  }, []);

  useEffect(() => { loadData(); }, []);
  
  async function onRefresh() { 
    setRefreshing(true); 
    await loadData(); 
    setRefreshing(false); 
  }

  async function toggleLike(id: string) {
    const newLiked = new Set(likedPosts);
    if (newLiked.has(id)) {
      newLiked.delete(id);
    } else {
      newLiked.add(id);
      try { await api.likeFeed(id); } catch {}
    }
    setLikedPosts(newLiked);
  }

  return (
    <SafeAreaView style={st.container}>
      {/* Header */}
      <View style={st.header}>
        <Image source={require('../../assets/images/logo-light.png')} style={st.headerLogo} resizeMode="contain" />
        <Text style={st.headerTitle}>WellDiet</Text>
        <View style={st.headerActions}>
          <TouchableOpacity style={st.headerBtn}>
            <Ionicons name="heart-outline" size={26} color={Colors.text} />
          </TouchableOpacity>
          <TouchableOpacity style={st.headerBtn}>
            <View style={st.notifBadge} />
            <Ionicons name="chatbubble-ellipses-outline" size={24} color={Colors.text} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView 
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />} 
        showsVerticalScrollIndicator={false}
      >
        {/* Stories */}
        <StoryCircles />

        {/* Divider */}
        <View style={st.divider} />

        {/* Posts */}
        {feed.map((item, index) => (
          <PostCard 
            key={item.id} 
            item={item} 
            index={index}
            onLike={() => toggleLike(item.id)}
            isLiked={likedPosts.has(item.id)}
          />
        ))}

        {/* End message */}
        <Animated.View entering={FadeIn.delay(feed.length * 100 + 200)} style={st.endMessage}>
          <Ionicons name="checkmark-circle" size={48} color={Colors.border} />
          <Text style={st.endMessageTitle}>Hamısına baxdınız</Text>
          <Text style={st.endMessageText}>Son 3 gündəki bütün paylaşımları gördünüz</Text>
        </Animated.View>

        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  
  // Header
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.lg, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  headerLogo: { width: 32, height: 32, marginRight: 8 },
  headerTitle: { flex: 1, fontSize: 24, fontWeight: '700', color: Colors.text },
  headerActions: { flexDirection: 'row', gap: 8 },
  headerBtn: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  notifBadge: { position: 'absolute', top: 8, right: 8, width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.coral, zIndex: 1 },
  
  // Stories
  storiesRow: { paddingHorizontal: Spacing.lg, paddingVertical: 14, gap: 14 },
  storyItem: { alignItems: 'center', width: 72 },
  storyRing: { width: 68, height: 68, borderRadius: 34, borderWidth: 2, padding: 3, marginBottom: 6 },
  storyImage: { width: '100%', height: '100%', borderRadius: 30 },
  storyAddWrap: { width: 68, height: 68, marginBottom: 6 },
  storyAdd: { width: 68, height: 68, borderRadius: 34, borderWidth: 2, borderColor: Colors.border, borderStyle: 'dashed', justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.card },
  storyName: { fontSize: 11, color: Colors.textSecondary, fontWeight: '500' },
  
  divider: { height: 1, backgroundColor: Colors.borderLight },
  
  // Post
  post: { marginBottom: 16 },
  postHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 10 },
  postAuthorWrap: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  postAvatarRing: { width: 44, height: 44, borderRadius: 22, borderWidth: 2, padding: 2 },
  postAvatar: { width: '100%', height: '100%', borderRadius: 18 },
  postAuthorInfo: { marginLeft: 10, flex: 1 },
  postAuthorRow: { flexDirection: 'row', alignItems: 'center' },
  postAuthor: { fontSize: 14, fontWeight: '700', color: Colors.text },
  postMeta: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 },
  postTypeBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  postTypeText: { fontSize: 10, fontWeight: '600' },
  postTime: { fontSize: 12, color: Colors.textSecondary },
  postMenuBtn: { width: 32, height: 32, justifyContent: 'center', alignItems: 'center' },
  
  postImageWrap: { position: 'relative' },
  postImage: { width: SW, height: SW },
  animatedHeart: { position: 'absolute', top: '50%', left: '50%', marginTop: -50, marginLeft: -50, zIndex: 10 },
  
  postActions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10 },
  postActionsLeft: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  
  likesRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, marginBottom: 6 },
  likeAvatars: { flexDirection: 'row' },
  likeAvatar: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: Colors.background },
  likesText: { fontSize: 14, color: Colors.textSecondary, marginLeft: 8 },
  likesCount: { fontWeight: '700', color: Colors.text },
  
  captionWrap: { paddingHorizontal: 14 },
  caption: { fontSize: 14, lineHeight: 20 },
  captionAuthor: { fontWeight: '700', color: Colors.text },
  description: { fontSize: 14, color: Colors.textSecondary, marginTop: 4, lineHeight: 20 },
  
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 14, marginTop: 8, gap: 8 },
  tag: { fontSize: 13, color: '#3B82F6', fontWeight: '500' },
  
  endMessage: { alignItems: 'center', padding: 32 },
  endMessageTitle: { fontSize: 16, fontWeight: '600', color: Colors.text, marginTop: 12 },
  endMessageText: { fontSize: 14, color: Colors.textSecondary, marginTop: 4 },
});
