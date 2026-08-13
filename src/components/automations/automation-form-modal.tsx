import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Switch,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Icon } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { ApiDevice, AutomationPayload, ConditionOp, TriggerType } from '@/lib/api';
import {
  buildPayload,
  COND_LABELS,
  COND_ORDER,
  DURATION_PRESETS,
  durationLabel,
  EMPTY_FORM,
  getSensorMetrics,
  TRIGGER_LABELS,
  TRIGGER_TYPES,
  triggerIcon,
  type FormState,
} from '@/lib/automations';

type Props = {
  visible: boolean;
  mode: 'create' | 'edit';
  initial: FormState;
  devices: ApiDevice[];
  serverTime: { hhmm: string; timezone: string } | null;
  saving: boolean;
  onClose: () => void;
  onSubmit: (payload: AutomationPayload) => void;
};

function Label({ children }: { children: string }) {
  const theme = useTheme();
  return (
    <ThemedText type="caption" style={{ color: theme.textSecondary, marginBottom: 6, fontWeight: '600' }}>
      {children}
    </ThemedText>
  );
}

function Pill({
  active,
  label,
  icon,
  onPress,
  color,
  grow,
}: {
  active: boolean;
  label: string;
  icon?: React.ComponentProps<typeof Icon>['name'];
  onPress: () => void;
  color?: string;
  grow?: boolean;
}) {
  const theme = useTheme();
  const bg = active ? color ?? theme.primary : theme.backgroundElement;
  const fg = active ? '#fff' : theme.textSecondary;
  return (
    <Pressable
      onPress={onPress}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: Spacing.four,
        paddingVertical: Spacing.three,
        borderRadius: Radius.sm,
        borderCurve: 'continuous',
        backgroundColor: bg,
        borderWidth: 1,
        borderColor: active ? bg : theme.border,
        flexGrow: grow ? 1 : 0,
        justifyContent: 'center',
      }}>
      {icon ? <Icon name={icon} size={15} color={fg} /> : null}
      <ThemedText type="small" style={{ color: fg, fontWeight: active ? '700' : '500' }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

export function AutomationFormModal({
  visible,
  mode,
  initial,
  devices,
  serverTime,
  saving,
  onClose,
  onSubmit,
}: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [form, setForm] = useState<FormState>(initial);
  const [error, setError] = useState('');

  // Réinitialise le formulaire à chaque ouverture.
  useEffect(() => {
    if (visible) {
      setForm(initial);
      setError('');
    }
  }, [visible, initial]);

  const f = (patch: Partial<FormState>) => setForm((p) => ({ ...p, ...patch }));

  const inputDevices = useMemo(() => devices.filter((d) => d.type === 'INPUT'), [devices]);
  const outputDevices = useMemo(() => devices.filter((d) => d.type === 'OUTPUT'), [devices]);

  const triggerDevice = devices.find((d) => String(d.id) === form.trigger_device_id) ?? null;
  const metrics = triggerDevice ? getSensorMetrics(triggerDevice) : [];
  const activeMetric = metrics.find((m) => m.field === form.trigger_field) ?? metrics[0] ?? null;

  const handleSensorChange = (deviceId: string) => {
    const dev = devices.find((d) => String(d.id) === deviceId) ?? null;
    const mets = dev ? getSensorMetrics(dev) : [];
    f({
      trigger_device_id: deviceId,
      trigger_field: mets[0]?.field ?? '',
      trigger_value: '',
      trigger_condition: mets[0]?.isBool ? 'EQ' : 'GT',
    });
  };

  const handleMetricChange = (field: string) => {
    const met = metrics.find((m) => m.field === field);
    f({ trigger_field: field, trigger_value: '', trigger_condition: met?.isBool ? 'EQ' : form.trigger_condition });
  };

  const submit = () => {
    const res = buildPayload(form);
    if ('error' in res) {
      setError(res.error);
      return;
    }
    setError('');
    onSubmit(res.payload);
  };

  const inputStyle = {
    backgroundColor: theme.backgroundElement,
    borderRadius: Radius.sm,
    borderCurve: 'continuous' as const,
    borderWidth: 1,
    borderColor: theme.border,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    color: theme.text,
    fontSize: 15,
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: theme.overlay, justifyContent: 'flex-end' }}>
        <View
          style={{
            backgroundColor: theme.background,
            borderTopLeftRadius: Radius.xl,
            borderTopRightRadius: Radius.xl,
            borderCurve: 'continuous',
            maxHeight: '92%',
            paddingBottom: insets.bottom + Spacing.three,
          }}>
          {/* Header */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: Spacing.four,
              paddingTop: Spacing.four,
              paddingBottom: Spacing.three,
            }}>
            <ThemedText type="h3">
              {mode === 'create' ? 'Nouvelle automation' : "Modifier l'automation"}
            </ThemedText>
            <Pressable onPress={onClose} hitSlop={8}>
              <Icon name="close" size={24} color={theme.textSecondary} />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: Spacing.four, paddingTop: 0, gap: Spacing.four }}>
            {error ? (
              <View
                style={{
                  backgroundColor: 'rgba(239,68,68,0.12)',
                  borderRadius: Radius.sm,
                  padding: Spacing.three,
                }}>
                <ThemedText type="small" style={{ color: theme.danger }}>
                  {error}
                </ThemedText>
              </View>
            ) : null}

            {/* Nom */}
            <View>
              <Label>Nom *</Label>
              <TextInput
                value={form.name}
                onChangeText={(t) => f({ name: t })}
                placeholder="ex. Lumière si obscurité"
                placeholderTextColor={theme.textSecondary}
                style={inputStyle}
              />
            </View>

            {/* Description */}
            <View>
              <Label>Description</Label>
              <TextInput
                value={form.description}
                onChangeText={(t) => f({ description: t })}
                placeholder="Description optionnelle"
                placeholderTextColor={theme.textSecondary}
                style={inputStyle}
              />
            </View>

            {/* Type de déclencheur */}
            <View>
              <Label>Type de déclencheur</Label>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ gap: Spacing.two, paddingRight: Spacing.four }}>
                {TRIGGER_TYPES.map((t: TriggerType) => (
                  <Pill
                    key={t}
                    active={form.trigger_type === t}
                    icon={triggerIcon(t)}
                    label={TRIGGER_LABELS[t]}
                    onPress={() => f({ trigger_type: t })}
                  />
                ))}
              </ScrollView>
            </View>

            {/* SENSOR_THRESHOLD / DEVICE_STATUS */}
            {form.trigger_type !== 'TIME_BASED' ? (
              <View style={{ gap: Spacing.four }}>
                <View>
                  <Label>
                    {form.trigger_type === 'SENSOR_THRESHOLD' ? 'Capteur déclencheur' : 'Appareil déclencheur'}
                  </Label>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two }}>
                    {(form.trigger_type === 'SENSOR_THRESHOLD' ? inputDevices : devices).map((d) => (
                      <Pill
                        key={d.id}
                        active={form.trigger_device_id === String(d.id)}
                        label={`${d.name}${d.zone ? ` · ${d.zone}` : ''}`}
                        onPress={() =>
                          form.trigger_type === 'SENSOR_THRESHOLD'
                            ? handleSensorChange(String(d.id))
                            : f({ trigger_device_id: String(d.id) })
                        }
                      />
                    ))}
                    {(form.trigger_type === 'SENSOR_THRESHOLD' ? inputDevices : devices).length === 0 ? (
                      <ThemedText type="small" style={{ color: theme.textSecondary }}>
                        Aucun {form.trigger_type === 'SENSOR_THRESHOLD' ? 'capteur' : 'appareil'} disponible.
                      </ThemedText>
                    ) : null}
                  </View>
                </View>

                {/* Métriques (SENSOR_THRESHOLD) */}
                {form.trigger_type === 'SENSOR_THRESHOLD' && metrics.length > 1 ? (
                  <View>
                    <Label>Mesure à surveiller</Label>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two }}>
                      {metrics.map((m) => (
                        <Pill
                          key={m.field}
                          active={form.trigger_field === m.field}
                          label={`${m.label}${m.unit ? ` (${m.unit})` : ''}`}
                          onPress={() => handleMetricChange(m.field)}
                        />
                      ))}
                    </View>
                  </View>
                ) : null}

                {/* Capteur booléen : oui / non */}
                {form.trigger_type === 'SENSOR_THRESHOLD' && activeMetric?.isBool ? (
                  <View>
                    <Label>{"État qui déclenche l'action"}</Label>
                    <View style={{ flexDirection: 'row', gap: Spacing.two }}>
                      <Pill
                        grow
                        active={form.trigger_value === '1'}
                        color={theme.success}
                        label={activeMetric.field === 'motion' ? 'Mouvement détecté' : 'Fuite détectée'}
                        onPress={() => f({ trigger_value: '1', trigger_condition: 'EQ' })}
                      />
                      <Pill
                        grow
                        active={form.trigger_value === '0'}
                        label={activeMetric.field === 'motion' ? 'Aucun mouvement' : 'Sec (aucune fuite)'}
                        onPress={() => f({ trigger_value: '0', trigger_condition: 'EQ' })}
                      />
                    </View>
                    {activeMetric.hint ? (
                      <ThemedText type="caption" style={{ color: theme.textSecondary, marginTop: 6 }}>
                        {activeMetric.hint}
                      </ThemedText>
                    ) : null}
                  </View>
                ) : null}

                {/* Capteur numérique OU DEVICE_STATUS : condition + valeur */}
                {(form.trigger_type === 'DEVICE_STATUS' ||
                  (form.trigger_type === 'SENSOR_THRESHOLD' && activeMetric && !activeMetric.isBool)) ? (
                  <View style={{ gap: Spacing.three }}>
                    <View>
                      <Label>Condition</Label>
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two }}>
                        {COND_ORDER.map((c: ConditionOp) => (
                          <Pill
                            key={c}
                            active={form.trigger_condition === c}
                            label={COND_LABELS[c]}
                            onPress={() => f({ trigger_condition: c })}
                          />
                        ))}
                      </View>
                    </View>
                    <View>
                      <Label>
                        {`Seuil${form.trigger_type === 'SENSOR_THRESHOLD' && activeMetric?.unit ? ` (${activeMetric.unit})` : ''}`}
                      </Label>
                      <TextInput
                        value={form.trigger_value}
                        onChangeText={(t) => f({ trigger_value: t.replace(',', '.') })}
                        keyboardType="numeric"
                        placeholder={
                          form.trigger_type === 'SENSOR_THRESHOLD' && activeMetric
                            ? activeMetric.hint || `${activeMetric.min} – ${activeMetric.max}`
                            : 'ex. 1'
                        }
                        placeholderTextColor={theme.textSecondary}
                        style={inputStyle}
                      />
                    </View>
                  </View>
                ) : null}
              </View>
            ) : (
              /* TIME_BASED */
              <View>
                <Label>Heure de déclenchement (HH:MM)</Label>
                <TextInput
                  value={form.trigger_time}
                  onChangeText={(t) => f({ trigger_time: t })}
                  keyboardType="numbers-and-punctuation"
                  placeholder="08:00"
                  placeholderTextColor={theme.textSecondary}
                  maxLength={5}
                  style={inputStyle}
                />
                {serverTime ? (
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                      marginTop: 8,
                      backgroundColor: 'rgba(245,158,11,0.08)',
                      borderRadius: Radius.sm,
                      padding: Spacing.three,
                    }}>
                    <Icon name="information-outline" size={14} color={theme.warning} />
                    <ThemedText type="caption" style={{ color: theme.warning, flex: 1 }}>
                      Heure serveur : {serverTime.hhmm} ({serverTime.timezone}) — utilisez ce fuseau.
                    </ThemedText>
                  </View>
                ) : null}
              </View>
            )}

            {/* ── Action ── */}
            <View style={{ height: 1, backgroundColor: theme.border, marginVertical: Spacing.one }} />
            <ThemedText type="caption" style={{ color: theme.textSecondary, fontWeight: '700', letterSpacing: 1 }}>
              ACTION
            </ThemedText>

            {/* Tous les actionneurs */}
            <Pressable
              onPress={() => f({ action_all_devices: !form.action_all_devices, action_device_id: '' })}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: form.action_all_devices ? 'rgba(245,158,11,0.10)' : theme.backgroundElement,
                borderWidth: 1,
                borderColor: form.action_all_devices ? 'rgba(245,158,11,0.4)' : theme.border,
                borderRadius: Radius.sm,
                borderCurve: 'continuous',
                padding: Spacing.four,
              }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.three, flex: 1 }}>
                <Icon name="select-all" size={20} color={form.action_all_devices ? theme.warning : theme.textSecondary} />
                <View style={{ flex: 1 }}>
                  <ThemedText type="defaultBold">Tous les actionneurs</ThemedText>
                  <ThemedText type="caption" style={{ color: theme.textSecondary }}>
                    Contrôle les {outputDevices.length} relais en même temps
                  </ThemedText>
                </View>
              </View>
              <Switch
                value={form.action_all_devices}
                onValueChange={(v) => f({ action_all_devices: v, action_device_id: '' })}
                trackColor={{ true: theme.warning, false: theme.backgroundSelected }}
              />
            </Pressable>

            {/* Actionneur cible */}
            {!form.action_all_devices ? (
              <View>
                <Label>Actionneur à contrôler *</Label>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two }}>
                  {outputDevices.map((d) => (
                    <Pill
                      key={d.id}
                      active={form.action_device_id === String(d.id)}
                      label={`${d.name}${d.zone ? ` · ${d.zone}` : ''}`}
                      onPress={() => f({ action_device_id: String(d.id) })}
                    />
                  ))}
                  {outputDevices.length === 0 ? (
                    <ThemedText type="small" style={{ color: theme.textSecondary }}>
                      Aucun actionneur disponible.
                    </ThemedText>
                  ) : null}
                </View>
              </View>
            ) : null}

            {/* État cible */}
            <View>
              <Label>État cible</Label>
              <View style={{ flexDirection: 'row', gap: Spacing.two }}>
                <Pill
                  grow
                  active={form.action_state}
                  color={theme.success}
                  label="Allumer"
                  onPress={() => f({ action_state: true })}
                />
                <Pill
                  grow
                  active={!form.action_state}
                  color={theme.danger}
                  label="Éteindre"
                  onPress={() => f({ action_state: false, action_duration_seconds: 0 })}
                />
              </View>
            </View>

            {/* Extinction auto */}
            {form.action_state ? (
              <View>
                <Label>Extinction automatique après</Label>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two }}>
                  {DURATION_PRESETS.map((p) => (
                    <Pill
                      key={p.value}
                      active={form.action_duration_seconds === p.value}
                      label={p.label}
                      onPress={() => f({ action_duration_seconds: p.value })}
                    />
                  ))}
                </View>
                {form.action_duration_seconds > 0 ? (
                  <ThemedText type="caption" style={{ color: theme.warning, marginTop: 6 }}>
                    Les appareils s&apos;éteindront après {durationLabel(form.action_duration_seconds)}.
                  </ThemedText>
                ) : null}
              </View>
            ) : null}

            {/* Activée */}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.three }}>
              <Switch
                value={form.enabled}
                onValueChange={(v) => f({ enabled: v })}
                trackColor={{ true: theme.primary, false: theme.backgroundSelected }}
              />
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                Règle {form.enabled ? 'activée' : 'désactivée'}
              </ThemedText>
            </View>

            {/* Boutons */}
            <View style={{ flexDirection: 'row', gap: Spacing.three, marginTop: Spacing.two }}>
              <Pressable
                onPress={onClose}
                style={{
                  flex: 1,
                  height: 52,
                  borderRadius: Radius.md,
                  borderCurve: 'continuous',
                  backgroundColor: theme.backgroundElement,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <ThemedText type="defaultBold" style={{ color: theme.textSecondary }}>
                  Annuler
                </ThemedText>
              </Pressable>
              <Pressable
                onPress={submit}
                disabled={saving}
                style={{
                  flex: 1.4,
                  height: 52,
                  borderRadius: Radius.md,
                  borderCurve: 'continuous',
                  backgroundColor: theme.primary,
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'row',
                  gap: Spacing.two,
                  opacity: saving ? 0.6 : 1,
                }}>
                {saving ? <ActivityIndicator size="small" color="#fff" /> : <Icon name="check" size={20} color="#fff" />}
                <ThemedText type="defaultBold" style={{ color: '#fff' }}>
                  {mode === 'create' ? 'Créer' : 'Enregistrer'}
                </ThemedText>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

export { EMPTY_FORM };
