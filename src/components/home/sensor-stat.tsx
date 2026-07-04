import { View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { Icon, type IconName } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function SensorStat({
  icon,
  label,
  value,
  unit,
  tint,
}: {
  icon: IconName;
  label: string;
  value: string | number;
  unit?: string;
  tint: string;
}) {
  const theme = useTheme();
  return (
    <Card style={{ flex: 1, gap: Spacing.three, minWidth: 150 }}>
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: Radius.md,
          borderCurve: 'continuous',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: tint + '22',
        }}>
        <Icon name={icon} size={22} color={tint} />
      </View>
      <View>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 3 }}>
          <ThemedText type="h2">{value}</ThemedText>
          {unit ? (
            <ThemedText type="small" style={{ color: theme.textSecondary, marginBottom: 4 }}>
              {unit}
            </ThemedText>
          ) : null}
        </View>
        <ThemedText type="caption" style={{ color: theme.textSecondary }}>
          {label}
        </ThemedText>
      </View>
    </Card>
  );
}
