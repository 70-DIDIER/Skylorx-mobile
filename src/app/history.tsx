import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';

import { TrendChart } from '@/components/charts/trend-chart';
import { ThemedText } from '@/components/themed-text';
import { Icon, type IconName } from '@/components/ui/icon';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { api, type ApiSensorReading } from '@/lib/api';

// ── Seuils par défaut (coloration) ────────────────────────────────────────
const TEMP_MAX = 35;
const GAS_MAX = 800;

// ── Configuration capteurs ────────────────────────────────────────────────
type SensorKey = 'temperature' | 'humidity' | 'gas' | 'light';

const SENSORS: { key: SensorKey; label: string; color: string; icon: IconName; unit: string; fmt: (v: number) => string }[] = [
  { key: 'temperature', label: 'Température', color: '#E0A106', icon: 'thermometer', unit: '°C', fmt: (v) => `${v.toFixed(1)}°C` },
  { key: 'humidity', label: 'Humidité', color: '#2563EB', icon: 'water-percent', unit: '%', fmt: (v) => `${v.toFixed(0)}%` },
  { key: 'gas', label: 'Gaz', color: '#DC2626', icon: 'gas-cylinder', unit: 'ppm', fmt: (v) => `${Math.round(v)} ppm` },
  { key: 'light', label: 'Lumière', color: '#7C3AED', icon: 'white-balance-sunny', unit: 'lux', fmt: (v) => `${Math.round(v)} lux` },
];

const RANGES: { key: string; label: string; ms: number }[] = [
  { key: '24h', label: '24 h', ms: 86_400_000 },
  { key: '7j', label: '7 jours', ms: 7 * 86_400_000 },
  { key: '30j', label: '30 jours', ms: 30 * 86_400_000 },
];

interface HistoryEntry {
  timestamp: string;
  temperature: number;
  humidity: number;
  gas: number;
  motion: boolean;
  light: number;
}

function normalize(r: ApiSensorReading): HistoryEntry {
  const raw = r as unknown as Record<string, unknown>;
  return {
    timestamp: (raw.recorded_at ?? raw.timestamp ?? '') as string,
    temperature: (raw.temperature as number) ?? 0,
    humidity: (raw.humidity as number) ?? 0,
    gas: (raw.gas_ppm as number) ?? (raw.gas as number) ?? 0,
    motion: (raw.motion as boolean) ?? false,
    light: (raw.light_lux as number) ?? (raw.light as number) ?? 0,
  };
}

function unwrap(res: { readings?: ApiSensorReading[] } | ApiSensorReading[]): ApiSensorReading[] {
  if (Array.isArray(res)) return res;
  return res.readings ?? [];
}

/** Réduit une série à ~n points en moyennant les paquets. */
function downsample(values: number[], n = 40): number[] {
  if (values.length <= n) return values;
  const bucket = Math.ceil(values.length / n);
  const out: number[] = [];
  for (let i = 0; i < values.length; i += bucket) {
    const slice = values.slice(i, i + bucket);
    out.push(slice.reduce((a, b) => a + b, 0) / slice.length);
  }
  return out;
}

function stat(values: number[]) {
  if (values.length === 0) return { min: 0, avg: 0, max: 0 };
  return {
    min: Math.min(...values),
    max: Math.max(...values),
    avg: values.reduce((a, b) => a + b, 0) / values.length,
  };
}

function fmtTs(iso: string, spansDays: boolean): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const time = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  if (spansDays) return `${d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })} ${time}`;
  return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export default function HistoryScreen() {
  const theme = useTheme();

  const [rangeKey, setRangeKey] = useState('24h');
  const [sensor, setSensor] = useState<SensorKey>('temperature');
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const range = RANGES.find((r) => r.key === rangeKey) ?? RANGES[0];
  const spansDays = range.ms > 86_400_000;

  const load = useCallback(async (ms: number) => {
    setLoading(true);
    setError('');
    const to = new Date();
    const from = new Date(Date.now() - ms);
    const hours = ms / 3_600_000;
    const limit = Math.min(500, Math.max(50, Math.ceil(hours * 6)));
    try {
      const res = await api.getSensorHistory(from.toISOString(), to.toISOString(), limit);
      const list = unwrap(res).map(normalize).filter((e) => e.timestamp);
      // Tri chronologique croissant (pour le graphe).
      list.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
      setHistory(list);
    } catch {
      setHistory([]);
      setError('Erreur lors du chargement des données.');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load(range.ms);
  }, [load, range.ms]);

  const stats = useMemo(() => {
    return {
      temperature: stat(history.map((h) => h.temperature)),
      humidity: stat(history.map((h) => h.humidity)),
      gas: stat(history.map((h) => h.gas)),
      light: stat(history.map((h) => h.light)),
      motion: history.filter((h) => h.motion).length,
      total: history.length,
    };
  }, [history]);

  const activeSensor = SENSORS.find((s) => s.key === sensor)!;
  const chartValues = useMemo(
    () => downsample(history.map((h) => h[sensor])),
    [history, sensor],
  );
  const activeStat = stats[sensor];

  const tableRows = useMemo(() => [...history].reverse().slice(0, 40), [history]);

  const cell = { paddingHorizontal: Spacing.three, paddingVertical: Spacing.two };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <ScreenHeader
        title="Historique"
        subtitle={stats.total > 0 ? `${stats.total} mesures` : 'Capteurs'}
      />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: Spacing.four, gap: Spacing.five, paddingBottom: Spacing.seven }}>
        {/* Plage de dates */}
        <View style={{ flexDirection: 'row', gap: Spacing.two }}>
          {RANGES.map((r) => {
            const active = r.key === rangeKey;
            return (
              <Pressable
                key={r.key}
                onPress={() => setRangeKey(r.key)}
                style={{
                  flex: 1,
                  alignItems: 'center',
                  paddingVertical: Spacing.three,
                  borderRadius: Radius.md,
                  borderCurve: 'continuous',
                  backgroundColor: active ? theme.primary : theme.card,
                  boxShadow: active ? 'none' : '0 4px 14px rgba(15, 26, 20, 0.05)',
                }}>
                <ThemedText type="small" style={{ color: active ? '#fff' : theme.textSecondary, fontWeight: active ? '700' : '500' }}>
                  {r.label}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>

        {error ? (
          <View style={{ backgroundColor: 'rgba(239,68,68,0.12)', borderRadius: Radius.sm, padding: Spacing.three }}>
            <ThemedText type="small" style={{ color: theme.danger }}>
              {error}
            </ThemedText>
          </View>
        ) : null}

        {loading ? (
          <View style={{ paddingVertical: Spacing.seven, alignItems: 'center' }}>
            <ActivityIndicator size="large" color={theme.primary} />
          </View>
        ) : history.length === 0 ? (
          <View style={{ alignItems: 'center', gap: Spacing.three, paddingVertical: Spacing.seven }}>
            <Icon name="chart-line" size={44} color={theme.textSecondary} />
            <ThemedText type="small" style={{ color: theme.textSecondary }}>
              Aucune donnée sur la période sélectionnée.
            </ThemedText>
          </View>
        ) : (
          <>
            {/* Statistiques */}
            <View style={{ gap: Spacing.three }}>
              <ThemedText type="defaultBold">Statistiques</ThemedText>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three }}>
                {SENSORS.map((s) => {
                  const st = stats[s.key];
                  const warn =
                    (s.key === 'temperature' && st.max > TEMP_MAX) || (s.key === 'gas' && st.max > GAS_MAX);
                  return (
                    <View
                      key={s.key}
                      style={{
                        flexBasis: '47%',
                        flexGrow: 1,
                        backgroundColor: theme.card,
                        borderRadius: Radius.lg,
                        borderCurve: 'continuous',
                        padding: Spacing.four,
                        gap: Spacing.three,
                        boxShadow: '0 6px 20px rgba(15, 26, 20, 0.06)',
                      }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Icon name={s.icon} size={15} color={s.color} />
                        <ThemedText type="caption" style={{ color: theme.textSecondary, fontWeight: '700' }}>
                          {s.label}
                        </ThemedText>
                      </View>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                        <View style={{ alignItems: 'center', flex: 1 }}>
                          <ThemedText type="caption" style={{ color: theme.textSecondary }}>Min</ThemedText>
                          <ThemedText type="small" style={{ color: theme.info, fontWeight: '700' }}>{s.fmt(st.min)}</ThemedText>
                        </View>
                        <View style={{ alignItems: 'center', flex: 1 }}>
                          <ThemedText type="caption" style={{ color: theme.textSecondary }}>Moy</ThemedText>
                          <ThemedText type="small" style={{ color: s.color, fontWeight: '700' }}>{s.fmt(st.avg)}</ThemedText>
                        </View>
                        <View style={{ alignItems: 'center', flex: 1 }}>
                          <ThemedText type="caption" style={{ color: theme.textSecondary }}>Max</ThemedText>
                          <ThemedText type="small" style={{ color: warn ? theme.danger : theme.text, fontWeight: '700' }}>{s.fmt(st.max)}</ThemedText>
                        </View>
                      </View>
                    </View>
                  );
                })}
                {/* Mouvement */}
                <View
                  style={{
                    flexBasis: '47%',
                    flexGrow: 1,
                    backgroundColor: theme.card,
                    borderRadius: Radius.lg,
                    borderCurve: 'continuous',
                    padding: Spacing.four,
                    gap: Spacing.three,
                    boxShadow: '0 6px 20px rgba(15, 26, 20, 0.06)',
                  }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Icon name="motion-sensor" size={15} color={theme.warning} />
                    <ThemedText type="caption" style={{ color: theme.textSecondary, fontWeight: '700' }}>
                      Mouvement
                    </ThemedText>
                  </View>
                  <View style={{ alignItems: 'center' }}>
                    <ThemedText type="h2" style={{ color: stats.motion > 0 ? theme.warning : theme.textSecondary }}>
                      {stats.motion}
                    </ThemedText>
                    <ThemedText type="caption" style={{ color: theme.textSecondary }}>
                      détection{stats.motion !== 1 ? 's' : ''}
                    </ThemedText>
                  </View>
                </View>
              </View>
            </View>

            {/* Graphe */}
            <View style={{ gap: Spacing.three }}>
              <ThemedText type="defaultBold">Tendance</ThemedText>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Spacing.two }}>
                {SENSORS.map((s) => {
                  const active = s.key === sensor;
                  return (
                    <Pressable
                      key={s.key}
                      onPress={() => setSensor(s.key)}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 6,
                        paddingHorizontal: Spacing.three,
                        paddingVertical: Spacing.two,
                        borderRadius: Radius.pill,
                        backgroundColor: active ? s.color : theme.card,
                        boxShadow: active ? 'none' : '0 4px 14px rgba(15, 26, 20, 0.05)',
                      }}>
                      <Icon name={s.icon} size={14} color={active ? '#fff' : s.color} />
                      <ThemedText type="caption" style={{ color: active ? '#fff' : theme.textSecondary, fontWeight: '600' }}>
                        {s.label}
                      </ThemedText>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <View
                style={{
                  backgroundColor: theme.card,
                  borderRadius: Radius.lg,
                  borderCurve: 'continuous',
                  padding: Spacing.four,
                  gap: Spacing.three,
                  boxShadow: '0 6px 20px rgba(15, 26, 20, 0.06)',
                }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <ThemedText type="caption" style={{ color: theme.textSecondary }}>
                    Min {activeSensor.fmt(activeStat.min)}
                  </ThemedText>
                  <ThemedText type="caption" style={{ color: activeSensor.color, fontWeight: '700' }}>
                    Moy {activeSensor.fmt(activeStat.avg)}
                  </ThemedText>
                  <ThemedText type="caption" style={{ color: theme.textSecondary }}>
                    Max {activeSensor.fmt(activeStat.max)}
                  </ThemedText>
                </View>
                <TrendChart values={chartValues} color={activeSensor.color} unit={activeSensor.unit} />
              </View>
            </View>

            {/* Tableau des mesures récentes */}
            <View style={{ gap: Spacing.three }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <ThemedText type="defaultBold">Mesures récentes</ThemedText>
                <ThemedText type="caption" style={{ color: theme.textSecondary }}>
                  {tableRows.length} / {stats.total}
                </ThemedText>
              </View>
              <View
                style={{
                  backgroundColor: theme.card,
                  borderRadius: Radius.lg,
                  borderCurve: 'continuous',
                  overflow: 'hidden',
                  boxShadow: '0 6px 20px rgba(15, 26, 20, 0.06)',
                }}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View>
                    {/* En-tête */}
                    <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderColor: theme.border }}>
                      {[
                        { t: 'Horodatage', w: 130 },
                        { t: 'Temp.', w: 70 },
                        { t: 'Hum.', w: 60 },
                        { t: 'Gaz', w: 80 },
                        { t: 'Mouv.', w: 60 },
                        { t: 'Lum.', w: 80 },
                      ].map((h) => (
                        <View key={h.t} style={{ ...cell, width: h.w }}>
                          <ThemedText type="caption" style={{ color: theme.textSecondary, fontWeight: '700' }}>
                            {h.t}
                          </ThemedText>
                        </View>
                      ))}
                    </View>
                    {/* Lignes */}
                    {tableRows.map((row, i) => (
                      <View
                        key={i}
                        style={{
                          flexDirection: 'row',
                          borderBottomWidth: i === tableRows.length - 1 ? 0 : 1,
                          borderColor: theme.border,
                        }}>
                        <View style={{ ...cell, width: 130 }}>
                          <ThemedText type="caption" style={{ color: theme.textSecondary }}>
                            {fmtTs(row.timestamp, spansDays)}
                          </ThemedText>
                        </View>
                        <View style={{ ...cell, width: 70 }}>
                          <ThemedText
                            type="caption"
                            style={{ color: row.temperature > TEMP_MAX ? theme.danger : row.temperature > 25 ? theme.warning : theme.success, fontWeight: '600' }}>
                            {row.temperature.toFixed(1)}°C
                          </ThemedText>
                        </View>
                        <View style={{ ...cell, width: 60 }}>
                          <ThemedText type="caption" style={{ color: theme.info }}>{row.humidity.toFixed(0)}%</ThemedText>
                        </View>
                        <View style={{ ...cell, width: 80 }}>
                          <ThemedText type="caption" style={{ color: row.gas > GAS_MAX ? theme.danger : theme.text }}>
                            {Math.round(row.gas)} ppm
                          </ThemedText>
                        </View>
                        <View style={{ ...cell, width: 60 }}>
                          <ThemedText type="caption" style={{ color: row.motion ? theme.warning : theme.textSecondary }}>
                            {row.motion ? 'Oui' : 'Non'}
                          </ThemedText>
                        </View>
                        <View style={{ ...cell, width: 80 }}>
                          <ThemedText type="caption" style={{ color: '#7C3AED' }}>{Math.round(row.light)} lux</ThemedText>
                        </View>
                      </View>
                    ))}
                  </View>
                </ScrollView>
              </View>
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}
