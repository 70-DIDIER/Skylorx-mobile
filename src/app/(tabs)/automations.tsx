import { useCallback, useEffect, useState } from 'react';
import { Alert as RNAlert, Platform, Pressable, ScrollView, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AutomationFormModal } from '@/components/automations/automation-form-modal';
import { SceneCard } from '@/components/home/scene-card';
import { ThemedText } from '@/components/themed-text';
import { SectionHeader } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { api, type ApiAutomation, type ApiDevice, type AutomationPayload } from '@/lib/api';
import {
  durationLabel,
  EMPTY_FORM,
  formFromAutomation,
  summaryLine,
  triggerIcon,
  type FormState,
} from '@/lib/automations';
import { useAuth } from '@/store/auth-store';
import { useHome } from '@/store/home-store';

function unwrapDevices(res: { devices?: ApiDevice[] } | ApiDevice[]): ApiDevice[] {
  if (Array.isArray(res)) return res;
  return res.devices ?? [];
}

export default function AutomationsScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { scenes, automations, toggleAutomation, createAutomation, updateAutomation, deleteAutomation } = useHome();

  const canWrite = user?.role === 'ADMIN' || user?.role === 'USER';

  const [devices, setDevices] = useState<ApiDevice[]>([]);
  const [serverTime, setServerTime] = useState<{ hhmm: string; timezone: string } | null>(null);
  const [modal, setModal] = useState<'create' | 'edit' | null>(null);
  const [editTarget, setEditTarget] = useState<ApiAutomation | null>(null);
  const [formInitial, setFormInitial] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.getDevices().then((r) => setDevices(unwrapDevices(r))).catch(() => {});
    api
      .getServerTime()
      .then((d) => d.hhmm && setServerTime({ hhmm: d.hhmm, timezone: d.timezone ?? '' }))
      .catch(() => {});
  }, []);

  const openCreate = () => {
    setEditTarget(null);
    setFormInitial(EMPTY_FORM);
    setModal('create');
  };

  const openEdit = (a: ApiAutomation) => {
    setEditTarget(a);
    setFormInitial(formFromAutomation(a));
    setModal('edit');
  };

  const handleSubmit = useCallback(
    async (payload: AutomationPayload) => {
      setSaving(true);
      try {
        if (modal === 'edit' && editTarget) await updateAutomation(editTarget.id, payload);
        else await createAutomation(payload);
        setModal(null);
      } catch (err) {
        RNAlert.alert('Erreur', (err as Error)?.message ?? "Impossible d'enregistrer la règle.");
      }
      setSaving(false);
    },
    [modal, editTarget, createAutomation, updateAutomation],
  );

  const confirmDelete = (a: ApiAutomation) => {
    RNAlert.alert('Supprimer l\'automation', `Supprimer « ${a.name} » ? Cette action est irréversible.`, [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: () => deleteAutomation(a.id) },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + Spacing.three,
          paddingBottom: 120,
          gap: Spacing.five,
        }}>
        <View style={{ paddingHorizontal: Spacing.four }}>
          <ThemedText type="h1">Scènes</ThemedText>
          <ThemedText type="small" style={{ color: theme.textSecondary }}>
            Activez une ambiance en un geste
          </ThemedText>
        </View>

        {/* Scènes */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three, paddingHorizontal: Spacing.four }}>
          {scenes.map((scene) => (
            <SceneCard key={scene.id} scene={scene} />
          ))}
        </View>

        {/* Automatisations */}
        <View style={{ gap: Spacing.three, paddingHorizontal: Spacing.four }}>
          <SectionHeader
            title={`Automatisations · ${automations.length}`}
            actionLabel={canWrite ? '+ Nouvelle' : undefined}
            onAction={canWrite ? openCreate : undefined}
          />

          {automations.length === 0 ? (
            <View style={{ alignItems: 'center', paddingVertical: Spacing.six, gap: Spacing.three }}>
              <Icon name="flash-outline" size={40} color={theme.textSecondary} />
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                Aucune automation. {canWrite ? 'Créez votre première règle.' : ''}
              </ThemedText>
            </View>
          ) : (
            <View style={{ gap: Spacing.three }}>
              {automations.map((a) => (
                <View
                  key={a.id}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: Spacing.three,
                    backgroundColor: theme.card,
                    borderRadius: Radius.lg,
                    borderCurve: 'continuous',
                    padding: Spacing.four,
                    opacity: a.enabled ? 1 : 0.6,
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
                      backgroundColor: a.enabled ? theme.primarySoft : theme.backgroundSelected,
                    }}>
                    <Icon
                      name={triggerIcon(a.trigger_type ?? 'SENSOR_THRESHOLD')}
                      size={22}
                      color={a.enabled ? theme.primary : theme.textSecondary}
                    />
                  </View>

                  <View style={{ flex: 1, gap: 2 }}>
                    <ThemedText type="defaultBold" numberOfLines={1}>
                      {a.name}
                    </ThemedText>
                    <ThemedText type="caption" style={{ color: theme.textSecondary }} numberOfLines={2}>
                      {summaryLine(a)} →{' '}
                      <ThemedText type="caption" style={{ color: a.action_state ? theme.success : theme.danger }}>
                        {a.action_state ? 'Allumer' : 'Éteindre'}
                      </ThemedText>{' '}
                      {a.action_all_devices
                        ? 'tous les actionneurs'
                        : a.action_device_name ?? `appareil #${a.action_device_id}`}
                      {a.action_state && (a.action_duration_seconds ?? 0) > 0
                        ? ` · auto-off ${durationLabel(a.action_duration_seconds as number)}`
                        : ''}
                    </ThemedText>
                    {canWrite ? (
                      <View style={{ flexDirection: 'row', gap: Spacing.four, marginTop: 4 }}>
                        <Pressable onPress={() => openEdit(a)} hitSlop={6} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                          <Icon name="pencil" size={13} color={theme.textSecondary} />
                          <ThemedText type="caption" style={{ color: theme.textSecondary }}>
                            Modifier
                          </ThemedText>
                        </Pressable>
                        <Pressable onPress={() => confirmDelete(a)} hitSlop={6} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                          <Icon name="delete-outline" size={13} color={theme.danger} />
                          <ThemedText type="caption" style={{ color: theme.danger }}>
                            Supprimer
                          </ThemedText>
                        </Pressable>
                      </View>
                    ) : null}
                  </View>

                  <Switch
                    value={a.enabled ?? false}
                    onValueChange={() => toggleAutomation(a.id)}
                    disabled={!canWrite}
                    trackColor={{ true: theme.primary, false: theme.backgroundSelected }}
                    thumbColor={Platform.OS === 'android' ? '#fff' : undefined}
                    ios_backgroundColor={theme.backgroundSelected}
                  />
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      <AutomationFormModal
        visible={modal !== null}
        mode={modal === 'edit' ? 'edit' : 'create'}
        initial={formInitial}
        devices={devices}
        serverTime={serverTime}
        saving={saving}
        onClose={() => setModal(null)}
        onSubmit={handleSubmit}
      />
    </View>
  );
}
