import type { IconName } from '@/components/ui/icon';
import type {
  Alert,
  Automation,
  Device,
  SensorSummary,
  User,
  Zone,
} from '@/data/fake-data';
import type {
  ApiActuator,
  ApiAlert,
  ApiAutomation,
  ApiSensorReading,
  ApiUser,
} from './api';

/** Convertit "on"/"off"/true/false en booléen. */
export function toBool(v: unknown): boolean {
  return v === true || v === 'on' || v === 1 || v === '1';
}

// ── Utilisateur ─────────────────────────────────────────────────────────

const AVATAR_COLORS = ['#1B7A43', '#2563EB', '#7C3AED', '#E0A106', '#DC2626', '#0EA5A5'];

export function adaptUser(raw: ApiUser): User {
  const name = raw.name ?? '';
  const prenom = raw.prenom ?? (name ? name.split(' ')[0] : raw.email.split('@')[0]);
  const nom = raw.nom ?? (name ? name.split(' ').slice(1).join(' ') : '');
  return {
    id: raw.id ?? 0,
    prenom: prenom || 'Utilisateur',
    nom,
    email: raw.email,
    role: raw.role ?? 'USER',
    avatarColor: AVATAR_COLORS[(raw.id ?? 0) % AVATAR_COLORS.length],
  };
}

// ── Zones (dérivées des noms de pièces) ─────────────────────────────────

const ZONE_ICONS: { match: RegExp; icon: IconName }[] = [
  { match: /salon|living/i, icon: 'sofa' },
  { match: /cuisine|kitchen/i, icon: 'silverware-fork-knife' },
  { match: /chambre|bed|room/i, icon: 'bed' },
  { match: /bureau|office|desk/i, icon: 'desk' },
  { match: /garage/i, icon: 'garage' },
  { match: /jardin|ext[eé]rieur|outdoor|garden/i, icon: 'tree' },
  { match: /bain|douche|bath|wc|toilet/i, icon: 'shower' },
  { match: /entr[eé]e|hall|couloir/i, icon: 'door' },
];

export function zoneIcon(name: string): IconName {
  return ZONE_ICONS.find((z) => z.match.test(name))?.icon ?? 'home-outline';
}

// Identifiant numérique stable pour une zone à partir de son nom (hash simple).
export function zoneKeyToId(name: string): number {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return (h % 100000) + 1;
}

// ── Appareils (actionneurs contrôlables) ────────────────────────────────

const DEVICE_RULES: { match: RegExp; type: Device['type']; icon: IconName }[] = [
  { match: /clim|a\/?c\b|air.?con/i, type: 'climatisation', icon: 'snowflake' },
  { match: /chauff|radiat|heater|chaud/i, type: 'chauffage', icon: 'radiator' },
  { match: /ventil|fan|hotte|extract/i, type: 'ventilateur', icon: 'fan' },
  { match: /volet|store|rideau|shutter|blind/i, type: 'volet', icon: 'window-shutter' },
  { match: /serrure|verrou|lock|porte|door|portail|gate/i, type: 'serrure', icon: 'lock' },
  { match: /cam[eé]ra|cctv/i, type: 'camera', icon: 'cctv' },
  { match: /lampe|lumi[eè]re|light|plafon|led|spot|ampoule|bulb/i, type: 'lumiere', icon: 'lightbulb' },
  { match: /prise|plug|socket|tv|t[eé]l[eé]|pc|frigo|fridge/i, type: 'prise', icon: 'power-socket' },
];

export function inferDevice(name: string): { type: Device['type']; icon: IconName } {
  return DEVICE_RULES.find((r) => r.match.test(name)) ?? { type: 'prise', icon: 'power-plug' };
}

export function adaptActuator(raw: ApiActuator): Device {
  const zone = raw.zone ?? raw.room ?? 'Maison';
  const { type, icon } = inferDevice(raw.name);
  return {
    id: raw.id,
    name: raw.name,
    zone,
    zoneId: zoneKeyToId(zone),
    type,
    icon,
    state: toBool(raw.state),
    status: raw.status ?? 'OFFLINE',
  };
}

/** Construit la liste des zones à partir des actionneurs + relevés capteurs. */
export function buildZones(devices: Device[], readings: ApiSensorReading[]): Zone[] {
  const names = new Set<string>();
  devices.forEach((d) => names.add(d.zone));
  readings.forEach((r) => r.zone && names.add(r.zone));

  return [...names].map((name) => {
    const zoneReadings = readings.filter((r) => r.zone === name);
    const zoneDevices = devices.filter((d) => d.zone === name);
    const temp = zoneReadings.find((r) => r.temperature != null)?.temperature;
    const hum = zoneReadings.find((r) => r.humidity != null)?.humidity;
    return {
      id: zoneKeyToId(name),
      name,
      icon: zoneIcon(name),
      temperature: round1(temp),
      humidity: Math.round(hum ?? 0),
      deviceCount: zoneDevices.length,
      activeCount: zoneDevices.filter((d) => d.state && d.status === 'ONLINE').length,
    };
  });
}

// ── Capteurs (synthèse environnement) ───────────────────────────────────

export function airQualityLabel(value: unknown): SensorSummary['airQuality'] {
  if (typeof value === 'string') {
    const v = value.toUpperCase();
    if (v === 'BON' || v === 'MOYEN' || v === 'MAUVAIS') return v as SensorSummary['airQuality'];
  }
  if (typeof value === 'number') {
    if (value >= 67) return 'BON';
    if (value >= 34) return 'MOYEN';
    return 'MAUVAIS';
  }
  return 'BON';
}

function firstNumber(readings: ApiSensorReading[], key: keyof ApiSensorReading): number | undefined {
  const r = readings.find((x) => x[key] != null);
  return r ? (r[key] as number) : undefined;
}

/** Synthèse à partir des relevés résumés (première valeur disponible par métrique). */
export function buildSensorSummary(readings: ApiSensorReading[]): SensorSummary {
  return {
    temperature: round1(firstNumber(readings, 'temperature')),
    humidity: Math.round(firstNumber(readings, 'humidity') ?? 0),
    gas: Math.round(firstNumber(readings, 'gas_ppm') ?? 0),
    light: Math.round(firstNumber(readings, 'light_lux') ?? 0),
    airQuality: airQualityLabel(firstNumber(readings, 'air_quality')),
    power: 0,
    motion: readings.some((r) => r.motion === true),
  };
}

/** Fusionne un événement temps réel `sensor:update` dans la synthèse existante. */
export function mergeLiveSensor(
  prev: SensorSummary,
  raw: Record<string, unknown>,
): SensorSummary {
  const r = (raw.reading as Record<string, unknown>) ?? raw;
  const num = (v: unknown, fallback: number) => (typeof v === 'number' ? v : fallback);
  return {
    temperature: round1(num(r.temperature, prev.temperature)),
    humidity: Math.round(num(r.humidity, prev.humidity)),
    gas: Math.round(num(r.gas_ppm ?? r.gas, prev.gas)),
    light: Math.round(num(r.light_lux ?? r.light, prev.light)),
    airQuality: airQualityLabel(r.air_quality ?? r.airQuality) ?? prev.airQuality,
    power: prev.power,
    motion: typeof r.motion === 'boolean' ? r.motion : prev.motion,
  };
}

// ── Alertes ─────────────────────────────────────────────────────────────

const ALERT_META: Record<ApiAlert['type'], { title: string; icon: IconName }> = {
  FIRE: { title: 'Incendie détecté', icon: 'fire' },
  GAS_LEAK: { title: 'Niveau de gaz élevé', icon: 'gas-cylinder' },
  INTRUSION: { title: 'Mouvement détecté', icon: 'motion-sensor' },
  WATER_LEAK: { title: "Fuite d'eau", icon: 'water-alert' },
  HIGH_TEMP: { title: 'Température élevée', icon: 'thermometer-alert' },
  POWER_CUT: { title: 'Coupure secteur', icon: 'power-plug-off' },
};

export function adaptAlert(raw: ApiAlert): Alert {
  const meta = ALERT_META[raw.type] ?? { title: 'Alerte', icon: 'alert-circle-outline' as IconName };
  const created = raw.created_at ?? raw.createdAt;
  return {
    id: raw.id,
    type: raw.type,
    severity: raw.severity ?? 'WARNING',
    zone: raw.zone ?? raw.device_name ?? 'Maison',
    title: meta.title,
    message: raw.message ?? '',
    icon: meta.icon,
    time: relativeTime(created),
    resolved: raw.resolved ?? false,
  };
}

// ── Automatisations ─────────────────────────────────────────────────────

export function adaptAutomation(raw: ApiAutomation): Automation {
  const { icon } = inferDevice(raw.action_device_name ?? raw.name);
  let trigger = 'Automatisation';
  if (raw.trigger_type === 'TIME_BASED' && raw.trigger_time) trigger = `⏱ ${raw.trigger_time}`;
  else if (raw.trigger_type === 'SENSOR_THRESHOLD')
    trigger = `${raw.trigger_device_name ?? 'Capteur'} ${condSymbol(raw.trigger_condition)} ${raw.trigger_value ?? ''}`.trim();
  else if (raw.trigger_type === 'DEVICE_STATUS') trigger = raw.trigger_device_name ?? 'État appareil';

  return {
    id: raw.id,
    name: raw.name,
    description:
      raw.description ??
      (raw.action_device_name
        ? `${raw.action_state ? 'Active' : 'Coupe'} ${raw.action_device_name}`
        : ''),
    icon,
    enabled: raw.enabled ?? false,
    trigger,
  };
}

function condSymbol(c?: ApiAutomation['trigger_condition']): string {
  switch (c) {
    case 'GT': return '>';
    case 'GTE': return '≥';
    case 'LT': return '<';
    case 'LTE': return '≤';
    case 'EQ': return '=';
    default: return '';
  }
}

// ── Utilitaires ─────────────────────────────────────────────────────────

function round1(v: number | undefined): number {
  return v == null ? 0 : Math.round(v * 10) / 10;
}

export function relativeTime(iso?: string): string {
  if (!iso) return '';
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return '';
  const diff = Math.max(0, Date.now() - t);
  const min = Math.floor(diff / 60000);
  if (min < 1) return "à l'instant";
  if (min < 60) return `il y a ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `il y a ${h} h`;
  const d = Math.floor(h / 24);
  if (d === 1) return 'hier';
  return `il y a ${d} j`;
}
