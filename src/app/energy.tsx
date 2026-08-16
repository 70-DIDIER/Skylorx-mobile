import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Share, View } from 'react-native';

import { EnergyChart, type EnergyChartPoint } from '@/components/charts/energy-chart';
import { ThemedText } from '@/components/themed-text';
import { Card, SectionHeader } from '@/components/ui/card';
import { Icon, type IconName } from '@/components/ui/icon';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { api, type ApiEnergyDeviceBreakdown, type ApiEnergyStats } from '@/lib/api';
import { buildAdvice, buildPrediction, fmtXOF, type PredResult } from '@/lib/energy';

const RANGES: { key: string; label: string; ms: number }[] = [
  { key: 'today', label: "Aujourd'hui", ms: 0 },
  { key: '7j', label: '7 jours', ms: 7 * 86_400_000 },
  { key: '30j', label: '30 jours', ms: 30 * 86_400_000 },
  { key: '3m', label: '3 mois', ms: 90 * 86_400_000 },
];

const DEVICE_COLORS = ['#03624C', '#2563EB', '#E0A106', '#7C3AED', '#DC2626', '#0EA5A5', '#F97316', '#0891B2'];

function rangeDates(key: string): { from: Date; to: Date } {
  const to = new Date();
  if (key === 'today') {
    const from = new Date(to);
    from.setHours(0, 0, 0, 0);
    return { from, to };
  }
  const r = RANGES.find((x) => x.key === key) ?? RANGES[1];
  return { from: new Date(to.getTime() - r.ms), to };
}

function fmtBucketLabel(iso: string, trunc: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  if (trunc === 'hour') return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  if (trunc === 'month') return d.toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' });
  return d.toLocaleDateString('fr-FR', { weekday: 'short', day: '2-digit' });
}

export default function EnergyScreen() {
  const theme = useTheme();

  const [rangeKey, setRangeKey] = useState('7j');
  const [data, setData] = useState<ApiEnergyStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async (key: string) => {
    setLoading(true);
    setError('');
    const { from, to } = rangeDates(key);
    try {
      const res = await api.getEnergyStats(from.toISOString(), to.toISOString());
      setData(res);
    } catch (err) {
      setData(null);
      setError((err as Error)?.message || 'Erreur lors du chargement des données de consommation.');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load(rangeKey);
  }, [load, rangeKey]);

  const prediction = useMemo<PredResult | null>(() => {
    if (!data || data.trunc === 'month' || data.timeline.length < 3) return null;
    return buildPrediction(data.timeline, data.trunc);
  }, [data]);

  const advice = useMemo(() => (prediction && data ? buildAdvice(prediction, data.timeline) : []), [prediction, data]);

  const chartData = useMemo<EnergyChartPoint[]>(() => {
    if (!data) return [];
    const hist: EnergyChartPoint[] = data.timeline.map((b) => ({
      label: fmtBucketLabel(b.period_start, data.trunc),
      wh: b.total_wh,
    }));
    if (!prediction) return hist;
    return [...hist, ...prediction.predictions.map((p) => ({ label: p.label, wh: p.wh, predicted: true }))];
  }, [data, prediction]);

  const avgPowerW = useMemo(() => {
    if (!data || data.timeline.length === 0) return 0;
    return data.timeline.reduce((s, b) => s + b.avg_power_w, 0) / data.timeline.length;
  }, [data]);

  const share = async () => {
    if (!data) return;
    const lines = [
      `Consommation skylorx — ${RANGES.find((r) => r.key === rangeKey)?.label}`,
      `Total : ${data.summary.total_kwh.toFixed(2)} kWh (~${fmtXOF(data.summary.total_wh)})`,
    ];
    if (prediction) {
      const sign = prediction.direction === 'up' ? '+' : prediction.direction === 'down' ? '-' : '±';
      lines.push(`Tendance : ${sign}${Math.abs(prediction.slopePct).toFixed(0)} %`);
      lines.push(
        `Prévu (${prediction.horizon} ${prediction.trunc === 'hour' ? 'h' : 'j'}) : ${(prediction.totalPredWh / 1000).toFixed(2)} kWh`,
      );
    }
    try {
      await Share.share({ message: lines.join('\n') });
    } catch {
      /* ignore */
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <ScreenHeader
        title="Consommation"
        subtitle={data ? `${data.summary.total_kwh.toFixed(1)} kWh · ${data.summary.device_count} appareil(s)` : 'Énergie & prévisions'}
        actionIcon={data ? 'share-variant' : undefined}
        onAction={share}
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
                <ThemedText
                  type="small"
                  style={{ color: active ? '#fff' : theme.textSecondary, fontWeight: active ? '700' : '500' }}>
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
        ) : !data || data.timeline.length === 0 ? (
          <View style={{ alignItems: 'center', gap: Spacing.three, paddingVertical: Spacing.seven }}>
            <Icon name="lightning-bolt-outline" size={44} color={theme.textSecondary} />
            <ThemedText type="small" style={{ color: theme.textSecondary, textAlign: 'center' }}>
              Aucune donnée de consommation sur la période sélectionnée.
            </ThemedText>
          </View>
        ) : (
          <>
            {/* Résumé */}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three }}>
              <StatCard icon="lightning-bolt" tint={theme.primary} label="Total" value={`${data.summary.total_kwh.toFixed(2)} kWh`} />
              <StatCard icon="currency-usd" tint="#E0A106" label="Coût estimé" value={fmtXOF(data.summary.total_wh)} />
              <StatCard icon="gauge" tint="#2563EB" label="Puissance moy." value={`${Math.round(avgPowerW)} W`} />
              <StatCard icon="devices" tint="#7C3AED" label="Appareils suivis" value={String(data.summary.device_count)} />
            </View>

            {/* Graphe */}
            <View style={{ gap: Spacing.three }}>
              <SectionHeader title="Évolution" />
              <Card style={{ gap: Spacing.three }}>
                {prediction ? (
                  <View style={{ flexDirection: 'row', gap: Spacing.four }}>
                    <LegendDot color={theme.primary} label="Historique" />
                    <LegendDot color={theme.accent} label="Prévision" faded />
                  </View>
                ) : null}
                <EnergyChart data={chartData} />
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <ThemedText type="caption" style={{ color: theme.textSecondary }}>
                    {chartData[0]?.label}
                  </ThemedText>
                  <ThemedText type="caption" style={{ color: theme.textSecondary }}>
                    {chartData[chartData.length - 1]?.label}
                  </ThemedText>
                </View>
              </Card>
            </View>

            {/* Par appareil */}
            {data.by_device.length > 0 ? (
              <View style={{ gap: Spacing.three }}>
                <SectionHeader title="Par appareil" />
                <Card style={{ gap: Spacing.four }}>
                  {data.by_device.map((d, i) => (
                    <DeviceRow key={d.device_id} device={d} color={DEVICE_COLORS[i % DEVICE_COLORS.length]} />
                  ))}
                </Card>
              </View>
            ) : null}

            {/* Prévisions */}
            {prediction ? (
              <View style={{ gap: Spacing.three }}>
                <SectionHeader title="Prévisions" />
                <Card style={{ gap: Spacing.four }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two }}>
                      <Icon name="chart-timeline-variant" size={18} color={theme.primary} />
                      <ThemedText type="defaultBold">
                        Prochaines {prediction.horizon} {prediction.trunc === 'hour' ? 'heures' : 'jours'}
                      </ThemedText>
                    </View>
                    <ConfidenceBadge confidence={prediction.confidence} />
                  </View>

                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three }}>
                    <PredCard
                      icon={prediction.direction === 'up' ? 'trending-up' : prediction.direction === 'down' ? 'trending-down' : 'trending-neutral'}
                      tint={prediction.direction === 'up' ? theme.danger : prediction.direction === 'down' ? theme.success : theme.info}
                      label="Tendance"
                      value={`${prediction.direction === 'up' ? '+' : prediction.direction === 'down' ? '-' : '±'}${Math.abs(prediction.slopePct).toFixed(0)} %`}
                    />
                    <PredCard
                      icon="lightning-bolt-outline"
                      tint={theme.primary}
                      label="Prévu"
                      value={`${(prediction.totalPredWh / 1000).toFixed(2)} kWh`}
                    />
                    <PredCard icon="currency-usd" tint="#E0A106" label="Coût prévu" value={fmtXOF(prediction.totalPredWh)} />
                    <PredCard
                      icon="clock-alert-outline"
                      tint="#7C3AED"
                      label={prediction.trunc === 'hour' ? 'Heure de pointe' : 'Jour de pointe'}
                      value={peakLabel(data, prediction)}
                    />
                  </View>

                  {advice.length > 0 ? (
                    <View style={{ gap: Spacing.two }}>
                      {advice.map((a, i) => (
                        <View
                          key={i}
                          style={{
                            flexDirection: 'row',
                            gap: Spacing.three,
                            alignItems: 'flex-start',
                            backgroundColor:
                              a.tone === 'warn' ? 'rgba(239,68,68,0.08)' : a.tone === 'ok' ? 'rgba(4,160,119,0.08)' : theme.primarySoft,
                            borderRadius: Radius.md,
                            borderCurve: 'continuous',
                            padding: Spacing.three,
                          }}>
                          <Icon
                            name={a.icon}
                            size={16}
                            color={a.tone === 'warn' ? theme.danger : a.tone === 'ok' ? theme.success : theme.primary}
                          />
                          <ThemedText type="caption" style={{ color: theme.text, flex: 1 }}>
                            {a.message}
                          </ThemedText>
                        </View>
                      ))}
                    </View>
                  ) : null}

                  <ThemedText type="caption" style={{ color: theme.textSecondary, textAlign: 'center' }}>
                    Les prévisions sont indicatives — une variation de ±15 % est normale.
                  </ThemedText>
                </Card>
              </View>
            ) : data.trunc === 'month' ? (
              <ThemedText type="caption" style={{ color: theme.textSecondary, textAlign: 'center' }}>
                Les prévisions ne sont pas disponibles pour les périodes agrégées par mois.
              </ThemedText>
            ) : null}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function peakLabel(data: ApiEnergyStats, pred: PredResult): string {
  const peak = [...data.timeline].sort((a, b) => b.total_wh - a.total_wh)[0];
  if (!peak) return '—';
  const d = new Date(peak.period_start);
  return pred.trunc === 'hour'
    ? d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString('fr-FR', { weekday: 'short', day: '2-digit', month: 'short' });
}

function StatCard({ icon, tint, label, value }: { icon: IconName; tint: string; label: string; value: string }) {
  const theme = useTheme();
  return (
    <View
      style={{
        flexBasis: '47%',
        flexGrow: 1,
        backgroundColor: theme.card,
        borderRadius: Radius.lg,
        borderCurve: 'continuous',
        padding: Spacing.four,
        gap: Spacing.two,
        boxShadow: '0 6px 20px rgba(15, 26, 20, 0.06)',
      }}>
      <View
        style={{
          width: 32,
          height: 32,
          borderRadius: Radius.sm,
          borderCurve: 'continuous',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: tint + '1F',
        }}>
        <Icon name={icon} size={16} color={tint} />
      </View>
      <ThemedText type="h3">{value}</ThemedText>
      <ThemedText type="caption" style={{ color: theme.textSecondary }}>
        {label}
      </ThemedText>
    </View>
  );
}

function PredCard({ icon, tint, label, value }: { icon: IconName; tint: string; label: string; value: string }) {
  const theme = useTheme();
  return (
    <View
      style={{
        flexBasis: '47%',
        flexGrow: 1,
        backgroundColor: theme.backgroundElement,
        borderRadius: Radius.md,
        borderCurve: 'continuous',
        padding: Spacing.three,
        gap: 4,
      }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Icon name={icon} size={14} color={tint} />
        <ThemedText type="caption" style={{ color: theme.textSecondary }}>
          {label}
        </ThemedText>
      </View>
      <ThemedText type="defaultBold" style={{ color: tint }}>
        {value}
      </ThemedText>
    </View>
  );
}

function LegendDot({ color, label, faded }: { color: string; label: string; faded?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color, opacity: faded ? 0.45 : 1 }} />
      <ThemedText type="caption" style={{ color: '#8A9490' }}>
        {label}
      </ThemedText>
    </View>
  );
}

function ConfidenceBadge({ confidence }: { confidence: PredResult['confidence'] }) {
  const theme = useTheme();
  const meta =
    confidence === 'high'
      ? { label: 'Fiabilité élevée', color: theme.success }
      : confidence === 'medium'
        ? { label: 'Fiabilité moyenne', color: theme.warning }
        : { label: 'Fiabilité faible', color: theme.textSecondary };
  return (
    <View
      style={{
        paddingHorizontal: Spacing.three,
        paddingVertical: 4,
        borderRadius: Radius.pill,
        backgroundColor: meta.color + '1F',
      }}>
      <ThemedText type="caption" style={{ color: meta.color, fontWeight: '700' }}>
        {meta.label}
      </ThemedText>
    </View>
  );
}

function DeviceRow({ device, color }: { device: ApiEnergyDeviceBreakdown; color: string }) {
  const theme = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 }}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
          <ThemedText type="small" numberOfLines={1} style={{ flexShrink: 1 }}>
            {device.device_name}
          </ThemedText>
          <ThemedText type="caption" style={{ color: theme.textSecondary }}>
            · {device.zone}
          </ThemedText>
        </View>
        <ThemedText type="caption" style={{ color: theme.textSecondary, fontWeight: '700' }}>
          {device.total_kwh.toFixed(2)} kWh · {device.share_pct}%
        </ThemedText>
      </View>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: theme.backgroundSelected, overflow: 'hidden' }}>
        <View
          style={{
            width: `${Math.max(2, Math.min(100, device.share_pct))}%`,
            height: '100%',
            borderRadius: 3,
            backgroundColor: color,
          }}
        />
      </View>
    </View>
  );
}
