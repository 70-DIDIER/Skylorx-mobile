import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Icon, type IconName } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function ScreenHeader({
  title,
  subtitle,
  actionIcon,
  onAction,
}: {
  title: string;
  subtitle?: string;
  actionIcon?: IconName;
  onAction?: () => void;
}) {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const btn = {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    borderCurve: 'continuous' as const,
    backgroundColor: theme.card,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    boxShadow: '0 6px 16px rgba(15, 26, 20, 0.06)',
  };

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.three,
        paddingHorizontal: Spacing.four,
        paddingTop: insets.top + Spacing.three,
        paddingBottom: Spacing.three,
      }}>
      <Pressable onPress={() => router.back()} style={btn} hitSlop={6}>
        <Icon name="chevron-left" size={26} color={theme.text} />
      </Pressable>
      <View style={{ flex: 1, alignItems: 'center' }}>
        <ThemedText type="h3" numberOfLines={1}>
          {title}
        </ThemedText>
        {subtitle ? (
          <ThemedText type="caption" style={{ color: theme.textSecondary }}>
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
      {actionIcon ? (
        <Pressable onPress={onAction} style={btn} hitSlop={6}>
          <Icon name={actionIcon} size={22} color={theme.text} />
        </Pressable>
      ) : (
        <View style={{ width: 44 }} />
      )}
    </View>
  );
}
