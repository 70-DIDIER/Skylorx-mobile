import { Pressable, StyleSheet, View, type ViewProps } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type CardProps = ViewProps & {
  padded?: boolean;
  radius?: number;
};

export function Card({ style, padded = true, radius = Radius.lg, children, ...rest }: CardProps) {
  const theme = useTheme();
  return (
    <View
      style={[
        {
          backgroundColor: theme.card,
          borderRadius: radius,
          borderCurve: 'continuous',
          padding: padded ? Spacing.four : 0,
          boxShadow: '0 6px 20px rgba(15, 26, 20, 0.06)',
        },
        style,
      ]}
      {...rest}>
      {children}
    </View>
  );
}

export function SectionHeader({
  title,
  actionLabel,
  onAction,
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const theme = useTheme();
  return (
    <View style={styles.sectionHeader}>
      <ThemedText type="defaultBold">{title}</ThemedText>
      {actionLabel ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <ThemedText type="small" style={{ color: theme.primary, fontWeight: '600' }}>
            {actionLabel}
          </ThemedText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.one,
  },
});
