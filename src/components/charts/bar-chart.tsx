import { View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Point = { label: string; value: number };

export function BarChart({
  data,
  height = 140,
  unit = '',
  highlightMax = true,
}: {
  data: Point[];
  height?: number;
  unit?: string;
  highlightMax?: boolean;
}) {
  const theme = useTheme();
  const max = Math.max(...data.map((d) => d.value));

  // Place réservée en haut (étiquette de valeur) et en bas (jour) pour que la
  // barre la plus haute + ses libellés tiennent dans `height` sans déborder.
  const LABELS_SPACE = 48;

  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', height, gap: Spacing.two }}>
      {data.map((d) => {
        const isMax = highlightMax && d.value === max;
        const barHeight = Math.max(8, (d.value / max) * (height - LABELS_SPACE));
        return (
          <View key={d.label} style={{ flex: 1, alignItems: 'center', gap: Spacing.two }}>
            {isMax ? (
              <ThemedText type="caption" style={{ color: theme.primary, fontWeight: '700' }}>
                {d.value}
                {unit}
              </ThemedText>
            ) : null}
            <View
              style={{
                width: '70%',
                height: barHeight,
                borderRadius: Radius.sm,
                borderCurve: 'continuous',
                backgroundColor: isMax ? theme.primary : theme.primarySoft,
              }}
            />
            <ThemedText type="caption" style={{ color: theme.textSecondary }}>
              {d.label}
            </ThemedText>
          </View>
        );
      })}
    </View>
  );
}
