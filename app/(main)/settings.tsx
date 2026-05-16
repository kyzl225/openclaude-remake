import { useRouter } from 'expo-router';
import { useState, useRef, useEffect } from 'react';
import { Dimensions } from 'react-native';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert, Image } from 'react-native';
const CARD_W = Dimensions.get('window').width - 40; // 20px padding each side
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import Animated, {
  FadeInUp,
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  withDelay,
  Easing,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tokens } from '@/components/theme';
import { useSettings } from '@/contexts/settings-context';
import { useUser } from '@/contexts/user-context';
import { useSubscription } from '@/contexts/subscription-context';

// Warm rose — clearly not purple
const ROSE = '#E83558';
const ROSE_DARK = '#C01E40';

function Toggle({ value, onValueChange }: { value: boolean; onValueChange: (v: boolean) => void }) {
  return (
    <Pressable onPress={() => onValueChange(!value)} style={[styles.toggle, value && styles.toggleOn]}>
      <View style={[styles.toggleThumb, value && styles.toggleThumbOn]} />
    </Pressable>
  );
}

function UpgradeBanner({ onPress }: { onPress: () => void }) {
  const shimmer = useSharedValue(-CARD_W * 0.4);

  useEffect(() => {
    shimmer.value = withDelay(
      800,
      withRepeat(
        withSequence(
          withTiming(CARD_W * 1.2, { duration: 750, easing: Easing.inOut(Easing.quad) }),
          withTiming(-CARD_W * 0.4, { duration: 0 }),  // instant reset off-screen left
          withTiming(-CARD_W * 0.4, { duration: 2400 }), // pause before next sweep
        ),
        -1,
        false,
      ),
    );
  }, []);

  const shimmerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shimmer.value }, { rotate: '20deg' }],
  }));

  return (
    <Pressable
      style={({ pressed }) => [styles.bannerWrap, pressed && { opacity: 0.88 }]}
      onPress={onPress}
    >
      <LinearGradient
        colors={['#FDEEF3', '#FBE0E8', '#F9D4E2']}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={styles.banner}
      >
        {/* Diagonal shimmer sweep across entire card */}
        <Animated.View style={[styles.shimmerStrip, shimmerStyle]} pointerEvents="none">
          <LinearGradient
            colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.38)', 'rgba(255,255,255,0)']}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            style={{ flex: 1 }}
          />
        </Animated.View>

        <Text style={styles.bannerEyebrow}>BEAUTY DNA  ✦</Text>
        <Text style={styles.bannerHeadline}>Unlock Everything</Text>
        <Text style={styles.bannerSub}>Face Shape · Season · Archetype · More</Text>
        <View style={styles.bannerBtn}>
          <Text style={styles.bannerBtnText}>Get Pro</Text>
          <MaterialIcons name="arrow-forward" size={13} color="#fff" />
        </View>
      </LinearGradient>
    </Pressable>
  );
}

function SettingRow({
  icon,
  iconBg,
  iconColor = ROSE,
  label,
  sublabel,
  last,
  children,
}: {
  icon: React.ComponentProps<typeof MaterialIcons>['name'];
  iconBg: string;
  iconColor?: string;
  label: string;
  sublabel?: string;
  last?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <View style={[styles.row, !last && styles.rowDivider]}>
      <View style={[styles.iconBadge, { backgroundColor: iconBg }]}>
        <MaterialIcons name={icon} size={17} color={iconColor} />
      </View>
      <View style={styles.rowText}>
        <Text style={styles.rowLabel}>{label}</Text>
        {sublabel ? <Text style={styles.rowSub}>{sublabel}</Text> : null}
      </View>
      {children}
    </View>
  );
}

export default function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { settings, profilePhoto, updateSettings, toggleSetting, setProfilePhoto } = useSettings();
  const { user, logout, isLoggedIn } = useUser();
  const { subscription } = useSubscription();
  const [pickingRef, setPickingRef] = useState(false);
  const [pickingPfp, setPickingPfp] = useState(false);
  const profilePhotoRef = useRef(profilePhoto);
  useEffect(() => { profilePhotoRef.current = profilePhoto; }, [profilePhoto]);

  const isPro = subscription?.plan === 'pro';

  const pickProfilePhoto = async () => {
    if (pickingPfp) return;
    setPickingPfp(true);
    if (settings.hapticsEnabled) Haptics.selectionAsync();
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'], quality: 0.6, allowsEditing: true, aspect: [1, 1],
      });
      if (!result.canceled && result.assets[0]?.uri) setProfilePhoto(result.assets[0].uri);
    } finally { setPickingPfp(false); }
  };

  const showPfpOptions = () => {
    const opts: { text: string; style?: 'cancel' | 'destructive'; onPress?: () => void }[] = [];
    if (profilePhotoRef.current) opts.push({ text: 'Remove Photo', style: 'destructive', onPress: () => setProfilePhoto(null) });
    opts.push({ text: 'Choose from Library', onPress: pickProfilePhoto });
    opts.push({ text: 'Cancel', style: 'cancel' });
    Alert.alert('Profile Photo', undefined, opts);
  };

  const pickReference = async () => {
    if (pickingRef) return;
    setPickingRef(true);
    if (settings.hapticsEnabled) Haptics.selectionAsync();
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'], quality: 0.5, allowsEditing: true, aspect: [1, 1],
      });
      if (!result.canceled && result.assets[0]?.uri) updateSettings({ referencePhoto: result.assets[0].uri });
    } finally { setPickingRef(false); }
  };

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: logout },
    ]);
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.6 }]}
        >
          <MaterialIcons name="arrow-back-ios" size={17} color={tokens.colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>Settings</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 52 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Profile ─────────────────────────────────────── */}
        <Animated.View entering={FadeInUp.delay(20).duration(360)} style={styles.profileCard}>
          <Pressable onPress={showPfpOptions} style={styles.avatarWrap}>
            {profilePhoto ? (
              <Image source={{ uri: profilePhoto }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarFallback}>
                <MaterialIcons name="person" size={36} color={tokens.colors.pinkMid} />
              </View>
            )}
            <View style={styles.editDot}>
              <MaterialIcons name="edit" size={10} color="#fff" />
            </View>
          </Pressable>

          <View style={styles.profileMeta}>
            {isLoggedIn ? (
              <Text style={styles.profileEmail}>{user?.email ?? 'your@email.com'}</Text>
            ) : (
              <Pressable onPress={() => router.push('/(onboarding)/create-account')}>
                <Text style={styles.signInLink}>Sign in to save your progress →</Text>
              </Pressable>
            )}
            {isPro ? (
              <View style={styles.proBadge}><Text style={styles.proBadgeText}>✦ PRO</Text></View>
            ) : (
              <Text style={styles.freeLabel}>Free plan</Text>
            )}
          </View>
        </Animated.View>

        {/* ── App preferences ─────────────────────────────── */}
        <Animated.View entering={FadeInUp.delay(120).duration(360)} style={styles.section}>
          <Text style={styles.sectionLabel}>App</Text>
          <View style={styles.card}>
            <SettingRow icon="vibration" iconBg="rgba(232,53,88,0.10)" label="Haptics" sublabel="Vibration on interactions">
              <Toggle value={settings.hapticsEnabled} onValueChange={() => toggleSetting('hapticsEnabled')} />
            </SettingRow>
            <SettingRow icon="flip-camera-ios" iconBg="rgba(232,53,88,0.08)" label="Mirror front camera" sublabel="Flip selfies horizontally">
              <Toggle value={settings.mirrorPhotos} onValueChange={() => toggleSetting('mirrorPhotos')} />
            </SettingRow>
            <SettingRow icon="notifications" iconBg={tokens.colors.cream} iconColor={tokens.colors.gold} label="Notifications" sublabel="Tips & scan reminders" last>
              <Toggle value={settings.notificationsEnabled} onValueChange={() => toggleSetting('notificationsEnabled')} />
            </SettingRow>
          </View>
        </Animated.View>

        {/* ── Reference look ──────────────────────────────── */}
        <Animated.View entering={FadeInUp.delay(160).duration(360)} style={styles.section}>
          <Text style={styles.sectionLabel}>Reference Look</Text>
          <View style={styles.card}>
            {settings.referencePhoto ? (
              <>
                <Pressable onPress={pickReference}>
                  <Image source={{ uri: settings.referencePhoto }} style={styles.refImg} />
                </Pressable>
                <View style={styles.refRow}>
                  <Pressable style={styles.refBtn} onPress={pickReference}>
                    <Text style={styles.refBtnText}>Change</Text>
                  </Pressable>
                  <View style={styles.refSep} />
                  <Pressable style={styles.refBtn} onPress={() => updateSettings({ referencePhoto: null })}>
                    <Text style={[styles.refBtnText, { color: '#C0392B' }]}>Remove</Text>
                  </Pressable>
                </View>
              </>
            ) : (
              <Pressable style={styles.refEmpty} onPress={pickReference}>
                <View style={styles.refEmptyIcon}>
                  <MaterialIcons name="add-photo-alternate" size={22} color={ROSE} />
                </View>
                <Text style={styles.refEmptyTitle}>Add an inspo look</Text>
                <Text style={styles.refEmptySub}>Compare your makeup against a target style</Text>
              </Pressable>
            )}
          </View>
        </Animated.View>

        {/* ── Subscription ────────────────────────────────── */}
        <Animated.View entering={FadeInUp.delay(200).duration(360)} style={styles.section}>
          <Text style={styles.sectionLabel}>Subscription</Text>
          <View style={styles.card}>
            <SettingRow icon="star" iconBg="#FFF5E0" iconColor={tokens.colors.gold} label="Current plan" last>
              <Text style={[styles.planValue, isPro && { color: tokens.colors.gold, fontWeight: '700' }]}>
                {isPro ? '✦ Pro' : 'Free'}
              </Text>
            </SettingRow>
          </View>

          {!isPro && (
            <UpgradeBanner
              onPress={() => {
                if (settings.hapticsEnabled) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                router.push('/(main)/paywall' as never);
              }}
            />
          )}
        </Animated.View>

        {/* ── Account ─────────────────────────────────────── */}
        {isLoggedIn && (
          <Animated.View entering={FadeInUp.delay(240).duration(360)} style={styles.section}>
            <Text style={styles.sectionLabel}>Account</Text>
            <View style={styles.card}>
              <Pressable
                style={({ pressed }) => [styles.row, pressed && { backgroundColor: 'rgba(192,57,43,0.04)' }]}
                onPress={handleSignOut}
              >
                <View style={[styles.iconBadge, { backgroundColor: 'rgba(192,57,43,0.10)' }]}>
                  <MaterialIcons name="logout" size={17} color="#C0392B" />
                </View>
                <View style={styles.rowText}>
                  <Text style={[styles.rowLabel, { color: '#C0392B' }]}>Sign Out</Text>
                </View>
                <MaterialIcons name="arrow-forward-ios" size={12} color="rgba(192,57,43,0.4)" />
              </Pressable>
            </View>
          </Animated.View>
        )}

        <Text style={styles.versionText}>ReMake v1.0.0</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: tokens.colors.beige },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingVertical: 12,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: tokens.colors.white,
    borderWidth: 1, borderColor: tokens.colors.border,
    justifyContent: 'center', alignItems: 'center',
    paddingLeft: 3,
  },
  headerTitle: { fontFamily: tokens.fonts.serif, fontSize: 20, color: tokens.colors.text },

  scroll: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 4 },

  section: { marginTop: 24 },
  sectionLabel: {
    fontFamily: tokens.fonts.serif, fontSize: 13,
    color: ROSE, marginBottom: 9, marginLeft: 2,
  },

  card: {
    backgroundColor: tokens.colors.white,
    borderRadius: 18, overflow: 'hidden',
    borderWidth: 1, borderColor: tokens.colors.border,
  },

  row: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 13, paddingHorizontal: 16,
    gap: 13, minHeight: 58,
  },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: tokens.colors.border },
  rowText: { flex: 1 },
  rowLabel: {
    fontFamily: tokens.fonts.regular, fontSize: 15, fontWeight: '500',
    color: tokens.colors.text,
  },
  rowSub: { fontFamily: tokens.fonts.regular, fontSize: 12, color: tokens.colors.gray, marginTop: 2 },

  iconBadge: { width: 34, height: 34, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },

  toggle: {
    width: 48, height: 28, borderRadius: 14,
    backgroundColor: tokens.colors.border, padding: 2, justifyContent: 'center',
  },
  toggleOn: { backgroundColor: ROSE },
  toggleThumb: {
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: '#fff',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.15, shadowRadius: 2,
  },
  toggleThumbOn: { alignSelf: 'flex-end' },

  // Profile
  profileCard: {
    backgroundColor: tokens.colors.white,
    borderRadius: 20, borderWidth: 1, borderColor: tokens.colors.border,
    paddingVertical: 24, paddingHorizontal: 20,
    alignItems: 'center', gap: 10,
  },
  avatarWrap: { position: 'relative' },
  avatar: { width: 76, height: 76, borderRadius: 38, borderWidth: 2, borderColor: tokens.colors.goldSoft },
  avatarFallback: {
    width: 76, height: 76, borderRadius: 38,
    backgroundColor: tokens.colors.blush, borderWidth: 2, borderColor: tokens.colors.border,
    justifyContent: 'center', alignItems: 'center',
  },
  editDot: {
    position: 'absolute', bottom: 0, right: -2,
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: ROSE, borderWidth: 2, borderColor: '#fff',
    justifyContent: 'center', alignItems: 'center',
  },
  profileMeta: { alignItems: 'center', gap: 6 },
  profileEmail: { fontFamily: tokens.fonts.regular, fontSize: 14, color: tokens.colors.gray },
  signInLink: { fontFamily: tokens.fonts.regular, fontSize: 14, color: ROSE },
  proBadge: {
    paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20,
    backgroundColor: '#FFF5E0', borderWidth: 1, borderColor: tokens.colors.goldSoft,
  },
  proBadgeText: {
    fontFamily: tokens.fonts.regular, fontSize: 11, fontWeight: '700',
    letterSpacing: 1.2, color: tokens.colors.gold,
  },
  freeLabel: { fontFamily: tokens.fonts.regular, fontSize: 12, color: tokens.colors.grayLight },

  // Upgrade banner
  bannerWrap: {
    marginTop: 12,
    borderRadius: 16, overflow: 'hidden',
    borderWidth: 1, borderColor: 'rgba(232,53,88,0.18)',
    shadowColor: ROSE,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 12,
  },
  banner: {
    paddingVertical: 20, paddingHorizontal: 18,
    gap: 6, overflow: 'hidden',
  },
  bannerEyebrow: {
    fontFamily: tokens.fonts.regular, fontSize: 10, fontWeight: '700',
    letterSpacing: 1.8, textTransform: 'uppercase',
    color: ROSE,
  },
  bannerHeadline: {
    fontFamily: tokens.fonts.serif, fontSize: 20,
    color: tokens.colors.text, lineHeight: 26,
  },
  bannerSub: {
    fontFamily: tokens.fonts.regular, fontSize: 12,
    color: tokens.colors.gray, lineHeight: 18,
    marginBottom: 6,
  },
  shimmerStrip: {
    position: 'absolute', top: -40, bottom: -40,
    width: 70,
    zIndex: 1,
  },
  bannerBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    backgroundColor: ROSE, borderRadius: 12,
    paddingVertical: 13, zIndex: 2,
    shadowColor: ROSE,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  bannerBtnText: {
    fontFamily: tokens.fonts.regular, fontSize: 14, fontWeight: '700',
    color: '#fff',
  },

  // Plan value
  planValue: { fontFamily: tokens.fonts.regular, fontSize: 13, fontWeight: '500', color: tokens.colors.gray },

  // Reference photo
  refImg: { width: '100%', height: 165 },
  refRow: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: tokens.colors.border },
  refBtn: { flex: 1, paddingVertical: 13, alignItems: 'center' },
  refSep: { width: 1, backgroundColor: tokens.colors.border },
  refBtnText: { fontFamily: tokens.fonts.regular, fontSize: 14, fontWeight: '500', color: ROSE },
  refEmpty: { alignItems: 'center', paddingVertical: 28, paddingHorizontal: 24, gap: 7 },
  refEmptyIcon: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: 'rgba(232,53,88,0.09)',
    justifyContent: 'center', alignItems: 'center', marginBottom: 4,
  },
  refEmptyTitle: { fontFamily: tokens.fonts.regular, fontSize: 15, fontWeight: '500', color: tokens.colors.text },
  refEmptySub: {
    fontFamily: tokens.fonts.regular, fontSize: 13, color: tokens.colors.gray,
    textAlign: 'center', lineHeight: 19,
  },

  versionText: {
    fontFamily: tokens.fonts.regular, fontSize: 11, color: tokens.colors.grayLight,
    textAlign: 'center', marginTop: 30,
  },
});
