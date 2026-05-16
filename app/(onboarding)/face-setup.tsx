import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { tokens } from '@/components/theme';
import { GlassButton } from '@/components/glass-button';
import { OnboardingPagination } from '@/components/onboarding-pagination';
import { FaceCorners } from '@/components/face-corners';
import * as Haptics from 'expo-haptics';

export default function FaceSetupScreen() {
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();

  useEffect(() => {
    if (!permission?.granted) requestPermission();
  }, []);

  return (
    <View style={styles.container}>
      <Animated.View entering={FadeInUp.delay(100).duration(600)} style={styles.header}>
        <Text style={styles.tag}>Your Mirror</Text>
        <Text style={styles.title}>Frame your face</Text>
        <Text style={styles.sub}>Center your face within the guide. Good lighting, eyes forward.</Text>
      </Animated.View>

      <Animated.View entering={FadeInUp.delay(300).duration(700)} style={styles.viewfinder}>
        <View style={styles.cameraPreview}>
          {permission?.granted ? (
            <CameraView style={StyleSheet.absoluteFill} facing="front" mode="picture" />
          ) : null}
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <View style={styles.cornersWrap}>
              <FaceCorners size={200} />
            </View>
          </View>
        </View>
        <Text style={styles.hint}>Align your face</Text>
      </Animated.View>

      <Animated.View entering={FadeInUp.delay(550).duration(600)} style={styles.bottom}>
        <GlassButton
          title="Got It"
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            router.push('/(onboarding)/free-scan');
          }}
          variant="primary"
          style={styles.cta}
        />
        <Text style={styles.privacy}>Your photos are never stored on our servers.</Text>
        <OnboardingPagination total={10} current={4} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: tokens.colors.darkBg, paddingHorizontal: 28, paddingTop: 60, paddingBottom: 50 },
  header: { alignItems: 'center', marginBottom: 36 },
  tag: { fontFamily: tokens.fonts.regular, fontSize: 11, letterSpacing: 0.16, textTransform: 'uppercase', color: tokens.colors.grayLight, fontWeight: '500', marginBottom: 20 },
  title: { fontFamily: tokens.fonts.serif, fontSize: 28, fontWeight: '400', color: tokens.colors.white, textAlign: 'center', marginBottom: 12 },
  sub: { fontFamily: tokens.fonts.regular, fontSize: 14, fontWeight: '300', color: tokens.colors.grayLight, textAlign: 'center', maxWidth: 260 },
  viewfinder: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  cameraPreview: {
    width: 280, height: 360,
    backgroundColor: tokens.colors.darkBgLight,
    borderRadius: 24,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(232,160,170,0.15)',
  },
  cornersWrap: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  hint: { fontFamily: tokens.fonts.regular, fontSize: 11, letterSpacing: 0.6, color: 'rgba(232,160,170,0.35)', textTransform: 'uppercase', fontWeight: '500', marginTop: 16 },
  bottom: { alignItems: 'center', gap: 12 },
  cta: { width: '100%' },
  privacy: { fontFamily: tokens.fonts.regular, fontSize: 11, color: 'rgba(255,255,255,0.25)', textAlign: 'center' },
});
