import type { Device } from '@/data/fake-data';

/**
 * Couche NLP de l'assistant vocal — portée à l'identique depuis l'appli web
 * (SmartHouse `src/hooks/useVoiceControl.ts`) pour garder exactement le même
 * comportement de compréhension des commandes. Adaptée au modèle `Device`
 * du mobile (`zone` string au lieu de `room`).
 */

// ── Normalisation ─────────────────────────────────────────────────────────────

export function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // enlève les accents
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const ACTION_ON = new Set([
  'allume', 'allumer', 'ouvre', 'ouvrir', 'active', 'activer', 'demarre', 'demarrer',
  'mets', 'mettre', 'enclenche', 'enclencher', 'branche', 'brancher', 'monte', 'monter',
  'lance', 'lancer', 'pousse', 'pousser', 'start', 'on', 'ouvrer', 'allumez',
]);
const ACTION_OFF = new Set([
  'eteins', 'eteindre', 'ferme', 'fermer', 'desactive', 'desactiver', 'arrete', 'arreter',
  'coupe', 'couper', 'stop', 'stoppe', 'stopper', 'baisse', 'baisser', 'debranche',
  'debrancher', 'off', 'down', 'eteignez', 'coupez', 'fermez',
]);
const GREET_WORDS = new Set([
  'bonjour', 'bonsoir', 'salut', 'hello', 'hey', 'home', 'smarthome', 'maison', 'coucou', 'hi',
]);
const STATUS_WORDS = new Set([
  'etat', 'status', 'allume', 'allumee', 'eteint', 'eteinte', 'marche', 'arret',
  'active', 'activee', 'combien', 'quoi', 'comment', 'quel', 'quelle',
]);

// ── Mots de réveil ────────────────────────────────────────────────────────────

export const WAKE_PHRASES = [
  'hey home', 'ok home', 'bonjour home', 'salut home', 'bonsoir home',
  'ok maison', 'bonjour maison', 'hey maison', 'salut maison',
  'smarthome', 'smart home',
];

export function containsWakeWord(transcript: string): boolean {
  const n = norm(transcript);
  return WAKE_PHRASES.some((p) => n.includes(norm(p)));
}

/** Extrait la commande qui suit le mot de réveil dans une même phrase. */
export function extractCommandAfterWake(transcript: string): string {
  const n = norm(transcript);
  for (const phrase of WAKE_PHRASES) {
    const idx = n.indexOf(norm(phrase));
    if (idx !== -1) {
      const after = n.slice(idx + norm(phrase).length).trim();
      if (after.length > 2) return after;
    }
  }
  return '';
}

// ── Détection appareils / actions ─────────────────────────────────────────────

const DEVICE_GROUPS: [string, string[]][] = [
  ['lumiere', ['lumiere', 'lampe', 'lamp', 'light', 'led', 'eclairage', 'spot', 'lustres', 'lumieres', 'lampes', 'spots', 'eclaire']],
  ['ventilateur', ['ventilateur', 'ventilo', 'fan', 'brasseur', 'ventilateurs', 'climatiseur', 'clim', 'climatisation', 'ac']],
  ['chauffage', ['chauffage', 'radiateur', 'chauffe', 'chaleur', 'chauffer']],
  ['alarme', ['alarme', 'alerte', 'sirene', 'securite', 'sonnerie', 'alarmes']],
  ['prise', ['prise', 'multiprise', 'socket', 'plug', 'prises']],
];

function detectAction(words: string[]): 'on' | 'off' | null {
  for (const w of words) {
    if (ACTION_ON.has(w)) return 'on';
    if (ACTION_OFF.has(w)) return 'off';
  }
  return null;
}

function matchedDeviceGroups(words: string[]): string[] {
  return DEVICE_GROUPS.filter(([, syns]) => syns.some((s) => words.includes(s))).map(([g]) => g);
}

function deviceGroupSynonyms(group: string): string[] {
  return DEVICE_GROUPS.find(([g]) => g === group)?.[1] ?? [];
}

export interface VoiceParseResult {
  action: 'on' | 'off' | null;
  targets: Device[];
  isGreeting: boolean;
  isStatus: boolean;
  isAll: boolean;
  matchedZones: string[];
  matchedGroups: string[];
}

export function parseCommand(transcript: string, devices: Device[]): VoiceParseResult {
  const words = norm(transcript).split(' ');
  const action = detectAction(words);
  const isGreeting = words.some((w) => GREET_WORDS.has(w)) && action === null;
  const isStatus = words.some((w) => STATUS_WORDS.has(w)) && action === null;
  const isAll = words.some((w) => ['tout', 'tous', 'toutes', 'all', 'partout'].includes(w));
  const groups = matchedDeviceGroups(words);
  const allZones = [...new Set(devices.map((d) => norm(d.zone || '')).filter(Boolean))];
  const matchedZones = allZones.filter((z) =>
    z.split(' ').some((zw) => zw.length > 2 && words.some((w) => w.includes(zw) || zw.includes(w))),
  );

  let targets: Device[];
  if (isAll && groups.length === 0) {
    // "tout/tous/toutes" without specific group → all devices
    targets = devices;
  } else if (isAll && groups.length > 0) {
    // "tout/tous/toutes" + specific group (e.g., "toutes les lumières") → only that group
    const groupSynonyms = groups.flatMap(g => deviceGroupSynonyms(g));
    targets = devices.filter(d => {
      const aName = norm(d.name);
      return groupSynonyms.some(s => aName.includes(s));
    });
  } else {
    targets = devices.filter((d) => {
      const aName = norm(d.name);
      const aZone = norm(d.zone || '');
      const nameMatchGroup = groups.some((g) => deviceGroupSynonyms(g).some((s) => aName.includes(s)));
      const nameMatchWord = words.some((w) => w.length > 3 && aName.includes(w));
      const nameMatch = nameMatchGroup || nameMatchWord;
      const zoneMatch = matchedZones.some((z) => aZone.includes(z) || z.includes(aZone));
      if (groups.length > 0 && matchedZones.length > 0) return nameMatch && zoneMatch;
      if (groups.length > 0) return nameMatch;
      if (matchedZones.length > 0) return zoneMatch;
      return false;
    });
  }

  return { action, targets, isGreeting, isStatus, isAll, matchedZones, matchedGroups: groups };
}

// ── Types partagés avec l'UI ──────────────────────────────────────────────────

export interface ActionChip {
  name: string;
  zone: string;
  state: boolean;
}

export interface Exchange {
  id: string;
  userText: string;
  reply: string;
  actions: ActionChip[];
  ts: Date;
  fromWake?: boolean;
}

export function makeId(): string {
  return Math.random().toString(36).slice(2);
}
