import { View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Icon } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import type { Alert } from '@/data/fake-data';
import { useTheme } from '@/hooks/use-theme';

export function severityColor(severity: Alert['severity'], theme: ReturnType<typeof useTheme>) {
  if (severity === 'CRITICAL') return theme.danger;
  if (severity === 'WARNING') return theme.warning;
  return theme.info;
}

export function AlertItem({ alert }: { alert: Alert }) {
  const theme = useTheme();
  const color = severityColor(alert.severity, theme);

  return (
    <View
      style={{
        flexDirection: 'row',
        gap: Spacing.three,
        alignItems: 'center',
        backgroundColor: theme.card,
        borderRadius: Radius.lg,
        borderCurve: 'continuous',
        padding: Spacing.four,
        opacity: alert.resolved ? 0.55 : 1,
        boxShadow: '0 6px 20px rgba(15, 26, 20, 0.06)',
      }}>
      <View
        style={{
          width: 46,
          height: 46,
          borderRadius: Radius.md,
          borderCurve: 'continuous',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: color + '1F',
        }}>
        <Icon name={alert.icon} size={24} color={color} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two }}>
          <ThemedText type="defaultBold" numberOfLines={1} style={{ flexShrink: 1 }}>
            {alert.title}
          </ThemedText>
          {alert.resolved ? (
            <Icon name="check-circle" size={16} color={theme.success} />
          ) : null}
        </View>
        <ThemedText type="caption" style={{ color: theme.textSecondary }} numberOfLines={1}>
          {alert.zone} · {alert.time}
        </ThemedText>
      </View>
    </View>
  );
}
