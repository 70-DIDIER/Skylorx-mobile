import { API_URL } from './config';
import { storageGet, TOKEN_KEY } from './storage';

/**
 * Client HTTP minimaliste (fetch) vers le backend Skylorx.
 * Injecte le JWT stocké, gère JSON et remonte des erreurs lisibles.
 * Les formes de réponse reproduisent celles consommées par l'appli web.
 */

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
  auth = true,
): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (auth) {
    const token = await storageGet(TOKEN_KEY);
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body != null ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Impossible de joindre le serveur. Vérifiez la connexion et l’URL du backend.', 0);
  }

  const text = await res.text();
  const data = text ? safeJson(text) : null;

  if (!res.ok) {
    const msg =
      (data as { message?: string; error?: string })?.message ??
      (data as { error?: string })?.error ??
      `Erreur ${res.status}`;
    throw new ApiError(msg, res.status);
  }
  return data as T;
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

// ── Types backend (sous-ensemble utilisé par le mobile) ─────────────────

export interface ApiUser {
  id: number;
  email: string;
  name?: string;
  prenom?: string;
  nom?: string;
  role?: 'ADMIN' | 'USER' | 'GUEST';
}

export interface ApiActuator {
  id: number;
  name: string;
  zone?: string;
  room?: string;
  type?: string;
  state?: boolean | 'on' | 'off';
  status?: 'ONLINE' | 'OFFLINE';
}

export interface ApiSensorReading {
  device_id: number;
  device_name: string;
  zone: string;
  signal_type?: string;
  data_type?: string;
  unit?: string;
  status: 'ONLINE' | 'OFFLINE';
  temperature?: number;
  humidity?: number;
  gas_ppm?: number;
  air_quality?: number;
  motion?: boolean;
  light_lux?: number;
  water_leak?: boolean;
  recorded_at?: string;
}

export interface ApiAlert {
  id: number;
  type: 'FIRE' | 'GAS_LEAK' | 'INTRUSION' | 'WATER_LEAK' | 'HIGH_TEMP' | 'POWER_CUT';
  severity: 'CRITICAL' | 'WARNING' | 'INFO';
  zone?: string;
  message?: string;
  resolved?: boolean;
  created_at?: string;
  createdAt?: string;
  device_name?: string;
}

export type TriggerType = 'SENSOR_THRESHOLD' | 'TIME_BASED' | 'DEVICE_STATUS';
export type ConditionOp = 'GT' | 'LT' | 'EQ' | 'GTE' | 'LTE';

export interface ApiAutomation {
  id: number;
  name: string;
  description?: string;
  trigger_type?: TriggerType;
  trigger_device_id?: number;
  trigger_device_name?: string;
  trigger_field?: string;
  trigger_condition?: ConditionOp;
  trigger_value?: number;
  trigger_time?: string;
  action_all_devices?: boolean;
  action_device_id?: number;
  action_device_name?: string;
  action_state?: boolean;
  action_duration_seconds?: number;
  enabled?: boolean;
  last_triggered_at?: string;
  created_at?: string;
}

/**
 * Payload envoyé au backend pour créer / modifier une automation.
 * Réplique exactement le contrat de l'appli web (SmartHouse).
 */
export interface AutomationPayload {
  name: string;
  description?: string;
  trigger_type: TriggerType;
  trigger_device_id?: number;
  trigger_field?: string;
  trigger_condition?: ConditionOp;
  trigger_value?: number;
  trigger_time?: string;
  action_all_devices?: boolean;
  action_device_id?: number;
  action_state: boolean;
  action_duration_seconds?: number;
  enabled?: boolean;
}

/** Appareil générique (capteur INPUT ou actionneur OUTPUT) — endpoint /api/devices. */
export interface ApiDevice {
  id: number;
  name: string;
  type: 'INPUT' | 'OUTPUT';
  status: 'ONLINE' | 'OFFLINE';
  zone?: string;
  description?: string;
  signal_type?: string;
  data_type?: string;
  unit?: string;
  min_value?: number;
  max_value?: number;
}

// ── Énergie / consommation (mêmes formes que l'appli web SmartHouse) ────

export interface ApiEnergyTimelineBucket {
  period_start: string;
  total_wh: number;
  total_kwh: number;
  avg_power_w: number;
}

export interface ApiEnergyDeviceBreakdown {
  device_id: number;
  device_name: string;
  zone: string;
  total_wh: number;
  total_kwh: number;
  avg_power_w: number;
  reading_count: number;
  share_pct: number;
}

export interface ApiEnergyStats {
  from: string;
  to: string;
  trunc: 'hour' | 'day' | 'month';
  trunc_label?: string;
  summary: { total_wh: number; total_kwh: number; device_count: number };
  timeline: ApiEnergyTimelineBucket[];
  by_device: ApiEnergyDeviceBreakdown[];
}

// ── Endpoints ───────────────────────────────────────────────────────────

export const api = {
  login: (email: string, password: string) =>
    request<{ token?: string; access_token?: string; user?: ApiUser } & ApiUser>(
      'POST',
      '/api/auth/login',
      { email, password },
      false,
    ),

  getMe: () => request<{ user?: ApiUser } & ApiUser>('GET', '/api/auth/me'),

  getActuators: () =>
    request<{ actuators?: ApiActuator[] } | ApiActuator[]>('GET', '/api/actuators'),

  controlActuator: (device_id: number, state: boolean) =>
    request<unknown>('POST', '/api/actuators/command', { device_id, state }),

  getSensorSummary: () =>
    request<{ readings?: ApiSensorReading[] }>('GET', '/api/sensors/summary'),

  getSensorLatest: () =>
    request<Record<string, unknown>>('GET', '/api/sensors/latest'),

  getSensorHistory: (fromISO: string, toISO: string, limit = 200) =>
    request<{ readings?: ApiSensorReading[] } | ApiSensorReading[]>(
      'GET',
      `/api/sensors/history?from=${encodeURIComponent(fromISO)}&to=${encodeURIComponent(toISO)}&limit=${limit}`,
    ),

  getAlerts: () => request<{ alerts?: ApiAlert[] } | ApiAlert[]>('GET', '/api/alerts'),

  resolveAlert: (id: number) => request<unknown>('PATCH', `/api/alerts/${id}/resolve`),

  getDevices: () =>
    request<{ devices?: ApiDevice[] } | ApiDevice[]>('GET', '/api/devices'),

  getAutomations: () =>
    request<{ automations?: ApiAutomation[] } | ApiAutomation[]>('GET', '/api/automations'),

  createAutomation: (payload: AutomationPayload) =>
    request<{ automation?: ApiAutomation }>('POST', '/api/automations', payload),

  updateAutomation: (id: number, payload: AutomationPayload) =>
    request<{ automation?: ApiAutomation }>('PUT', `/api/automations/${id}`, payload),

  deleteAutomation: (id: number) =>
    request<unknown>('DELETE', `/api/automations/${id}`),

  toggleAutomation: (id: number) =>
    request<{ automation?: ApiAutomation }>('PATCH', `/api/automations/${id}/toggle`),

  getServerTime: () =>
    request<{ hhmm?: string; timezone?: string }>('GET', '/api/time'),

  getEnergyStats: (fromISO: string, toISO: string, deviceId?: number) =>
    request<ApiEnergyStats>(
      'GET',
      `/api/energy?from=${encodeURIComponent(fromISO)}&to=${encodeURIComponent(toISO)}${
        deviceId ? `&device_id=${deviceId}` : ''
      }`,
    ),
};
