import { Fragment } from 'react';
import { View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';

export interface EnergyChartPoint {
  label: string;
  wh: number;
  /** Barre de prévision (rendue en teinte translucide + séparateur). */
  predicted?: boolean;
}

/**
 * Graphe en barres sans dépendance native (historique + prévision).
 * Les barres "prévision" sont rendues dans une teinte translucide, avec un
 * séparateur vertical marquant la frontière historique / prévision.
 */
export function EnergyChart({ data, height = 150 }: { data: EnergyChartPoint[]; height?: number }) {
  const theme = useTheme();

  if (data.length === 0) {
    return (
      <View style={{ height, alignItems: 'center', justifyContent: 'center' }}>
        <ThemedText type="small" style={{ color: theme.textSecondary }}>
          Aucune donnée
        </ThemedText>
      </View>
    );
  }

  const max = Math.max(1, ...data.map((d) => d.wh));
  const gap = data.length > 30 ? 1 : 2;

  return (
    <View style={{ height, flexDirection: 'row', alignItems: 'flex-end' }}>
      {data.map((d, i) => {
        const barH = Math.max(3, (d.wh / max) * (height - 4));
        const isFirstPred = d.predicted && !data[i - 1]?.predicted;
        return (
          <Fragment key={i}>
            {isFirstPred ? (
              <View
                style={{
                  width: 1,
                  height: '100%',
                  backgroundColor: theme.border,
                  marginHorizontal: 3,
                }}
              />
            ) : null}
            <View style={{ flex: 1, alignItems: 'center', paddingHorizontal: gap / 2 }}>
              <View
                style={{
                  width: '100%',
                  height: barH,
                  borderRadius: 3,
                  backgroundColor: d.predicted ? theme.accent : theme.primary,
                  opacity: d.predicted ? 0.45 : 1,
                }}
              />
            </View>
          </Fragment>
        );
      })}
    </View>
  );
}
