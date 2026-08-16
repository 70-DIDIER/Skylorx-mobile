/**
 * Types du domaine + quelques données locales de repli pour skylorx.
 *
 * ⚠️  Les vraies données (appareils, capteurs, alertes, automatisations, zones)
 *     proviennent maintenant du backend via src/lib/api.ts + src/store/home-store.tsx.
 *     Ce fichier ne fournit plus que :
 *       - les TYPES du view-model consommés par les écrans et les adaptateurs,
 *       - `scenes`  : presets d'ambiance locaux (le backend n'a pas de notion de scène),
 *       - `energyStats` / `energyWeek` : valeurs de repli pour la carte énergie du profil.
 *     Les autres constantes (devices, zones, alerts, sensorSummary, currentUser…)
 *     ne sont conservées que comme référence/gabarit et ne sont plus injectées dans l'app.
 */

import type { IconName } from '@/components/ui/icon';

export type IconKey = IconName;

export interface User {
  id: number;
  prenom: string;
  nom: string;
  email: string;
  role: 'ADMIN' | 'USER' | 'GUEST';
  avatarColor: string;
}

export const currentUser: User = {
  id: 1,
  prenom: 'Koffi',
  nom: 'Guin',
  email: 'kiznetservice@outlook.com',
  role: 'ADMIN',
  avatarColor: '#03624C',
};

export interface SensorSummary {
  temperature: number; // °C
  humidity: number; // %
  gas: number; // ppm
  light: number; // lux
  airQuality: 'BON' | 'MOYEN' | 'MAUVAIS';
  power: number; // kW instantané
  motion: boolean;
}

export const sensorSummary: SensorSummary = {
  temperature: 23.4,
  humidity: 54,
  gas: 412,
  light: 320,
  airQuality: 'BON',
  power: 1.84,
  motion: false,
};

export interface Zone {
  id: number;
  name: string;
  icon: IconKey;
  temperature: number;
  humidity: number;
  deviceCount: number;
  activeCount: number;
  image?: string;
}

export const zones: Zone[] = [
  { id: 1, name: 'Salon', icon: 'sofa', temperature: 23.4, humidity: 54, deviceCount: 6, activeCount: 4 },
  { id: 2, name: 'Cuisine', icon: 'silverware-fork-knife', temperature: 24.1, humidity: 58, deviceCount: 5, activeCount: 2 },
  { id: 3, name: 'Chambre', icon: 'bed', temperature: 21.8, humidity: 49, deviceCount: 4, activeCount: 1 },
  { id: 4, name: 'Bureau', icon: 'desk', temperature: 22.6, humidity: 47, deviceCount: 4, activeCount: 3 },
  { id: 5, name: 'Garage', icon: 'garage', temperature: 19.2, humidity: 61, deviceCount: 3, activeCount: 0 },
  { id: 6, name: 'Extérieur', icon: 'tree', temperature: 17.5, humidity: 72, deviceCount: 3, activeCount: 1 },
];

export interface Device {
  id: number;
  name: string;
  zone: string;
  zoneId: number;
  type: 'lumiere' | 'climatisation' | 'prise' | 'volet' | 'serrure' | 'ventilateur' | 'chauffage' | 'camera';
  icon: IconKey;
  state: boolean;
  status: 'ONLINE' | 'OFFLINE';
  value?: number; // intensité / température cible / %
  unit?: string;
  power?: number; // consommation W
}

export const devices: Device[] = [
  { id: 1, name: 'Plafonnier', zone: 'Salon', zoneId: 1, type: 'lumiere', icon: 'lightbulb', state: true, status: 'ONLINE', value: 80, unit: '%', power: 18 },
  { id: 2, name: 'Climatiseur', zone: 'Salon', zoneId: 1, type: 'climatisation', icon: 'snowflake', state: true, status: 'ONLINE', value: 22, unit: '°C', power: 920 },
  { id: 3, name: 'Télé connectée', zone: 'Salon', zoneId: 1, type: 'prise', icon: 'television', state: true, status: 'ONLINE', power: 110 },
  { id: 4, name: 'Volet roulant', zone: 'Salon', zoneId: 1, type: 'volet', icon: 'window-shutter', state: false, status: 'ONLINE', value: 0, unit: '%' },
  { id: 5, name: 'Hotte', zone: 'Cuisine', zoneId: 2, type: 'ventilateur', icon: 'fan', state: false, status: 'ONLINE', power: 0 },
  { id: 6, name: 'Frigo connecté', zone: 'Cuisine', zoneId: 2, type: 'prise', icon: 'fridge', state: true, status: 'ONLINE', power: 140 },
  { id: 7, name: 'Lampe de chevet', zone: 'Chambre', zoneId: 3, type: 'lumiere', icon: 'lamp', state: false, status: 'ONLINE', value: 40, unit: '%', power: 0 },
  { id: 8, name: 'Radiateur', zone: 'Chambre', zoneId: 3, type: 'chauffage', icon: 'radiator', state: false, status: 'OFFLINE', value: 20, unit: '°C' },
  { id: 9, name: 'Bureau LED', zone: 'Bureau', zoneId: 4, type: 'lumiere', icon: 'lightbulb', state: true, status: 'ONLINE', value: 65, unit: '%', power: 12 },
  { id: 10, name: 'PC fixe', zone: 'Bureau', zoneId: 4, type: 'prise', icon: 'desktop-tower', state: true, status: 'ONLINE', power: 320 },
  { id: 11, name: 'Ventilateur', zone: 'Bureau', zoneId: 4, type: 'ventilateur', icon: 'fan', state: true, status: 'ONLINE', value: 50, unit: '%', power: 45 },
  { id: 12, name: 'Porte garage', zone: 'Garage', zoneId: 5, type: 'serrure', icon: 'garage', state: false, status: 'ONLINE' },
  { id: 13, name: 'Serrure entrée', zone: 'Extérieur', zoneId: 6, type: 'serrure', icon: 'lock', state: true, status: 'ONLINE' },
  { id: 14, name: 'Caméra portail', zone: 'Extérieur', zoneId: 6, type: 'camera', icon: 'cctv', state: true, status: 'ONLINE' },
];

export interface Alert {
  id: number;
  type: 'FIRE' | 'GAS_LEAK' | 'INTRUSION' | 'WATER_LEAK' | 'HIGH_TEMP' | 'POWER_CUT';
  severity: 'CRITICAL' | 'WARNING' | 'INFO';
  zone: string;
  title: string;
  message: string;
  icon: IconKey;
  time: string;
  resolved: boolean;
}

export const alerts: Alert[] = [
  { id: 1, type: 'GAS_LEAK', severity: 'CRITICAL', zone: 'Cuisine', title: 'Niveau de gaz élevé', message: 'Le capteur de la cuisine a détecté 980 ppm.', icon: 'gas-cylinder', time: 'il y a 4 min', resolved: false },
  { id: 2, type: 'INTRUSION', severity: 'WARNING', zone: 'Extérieur', title: 'Mouvement détecté', message: 'Mouvement au portail à 21h32.', icon: 'motion-sensor', time: 'il y a 22 min', resolved: false },
  { id: 3, type: 'HIGH_TEMP', severity: 'WARNING', zone: 'Bureau', title: 'Température élevée', message: 'Le bureau a atteint 28°C.', icon: 'thermometer-alert', time: 'il y a 1 h', resolved: false },
  { id: 4, type: 'WATER_LEAK', severity: 'INFO', zone: 'Garage', title: 'Humidité anormale', message: 'Humidité du garage à 61%.', icon: 'water-alert', time: 'il y a 3 h', resolved: true },
  { id: 5, type: 'POWER_CUT', severity: 'INFO', zone: 'Maison', title: 'Micro-coupure secteur', message: 'Reprise automatique sur batterie.', icon: 'power-plug-off', time: 'hier', resolved: true },
];

/**
 * Règle appliquée par une scène : tous les appareils dont le `type` figure
 * dans `types` sont mis à l'état `state` (allumé/éteint, ou ouvert/fermé
 * pour les volets & serrures) lorsqu'on active la scène. C'est ce qui rend
 * une scène « concrète » — comme l'action rapide « Tout allumer / éteindre »
 * du tableau de bord — plutôt qu'un simple indicateur visuel.
 */
export interface SceneRule {
  types: Device['type'][];
  state: boolean;
}

export interface Scene {
  id: number;
  name: string;
  description: string;
  icon: IconKey;
  color: string;
  active: boolean;
  /** Actions concrètes appliquées aux appareils lors de l'activation. */
  rules: SceneRule[];
}

export const scenes: Scene[] = [
  {
    id: 1,
    name: 'Bonjour',
    description: 'Volets + lumières douces',
    icon: 'weather-sunset-up',
    color: '#E0A106',
    active: false,
    rules: [
      { types: ['lumiere', 'volet'], state: true },
      { types: ['chauffage'], state: false },
    ],
  },
  {
    id: 2,
    name: 'Absent',
    description: 'Tout éteint + verrouillage',
    icon: 'shield-home',
    color: '#2563EB',
    active: true,
    rules: [
      { types: ['lumiere', 'climatisation', 'ventilateur', 'chauffage', 'prise'], state: false },
      { types: ['serrure'], state: true },
    ],
  },
  {
    id: 3,
    name: 'Cinéma',
    description: 'Lumières et volets fermés',
    icon: 'movie-open',
    color: '#7C3AED',
    active: false,
    rules: [{ types: ['lumiere', 'volet'], state: false }],
  },
  {
    id: 4,
    name: 'Nuit',
    description: 'Verrouillage + tout en veille',
    icon: 'weather-night',
    color: '#03624C',
    active: false,
    rules: [
      { types: ['lumiere', 'climatisation', 'ventilateur', 'volet'], state: false },
      { types: ['serrure'], state: true },
    ],
  },
];

export interface Automation {
  id: number;
  name: string;
  description: string;
  icon: IconKey;
  enabled: boolean;
  trigger: string;
}

export const automations: Automation[] = [
  { id: 1, name: 'Anti-gaz', description: 'Coupe l’arrivée si gaz > 800 ppm', icon: 'gas-cylinder', enabled: true, trigger: 'Capteur gaz' },
  { id: 2, name: 'Éco chauffage', description: 'Baisse de 3°C la nuit', icon: 'thermometer', enabled: true, trigger: '23:00 → 06:00' },
  { id: 3, name: 'Présence simulée', description: 'Allume les lumières si absent', icon: 'home-account', enabled: false, trigger: 'Mode absent' },
  { id: 4, name: 'Arrosage auto', description: 'Si humidité sol < 30%', icon: 'sprinkler', enabled: true, trigger: 'Capteur humidité' },
];

// Consommation énergie (kWh) sur 7 jours
export const energyWeek: { label: string; value: number }[] = [
  { label: 'Lun', value: 12.4 },
  { label: 'Mar', value: 9.8 },
  { label: 'Mer', value: 14.1 },
  { label: 'Jeu', value: 11.2 },
  { label: 'Ven', value: 13.7 },
  { label: 'Sam', value: 16.9 },
  { label: 'Dim', value: 10.5 },
];

// Courbe de température sur la journée (°C)
export const temperatureDay: { label: string; value: number }[] = [
  { label: '06h', value: 19.2 },
  { label: '09h', value: 21.0 },
  { label: '12h', value: 23.4 },
  { label: '15h', value: 24.8 },
  { label: '18h', value: 23.9 },
  { label: '21h', value: 22.1 },
  { label: '00h', value: 20.4 },
];

export const energyStats = {
  today: 8.6, // kWh
  month: 248, // kWh
  cost: 41.2, // €
  trend: -12, // % vs hier
};
