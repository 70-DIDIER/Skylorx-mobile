import type { IconName } from '@/components/ui/icon';

import type { ApiEnergyTimelineBucket } from './api';

/**
 * Prévision de consommation — régression linéaire (OLS) sur les compteurs
 * `total_wh` de la timeline renvoyée par `GET /api/energy`, + correction de
 * saisonnalité par jour de la semaine pour les séries journalières.
 *
 * Portage fidèle de la logique client-side de l'appli web (SmartHouse ›
 * src/pages/Energie.tsx) : il n'existe aucun endpoint de prévision côté
 * backend, tout est calculé ici à partir de l'historique brut.
 */

export interface Prediction {
  label: string;
  wh: number;
  date: Date;
}

export interface PredResult {
  predictions: Prediction[];
  totalPredWh: number;
  slopePct: number;
  direction: 'up' | 'down' | 'stable';
  confidence: 'low' | 'medium' | 'high';
  horizon: number;
  trunc: string;
}

function linReg(pts: { x: number; y: number }[]): { slope: number; intercept: number } | null {
  const n = pts.length;
  if (n < 2) return null;
  const sx = pts.reduce((s, p) => s + p.x, 0);
  const sy = pts.reduce((s, p) => s + p.y, 0);
  const sxy = pts.reduce((s, p) => s + p.x * p.y, 0);
  const sx2 = pts.reduce((s, p) => s + p.x * p.x, 0);
  const d = n * sx2 - sx * sx;
  if (d === 0) return null;
  const slope = (n * sxy - sx * sy) / d;
  return { slope, intercept: (sy - slope * sx) / n };
}

/**
 * Construit une prévision à partir de la timeline historique.
 * Nécessite au moins 3 points. Retourne `null` sinon (pas assez de données).
 * Le horizon est fixe : 24 buckets pour une granularité horaire, 7 pour une
 * granularité journalière. Ne gère pas la granularité mensuelle (le caller
 * doit masquer la section prévision quand `trunc === 'month'`).
 */
export function buildPrediction(timeline: ApiEnergyTimelineBucket[], trunc: string): PredResult | null {
  if (timeline.length < 3) return null;
  const pts = timeline.map((b, i) => ({ x: i, y: b.total_wh }));
  const reg = linReg(pts);
  if (!reg) return null;

  const n = pts.length;
  const avg = pts.reduce((s, p) => s + p.y, 0) / n;
  const horizon = trunc === 'hour' ? 24 : 7;

  // Facteurs de saisonnalité par jour de semaine (uniquement en granularité jour, ≥7 points).
  const dowFactors: Record<number, number> = {};
  if (trunc === 'day' && n >= 7) {
    const byDow: Record<number, number[]> = {};
    timeline.forEach((b) => {
      const dow = new Date(b.period_start).getDay();
      if (!byDow[dow]) byDow[dow] = [];
      byDow[dow].push(b.total_wh);
    });
    Object.entries(byDow).forEach(([dow, vals]) => {
      const mean = vals.reduce((s, v) => s + v, 0) / vals.length;
      dowFactors[+dow] = avg > 0 ? mean / avg : 1;
    });
  }

  const lastDate = new Date(timeline[timeline.length - 1].period_start);

  const predictions: Prediction[] = Array.from({ length: horizon }, (_, i) => {
    const x = n + i;
    const trend = Math.max(0, reg.slope * x + reg.intercept);
    const date = new Date(lastDate);
    if (trunc === 'hour') date.setHours(date.getHours() + i + 1);
    else date.setDate(date.getDate() + i + 1);
    const factor = trunc === 'day' ? (dowFactors[date.getDay()] ?? 1) : 1;
    const label =
      trunc === 'hour'
        ? date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
        : date.toLocaleDateString('fr-FR', { weekday: 'short', day: '2-digit' });
    return { label, wh: trend * factor, date };
  });

  const totalPredWh = predictions.reduce((s, p) => s + p.wh, 0);
  const slopePct = avg > 0 ? (reg.slope / avg) * 100 : 0;
  const direction: PredResult['direction'] = Math.abs(slopePct) < 2 ? 'stable' : slopePct > 0 ? 'up' : 'down';
  const confidence: PredResult['confidence'] = n >= 14 ? 'high' : n >= 7 ? 'medium' : 'low';

  return { predictions, totalPredWh, slopePct, direction, confidence, horizon, trunc };
}

/** Tarif forfaitaire FCFA/kWh (aucun endpoint de tarification côté backend). */
export const PRICE_XOF_KWH = 150;

export function whToXOF(wh: number): number {
  return (wh / 1000) * PRICE_XOF_KWH;
}

export function fmtXOF(wh: number): string {
  return `${Math.round(whToXOF(wh)).toLocaleString('fr-FR')} FCFA`;
}

export interface Advice {
  icon: IconName;
  tone: 'warn' | 'ok' | 'info';
  message: string;
}

/** Conseils générés par règles simples à partir de la prévision + historique. */
export function buildAdvice(pred: PredResult, timeline: ApiEnergyTimelineBucket[]): Advice[] {
  const advice: Advice[] = [];
  const avgHistWh = timeline.reduce((s, b) => s + b.total_wh, 0) / (timeline.length || 1);

  if (pred.direction === 'up') {
    advice.push({
      icon: 'trending-up',
      tone: 'warn',
      message: `Consommation en hausse de ${Math.abs(pred.slopePct).toFixed(0)} % — vérifiez les appareils laissés allumés ou en veille inutilement.`,
    });
  } else if (pred.direction === 'down') {
    advice.push({
      icon: 'trending-down',
      tone: 'ok',
      message: `Consommation en baisse de ${Math.abs(pred.slopePct).toFixed(0)} % — bien joué, continuez ainsi !`,
    });
  } else {
    advice.push({
      icon: 'trending-neutral',
      tone: 'info',
      message: "Consommation stable — jetez un œil aux appareils les plus gourmands ci-dessous pour optimiser davantage.",
    });
  }

  if (pred.trunc !== 'hour' && avgHistWh > 0) {
    const monthlyWh = avgHistWh * 30;
    advice.push({
      icon: 'calendar-month-outline',
      tone: 'info',
      message: `Au rythme actuel, la facture mensuelle estimée est d'environ ${(monthlyWh / 1000).toFixed(1)} kWh (~${fmtXOF(monthlyWh)}).`,
    });
  }

  const peak = [...timeline].sort((a, b) => b.total_wh - a.total_wh)[0];
  if (peak && avgHistWh > 0 && peak.total_wh > avgHistWh * 1.25) {
    const label =
      pred.trunc === 'hour'
        ? new Date(peak.period_start).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
        : new Date(peak.period_start).toLocaleDateString('fr-FR', { weekday: 'long', day: '2-digit', month: 'short' });
    advice.push({
      icon: 'alert-circle-outline',
      tone: 'warn',
      message: `Pic de consommation détecté : ${label} (${(peak.total_wh / 1000).toFixed(2)} kWh), bien au-dessus de la moyenne.`,
    });
  }

  return advice;
}
