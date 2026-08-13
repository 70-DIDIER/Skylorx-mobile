import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * Adresse du backend Skylorx (le même serveur Node que l'appli web SmartHouse).
 *
 * ⚠️  MODIFIE `apiUrl` dans app.json > expo > extra  (une seule source de vérité).
 * 
 * Pour production (EAS build), les variables d'environnement sont injectées via
 * `expo.extra` dans app.config.js ou via `EXPO_PUBLIC_API_URL` dans eas.json.
 *
 *  - URL Render (prod)  ex:  https://mon-backend.onrender.com     ← joignable partout
 *  - IP LAN du PC       ex:  http://192.168.1.10:3000             ← téléphone + PC même WiFi
 *  - Émulateur Android :     http://10.0.2.2:3000                 ← localhost du PC vu par l'émulateur
 *  - Web / iOS simu    :     http://localhost:3000
 *
 * `Platform.select` bascule automatiquement sur 10.0.2.2 pour l'émulateur Android
 * quand l'URL configurée pointe encore vers localhost.
 */

// Récupère la config depuis expo-constants (fonctionne en dev et prod avec EAS)
const extra = (Constants.expoConfig?.extra ?? {}) as { apiUrl?: string; wsUrl?: string };

// Fallback pour les variables d'environnement injectées au build (EXPO_PUBLIC_*)
const envApiUrl = process.env.EXPO_PUBLIC_API_URL;
const envWsUrl = process.env.EXPO_PUBLIC_WS_URL;

function normalize(url: string): string {
  const trimmed = url.trim().replace(/\/+$/, '');
  // L'émulateur Android ne peut pas joindre "localhost" (c'est lui-même) → 10.0.2.2
  if (Platform.OS === 'android' && /^https?:\/\/(localhost|127\.0\.0\.1)/i.test(trimmed)) {
    return trimmed.replace(/(localhost|127\.0\.0\.1)/i, '10.0.2.2');
  }
  return trimmed;
}

// Priorité: env var > app.json extra > fallback localhost
const rawApiUrl = envApiUrl ?? extra.apiUrl ?? 'http://localhost:3000';
const rawWsUrl = envWsUrl ?? extra.wsUrl ?? extra.apiUrl ?? 'http://localhost:3000';

export const API_URL = normalize(rawApiUrl);
export const WS_URL = normalize(rawWsUrl);
