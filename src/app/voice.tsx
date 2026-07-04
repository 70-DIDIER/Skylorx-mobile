import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Icon } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const SUGGESTIONS = [
  'Allume les lumières du salon',
  'Mets la maison en mode nuit',
  'Quelle est la température ?',
  'Coupe tout dans la cuisine',
];

export default function VoiceScreen() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const pulse = useSharedValue(0);

  useEffect(() => {
    pulse.value = withRepeat(withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.ease) }), -1, true);
  }, [pulse]);

  const ring = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + pulse.value * 0.4 }],
    opacity: 0.5 - pulse.value * 0.4,
  }));
  const inner = useAnimatedStyle(() => ({ transform: [{ scale: 1 + pulse.value * 0.06 }] }));

  return (
    <View style={{ flex: 1, backgroundColor: theme.background, paddingTop: insets.top + Spacing.three }}>
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: Spacing.four }}>
        <Pressable
          onPress={() => router.back()}
          style={{
            width: 44,
            height: 44,
            borderRadius: Radius.md,
            borderCurve: 'continuous',
            backgroundColor: theme.card,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Icon name="close" size={24} color={theme.text} />
        </Pressable>
      </View>

      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.four }}>
        <View style={{ width: 200, height: 200, alignItems: 'center', justifyContent: 'center' }}>
          <Animated.View
            style={[
              { position: 'absolute', width: 180, height: 180, borderRadius: 90, backgroundColor: theme.primary },
              ring,
            ]}
          />
          <Animated.View
            style={[
              {
                width: 130,
                height: 130,
                borderRadius: 65,
                backgroundColor: theme.primary,
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 14px 32px rgba(27, 122, 67, 0.45)',
              },
              inner,
            ]}>
            <Icon name="microphone" size={56} color="#fff" />
          </Animated.View>
        </View>

        <View style={{ alignItems: 'center', gap: Spacing.two }}>
          <ThemedText type="h2">Je vous écoute…</ThemedText>
          <ThemedText style={{ color: theme.textSecondary }}>Assistant skylorx</ThemedText>
        </View>
      </View>

      <View style={{ paddingHorizontal: Spacing.four, paddingBottom: insets.bottom + Spacing.five, gap: Spacing.three }}>
        <ThemedText type="caption" style={{ color: theme.textSecondary, textAlign: 'center' }}>
          Essayez de dire
        </ThemedText>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, justifyContent: 'center' }}>
          {SUGGESTIONS.map((s) => (
            <View
              key={s}
              style={{
                backgroundColor: theme.card,
                paddingHorizontal: Spacing.four,
                paddingVertical: Spacing.three,
                borderRadius: Radius.pill,
                boxShadow: '0 4px 14px rgba(15, 26, 20, 0.05)',
              }}>
              <ThemedText type="small" style={{ color: theme.text }}>
                {s}
              </ThemedText>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}
