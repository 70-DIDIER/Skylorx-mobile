import { View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';

/**
 * Mini-graphe de tendance sans dépendance native (colonnes).
 * Les valeurs sont mises à l'échelle entre min et max de la série pour
 * rendre la variation lisible même sur de faibles amplitudes.
 */
export function TrendChart({
  values,
  color,
  height = 160,
  unit = '',
}: {
  values: number[];
  color: string;
  height?: number;
  unit?: string;
}) {
  const theme = useTheme();

  if (values.length === 0) {
    return (
      <View style={{ height, alignItems: 'center', justifyContent: 'center' }}>
        <ThemedText type="small" style={{ color: theme.textSecondary }}>
          Aucune donnée
        </ThemedText>
      </View>
    );
  }

  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const chartH = height - 4;

  return (
    <View style={{ height, flexDirection: 'row', alignItems: 'flex-end', gap: 2 }}>
      {values.map((v, i) => {
        const barH = 4 + ((v - min) / span) * (chartH - 4);
        return (
          <View
            key={i}
            style={{
              flex: 1,
              height: barH,
              backgroundColor: color,
              opacity: 0.35 + 0.6 * ((v - min) / span),
              borderTopLeftRadius: 3,
              borderTopRightRadius: 3,
            }}
          />
        );
      })}
    </View>
  );
}
