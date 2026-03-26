import React, { useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  TouchableOpacity,
  ScrollView,
  Platform,
  Animated as RNAnimated,
  Dimensions,
  Image,
  Linking,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, FontAwesome6 } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient as ExpoLinearGradient } from 'expo-linear-gradient';

const { height: SH } = Dimensions.get('window');
const SHEET_MAX_H = Math.min(Math.round(SH * 0.58), 480);

/** Sosial linklər lazım olanda yeniləyin */
const SOCIAL_URLS = {
  instagram: 'https://www.instagram.com/welldiet.az/',
  tiktok: 'https://www.tiktok.com/@welldiet.az',
  facebook: 'https://www.facebook.com/welldiet.az',
} as const;

type Props = {
  visible: boolean;
  onClose: () => void;
  firstName: string;
};

export function HelpChatBottomSheet({ visible, onClose, firstName }: Props) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const translateY = useRef(new RNAnimated.Value(SHEET_MAX_H)).current;

  const animateOpen = useCallback(() => {
    translateY.setValue(SHEET_MAX_H);
    RNAnimated.spring(translateY, {
      toValue: 0,
      useNativeDriver: true,
      tension: 68,
      friction: 12,
    }).start();
  }, [translateY]);

  const closeWithAnim = useCallback(
    (after?: () => void) => {
      RNAnimated.timing(translateY, {
        toValue: SHEET_MAX_H,
        duration: 260,
        useNativeDriver: true,
      }).start(() => {
        onClose();
        after?.();
      });
    },
    [onClose, translateY],
  );

  useEffect(() => {
    if (visible) animateOpen();
  }, [visible, animateOpen]);

  const goSupportChat = () => {
    if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    closeWithAnim(() => router.push('/(tabs)/chat'));
  };

  const openSocial = (url: string) => {
    if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Linking.openURL(url).catch(() => {});
  };

  const displayName = firstName?.trim() || 'Dost';

  return (
    <Modal visible={visible} transparent animationType="none" statusBarTranslucent onRequestClose={() => closeWithAnim()}>
      <View style={styles.root}>
        <Pressable style={styles.backdrop} onPress={() => closeWithAnim()} />
        <RNAnimated.View
          style={[
            styles.panel,
            {
              maxHeight: SHEET_MAX_H,
              paddingBottom: Math.max(insets.bottom, 12),
              transform: [{ translateY }],
            },
          ]}
        >
          <ExpoLinearGradient
            colors={['#F0FDF4', '#DCFCE7', '#D9F99D', '#ECFCCB']}
            locations={[0, 0.4, 0.75, 1]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={styles.headerGradient}
          >
            <View style={styles.headerTopRow}>
              <Image
                source={require('../../assets/images/logo-dark.png')}
                style={styles.headerLogoMark}
                resizeMode="contain"
                accessibilityLabel="WellDiet"
              />
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={() => closeWithAnim()}
                hitSlop={12}
                accessibilityLabel="Bağla"
              >
                <Ionicons name="close" size={24} color="#14532D" />
              </TouchableOpacity>
            </View>
            <Text style={styles.greeting}>Salam, {displayName} 👋</Text>
            <Text style={styles.greetingSub}>Sizə necə köməklik göstərə bilərik?</Text>
          </ExpoLinearGradient>

          <ScrollView
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            <TouchableOpacity style={styles.actionCard} activeOpacity={0.88} onPress={goSupportChat}>
              <View style={styles.actionCardText}>
                <Text style={styles.actionTitle}>Bizə yaz</Text>
                <Text style={styles.actionSub}>WellDiet dəstəyi ilə əlaqə</Text>
              </View>
              <View style={styles.iconBlobSupport}>
                <Ionicons name="headset" size={22} color="#FFF" />
              </View>
            </TouchableOpacity>

            <View style={styles.socialCard}>
              <Text style={styles.socialTitle}>Yeniliklərdən xəbərdar olun</Text>
              <Text style={styles.socialSub}>
                Ən son yeniliklərdən xəbərdar olmaq üçün bizi sosial şəbəkələrdə izləyin.
              </Text>
              <View style={styles.socialRow}>
                <TouchableOpacity
                  style={styles.socialHit}
                  activeOpacity={0.85}
                  onPress={() => openSocial(SOCIAL_URLS.instagram)}
                  accessibilityLabel="Instagram"
                >
                  <ExpoLinearGradient
                    colors={['#F58529', '#DD2A7B', '#8134AF', '#515BD4']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.socialBlob}
                  >
                    <FontAwesome6 name="instagram" size={26} color="#FFFFFF" iconStyle="brand" />
                  </ExpoLinearGradient>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.socialHit}
                  activeOpacity={0.85}
                  onPress={() => openSocial(SOCIAL_URLS.tiktok)}
                  accessibilityLabel="TikTok"
                >
                  <View style={[styles.socialBlob, styles.socialBlobTiktok]}>
                    <FontAwesome6 name="tiktok" size={26} color="#FFFFFF" iconStyle="brand" />
                  </View>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.socialHit}
                  activeOpacity={0.85}
                  onPress={() => openSocial(SOCIAL_URLS.facebook)}
                  accessibilityLabel="Facebook"
                >
                  <View style={[styles.socialBlob, styles.socialBlobFb]}>
                    <FontAwesome6 name="facebook-f" size={26} color="#FFFFFF" iconStyle="brand" />
                  </View>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </RNAnimated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.45)' },
  panel: {
    backgroundColor: '#F8FAFC',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 16,
  },
  headerGradient: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 22,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  headerLogoMark: {
    width: 44,
    height: 44,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(22, 101, 52, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  greeting: {
    fontSize: 22,
    fontWeight: '800',
    color: '#14532D',
    letterSpacing: -0.3,
  },
  greetingSub: {
    marginTop: 8,
    fontSize: 15,
    fontWeight: '500',
    color: '#166534',
    lineHeight: 21,
  },
  body: { flexGrow: 0 },
  bodyContent: {
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 8,
  },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  actionCardText: { flex: 1, paddingRight: 12 },
  actionTitle: { fontSize: 16, fontWeight: '700', color: '#111827' },
  actionSub: { fontSize: 13, color: '#6B7280', marginTop: 4, lineHeight: 18 },
  iconBlobSupport: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#16A34A',
  },
  socialCard: {
    marginTop: 6,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingVertical: 18,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 4,
  },
  socialTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#111827',
    letterSpacing: -0.2,
  },
  socialSub: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: '500',
    color: '#64748B',
    lineHeight: 21,
  },
  socialRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
    gap: 20,
  },
  socialHit: {
    alignItems: 'center',
  },
  socialBlob: {
    width: 58,
    height: 58,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 6,
  },
  socialBlobTiktok: {
    backgroundColor: '#000000',
  },
  socialBlobFb: {
    backgroundColor: '#1877F2',
  },
});
