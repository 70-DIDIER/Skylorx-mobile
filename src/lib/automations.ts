/**
 * Helpers de la fonctionnalité Automations — portés depuis l'appli web
 * (SmartHouse `src/pages/Automations.tsx`) pour garder exactement la même
 * logique de déclencheurs / métriques capteur / résumé de règle.
 */

import type { IconName } from '@/components/ui/icon';
import type {
  ApiAutomation,
  ApiDevice,
  AutomationPayload,
  ConditionOp,
  TriggerType,
} from '@/lib/api';

// ── Descripteur de métrique capteur ───────────────────────────────────────

export interface SensorMetric {
  field: string;
  label: string;
  unit: string;
  isBool: boolean; // motion / water_leak → sélecteur oui/non
  min: number;
  max: number;
  step: number;
  hint: string;
}

/** Déduit les métriques disponibles d'un capteur (INPUT) selon son type/nom. */
export function getSensorMetrics(device: ApiDevice): SensorMetric[] {
  const st = (device.signal_type ?? '').toLowerCase();
  const name = (device.name ?? '').toLowerCase();
  const unit = (device.unit ?? '').toLowerCase();

  if (st === 'dht22' || st === 'dht11')
    return [
      { field: 'temperature', label: 'Température', unit: '°C', isBool: false, min: -10, max: 60, step: 0.5, hint: 'ex. 35 → allumer ventilateur' },
      { field: 'humidity', label: 'Humidité', unit: '%', isBool: false, min: 0, max: 100, step: 1, hint: 'ex. 70 → activer déshumidificateur' },
    ];
  if (unit.includes('ppm') || name.includes('gaz') || name.includes('gas') || name.includes('mq') || name.includes('smoke') || name.includes('fumée'))
    return [
      { field: 'gas_ppm', label: 'Gaz / Fumée', unit: 'ppm', isBool: false, min: 0, max: 4095, step: 10, hint: 'ex. 800 → alarme gaz (0-4095)' },
      { field: 'air_quality', label: "Qualité de l'air", unit: '%', isBool: false, min: 0, max: 100, step: 1, hint: 'ex. 50 → qualité < 50 % = mauvaise' },
    ];
  if (unit.includes('lux') || name.includes('luminosité') || name.includes('lum') || name.includes('light') || name.includes('ldr'))
    return [{ field: 'light_lux', label: 'Luminosité', unit: 'lux', isBool: false, min: 0, max: 1000, step: 10, hint: 'ex. 100 → allumer si < 100 lux' }];
  if (name.includes('pir') || name.includes('mouvement') || name.includes('motion') || name.includes('présence') || name.includes('presence'))
    return [{ field: 'motion', label: 'Mouvement', unit: '', isBool: true, min: 0, max: 1, step: 1, hint: '1 = détecté · 0 = aucun mouvement' }];
  if (name.includes('fuite') || name.includes('water') || name.includes('eau') || name.includes('leak') || name.includes('flood'))
    return [{ field: 'water_leak', label: "Fuite d'eau", unit: '', isBool: true, min: 0, max: 1, step: 1, hint: '1 = fuite détectée · 0 = sec' }];

  return [{ field: 'temperature', label: unit || 'Valeur', unit: device.unit ?? '', isBool: false, min: 0, max: 100, step: 1, hint: '' }];
}

// ── Libellés ───────────────────────────────────────────────────────────────

export const TRIGGER_TYPES: TriggerType[] = ['SENSOR_THRESHOLD', 'TIME_BASED', 'DEVICE_STATUS'];

export const TRIGGER_LABELS: Record<TriggerType, string> = {
  SENSOR_THRESHOLD: 'Seuil capteur',
  TIME_BASED: 'Heure',
  DEVICE_STATUS: "État d'appareil",
};

export const COND_ORDER: ConditionOp[] = ['GT', 'GTE', 'LT', 'LTE', 'EQ'];

export const COND_LABELS: Record<ConditionOp, string> = {
  GT: '>', LT: '<', EQ: '=', GTE: '≥', LTE: '≤',
};

export const FIELD_LABELS: Record<string, string> = {
  temperature: 'Température', humidity: 'Humidité', gas_ppm: 'Gaz',
  air_quality: 'Qualité air', light_lux: 'Luminosité', motion: 'Mouvement', water_leak: 'Fuite',
};

export function triggerIcon(t: TriggerType): IconName {
  if (t === 'SENSOR_THRESHOLD') return 'thermometer';
  if (t === 'TIME_BASED') return 'clock-outline';
  return 'access-point';
}

export const DURATION_PRESETS = [
  { label: 'Jamais', value: 0 },
  { label: '30 s', value: 30 },
  { label: '1 min', value: 60 },
  { label: '5 min', value: 300 },
  { label: '10 min', value: 600 },
];

export function durationLabel(seconds: number): string {
  return seconds < 60 ? `${seconds}s` : `${seconds / 60}min`;
}

// ── Résumé d'une règle (ligne récap) ──────────────────────────────────────

export function summaryLine(a: ApiAutomation): string {
  if (a.trigger_type === 'TIME_BASED') return `À ${a.trigger_time ?? '—'}`;
  if (a.trigger_device_name) {
    const fieldLabel = a.trigger_field ? (FIELD_LABELS[a.trigger_field] ?? a.trigger_field) : a.trigger_device_name;
    const cond = COND_LABELS[(a.trigger_condition ?? 'GT') as ConditionOp];
    const val =
      a.trigger_field === 'motion' || a.trigger_field === 'water_leak'
        ? a.trigger_value === 1 ? 'Oui' : 'Non'
        : `${a.trigger_value ?? ''}`;
    return `${a.trigger_device_name} · ${fieldLabel} ${cond} ${val}`.trim();
  }
  return 'Aucune condition';
}

// ── État du formulaire ─────────────────────────────────────────────────────

export interface FormState {
  name: string;
  description: string;
  trigger_type: TriggerType;
  trigger_device_id: string;
  trigger_field: string;
  trigger_condition: ConditionOp;
  trigger_value: string;
  trigger_time: string;
  action_all_devices: boolean;
  action_device_id: string;
  action_state: boolean;
  action_duration_seconds: number;
  enabled: boolean;
}

export const EMPTY_FORM: FormState = {
  name: '', description: '', trigger_type: 'SENSOR_THRESHOLD',
  trigger_device_id: '', trigger_field: '', trigger_condition: 'GT', trigger_value: '',
  trigger_time: '08:00',
  action_all_devices: false, action_device_id: '', action_state: true,
  action_duration_seconds: 0, enabled: true,
};

/** Pré-remplit le formulaire à partir d'une automation existante (édition). */
export function formFromAutomation(a: ApiAutomation): FormState {
  return {
    name: a.name,
    description: a.description ?? '',
    trigger_type: a.trigger_type ?? 'SENSOR_THRESHOLD',
    trigger_device_id: a.trigger_device_id != null ? String(a.trigger_device_id) : '',
    trigger_field: a.trigger_field ?? '',
    trigger_condition: (a.trigger_condition ?? 'GT') as ConditionOp,
    trigger_value: a.trigger_value != null ? String(a.trigger_value) : '',
    trigger_time: a.trigger_time ?? '08:00',
    action_all_devices: !!a.action_all_devices,
    action_device_id: a.action_device_id != null ? String(a.action_device_id) : '',
    action_state: a.action_state ?? true,
    action_duration_seconds: a.action_duration_seconds ?? 0,
    enabled: a.enabled ?? true,
  };
}

/** Valide le formulaire et construit le payload API, ou renvoie un message d'erreur. */
export function buildPayload(form: FormState): { payload: AutomationPayload } | { error: string } {
  if (!form.name.trim()) return { error: 'Le nom est obligatoire' };
  if (form.trigger_type === 'SENSOR_THRESHOLD' && !form.trigger_device_id)
    return { error: 'Choisissez un capteur déclencheur' };
  if (form.trigger_type === 'SENSOR_THRESHOLD' && form.trigger_value === '')
    return { error: 'Entrez une valeur seuil' };
  if (form.trigger_type === 'DEVICE_STATUS' && !form.trigger_device_id)
    return { error: 'Choisissez un appareil déclencheur' };
  // For DEVICE_STATUS, trigger_value should be 0 or 1 (boolean as number)
  if (form.trigger_type === 'DEVICE_STATUS' && form.trigger_value !== '' && form.trigger_value !== '0' && form.trigger_value !== '1')
    return { error: 'Valeur invalide pour l\'état de l\'appareil (0 ou 1)' };
  if (form.trigger_type === 'TIME_BASED' && !/^\d{2}:\d{2}$/.test(form.trigger_time))
    return { error: 'Heure invalide (format HH:MM)' };
  if (!form.action_all_devices && !form.action_device_id)
    return { error: "Choisissez un actionneur cible ou activez « Tous les actionneurs »" };

  const payload: AutomationPayload = {
    name: form.name.trim(),
    description: form.description.trim() || undefined,
    trigger_type: form.trigger_type,
    action_all_devices: form.action_all_devices,
    action_device_id: form.action_all_devices ? undefined : parseInt(form.action_device_id, 10),
    action_state: form.action_state,
    action_duration_seconds: form.action_duration_seconds || 0,
    enabled: form.enabled,
  };

  if (form.trigger_type === 'SENSOR_THRESHOLD') {
    payload.trigger_device_id = form.trigger_device_id ? parseInt(form.trigger_device_id, 10) : undefined;
    payload.trigger_field = form.trigger_field || undefined;
    payload.trigger_condition = form.trigger_condition;
    payload.trigger_value = form.trigger_value !== '' ? parseFloat(form.trigger_value) : undefined;
  }
  if (form.trigger_type === 'DEVICE_STATUS') {
    payload.trigger_device_id = form.trigger_device_id ? parseInt(form.trigger_device_id, 10) : undefined;
    // For DEVICE_STATUS, trigger_field and trigger_condition are not used by backend
    // but we send trigger_value as boolean (0/1)
    payload.trigger_value = form.trigger_value !== '' ? parseInt(form.trigger_value, 10) : undefined;
  }
  if (form.trigger_type === 'TIME_BASED') {
    payload.trigger_time = form.trigger_time;
  }

  return { payload };
}
