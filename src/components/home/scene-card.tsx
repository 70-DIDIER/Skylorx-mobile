import * as Haptics from 'expo-haptics';
import { Platform, Pressable, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Icon } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import type { Scene } from '@/data/fake-data';
import { useTheme } from '@/hooks/use-theme';
import { useHome } from '@/store/home-store';

export function SceneCard({ scene }: { scene: Scene }) {
  const theme = useTheme();
  const { activateScene } = useHome();

  return (
    <Pressable
      onPress={() => {
        if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        activateScene(scene.id);
      }}
      style={{
        width: 130,
        backgroundColor: scene.active ? scene.color : theme.card,
        borderRadius: Radius.lg,
        borderCurve: 'continuous',
        padding: Spacing.four,
        gap: Spacing.three,
        boxShadow: scene.active
          ? `0 10px 24px ${scene.color}55`
          : '0 6px 20px rgba(15, 26, 20, 0.06)',
      }}>
      <View
        style={{
          width: 42,
          height: 42,
          borderRadius: Radius.md,
          borderCurve: 'continuous',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: scene.active ? 'rgba(255,255,255,0.22)' : scene.color + '22',
        }}>
        <Icon name={scene.icon} size={22} color={scene.active ? '#fff' : scene.color} />
      </View>
      <View style={{ gap: 2 }}>
        <ThemedText type="defaultBold" style={{ color: scene.active ? '#fff' : theme.text }}>
          {scene.name}
        </ThemedText>
        <ThemedText
          type="caption"
          numberOfLines={2}
          style={{ color: scene.active ? 'rgba(255,255,255,0.85)' : theme.textSecondary }}>
          {scene.description}
        </ThemedText>
      </View>
    </Pressable>
  );
}
