import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { io, type Socket } from 'socket.io-client';

import {
  scenes as initialScenes,
  type Alert,
  type Automation,
  type Device,
  type Scene,
  type SensorSummary,
  type Zone,
} from '@/data/fake-data';
import {
  adaptActuator,
  adaptAlert,
  adaptAutomation,
  buildSensorSummary,
  buildZones,
  mergeLiveSensor,
  toBool,
} from '@/lib/adapters';
import { api, type ApiActuator, type ApiAlert, type ApiAutomation, type ApiSensorReading } from '@/lib/api';
import { WS_URL } from '@/lib/config';
import { storageGet, TOKEN_KEY } from '@/lib/storage';
import { useAuth } from '@/store/auth-store';

const EMPTY_SENSORS: SensorSummary = {
  temperature: 0, humidity: 0, gas: 0, light: 0, airQuality: 'BON', power: 0, motion: false,
};

type HomeContextValue = {
  devices: Device[];
  zones: Zone[];
  scenes: Scene[];
  automations: Automation[];
  alerts: Alert[];
  sensorSummary: SensorSummary;
  loading: boolean;
  connected: boolean;
  esp32Online: boolean;
  refresh: () => void;
  toggleDevice: (id: number) => void;
  setDeviceValue: (id: number, value: number) => void;
  addDevice: (device: Omit<Device, 'id'>) => void;
  activateScene: (id: number) => void;
  toggleAutomation: (id: number) => void;
  resolveAlert: (id: number) => void;
  addAlert: (alert: Omit<Alert, 'id'>) => Alert;
  activeDevices: number;
  totalPower: number;
  unresolvedAlerts: number;
};

const HomeContext = createContext<HomeContextValue | null>(null);

function unwrap<T>(res: { [k: string]: unknown } | T[], key: string): T[] {
  if (Array.isArray(res)) return res as T[];
  const inner = (res as Record<string, unknown>)?.[key];
  return Array.isArray(inner) ? (inner as T[]) : [];
}

export function HomeProvider({ children }: { children: ReactNode }) {
  const { token } = useAuth();

  const [devices, setDevices] = useState<Device[]>([]);
  const [readings, setReadings] = useState<ApiSensorReading[]>([]);
  const [automations, setAutomations] = useState<Automation[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [scenes, setScenes] = useState<Scene[]>(initialScenes);
  const [sensorSummary, setSensorSummary] = useState<SensorSummary>(EMPTY_SENSORS);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [esp32Online, setEsp32Online] = useState(false);
  const knownAlertIds = useRef(new Set<number>());

  // ── Chargement initial (HTTP) ─────────────────────────────────────────
  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    const [act, sum, alr, aut, latest] = await Promise.allSettled([
      api.getActuators(),
      api.getSensorSummary(),
      api.getAlerts(),
      api.getAutomations(),
      api.getSensorLatest(),
    ]);

    if (act.status === 'fulfilled') {
      setDevices(unwrap<ApiActuator>(act.value, 'actuators').map(adaptActuator));
    }
    let sumReadings: ApiSensorReading[] = [];
    if (sum.status === 'fulfilled') {
      sumReadings = sum.value.readings ?? [];
      setReadings(sumReadings);
      setSensorSummary(buildSensorSummary(sumReadings));
      if (sumReadings.some((r) => r.status === 'ONLINE')) setEsp32Online(true);
    }
    if (latest.status === 'fulfilled' && latest.value) {
      setSensorSummary((p) => mergeLiveSensor(p, latest.value as Record<string, unknown>));
      setEsp32Online(true);
    }
    if (alr.status === 'fulfilled') {
      const list = unwrap<ApiAlert>(alr.value, 'alerts').map(adaptAlert);
      list.forEach((a) => knownAlertIds.current.add(a.id));
      setAlerts(list);
    }
    if (aut.status === 'fulfilled') {
      setAutomations(unwrap<ApiAutomation>(aut.value, 'automations').map(adaptAutomation));
    }
    setLoading(false);
  }, [token]);

  useEffect(() => {
    if (!token) {
      setDevices([]); setReadings([]); setAlerts([]); setAutomations([]);
      setSensorSummary(EMPTY_SENSORS); setLoading(false);
      knownAlertIds.current.clear();
      return;
    }
    load();
  }, [token, load]);

  // ── Temps réel (socket.io) ────────────────────────────────────────────
  useEffect(() => {
    if (!token) return;
    let socket: Socket | null = null;
    let cancelled = false;

    (async () => {
      const t = (await storageGet(TOKEN_KEY)) ?? token;
      if (cancelled) return;
      socket = io(WS_URL, {
        auth: { token: t },
        transports: ['polling', 'websocket'],
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        reconnectionAttempts: Infinity,
      });

      socket.on('connect', () => setConnected(true));
      socket.on('disconnect', () => setConnected(false));

      socket.on('sensor:update', (data: Record<string, unknown>) => {
        setEsp32Online(true);
        setSensorSummary((p) => mergeLiveSensor(p, data));
        const deviceId = data.deviceId as number;
        setReadings((prev) =>
          prev.map((r) =>
            r.device_id === deviceId
              ? {
                  ...r,
                  status: 'ONLINE',
                  temperature: (data.temperature as number) ?? r.temperature,
                  humidity: (data.humidity as number) ?? r.humidity,
                  gas_ppm: (data.gas_ppm as number) ?? r.gas_ppm,
                  air_quality: (data.air_quality as number) ?? r.air_quality,
                  motion: (data.motion as boolean) ?? r.motion,
                  light_lux: (data.light_lux as number) ?? r.light_lux,
                }
              : r,
          ),
        );
      });

      socket.on('device:status', ({ deviceId, status }: { deviceId: number; status: 'ONLINE' | 'OFFLINE' }) => {
        if (status === 'ONLINE') setEsp32Online(true);
        setReadings((prev) => prev.map((r) => (r.device_id === deviceId ? { ...r, status } : r)));
        setDevices((prev) => prev.map((d) => (d.id === deviceId ? { ...d, status } : d)));
      });

      socket.on('actuator:update', (data: Record<string, unknown>) => {
        setDevices((prev) =>
          prev.map((d) => (d.id === (data.id as number) ? { ...d, state: toBool(data.state) } : d)),
        );
      });

      socket.on('alert:new', (data: ApiAlert) => {
        const alert = adaptAlert(data);
        if (!knownAlertIds.current.has(alert.id)) {
          knownAlertIds.current.add(alert.id);
          setAlerts((prev) => [alert, ...prev]);
        }
      });

      socket.on('alert:resolved', ({ id }: { id: number }) => {
        setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, resolved: true } : a)));
      });

      socket.on('device:online', ({ deviceIds }: { deviceIds?: number[] }) => {
        setEsp32Online(true);
        const mark = <T extends { status: 'ONLINE' | 'OFFLINE' }>(item: T, id: number) =>
          !deviceIds || deviceIds.includes(id) ? { ...item, status: 'ONLINE' as const } : item;
        setReadings((prev) => prev.map((r) => mark(r, r.device_id)));
        setDevices((prev) => prev.map((d) => mark(d, d.id)));
      });
    })();

    return () => {
      cancelled = true;
      socket?.disconnect();
      setConnected(false);
    };
  }, [token]);

  // ── Zones dérivées (appareils + relevés) ──────────────────────────────
  const zones = useMemo(() => buildZones(devices, readings), [devices, readings]);

  // ── Actions ───────────────────────────────────────────────────────────
  const toggleDevice = useCallback((id: number) => {
    let next = false;
    setDevices((prev) =>
      prev.map((d) => {
        if (d.id !== id) return d;
        next = !d.state;
        return { ...d, state: next };
      }),
    );
    api.controlActuator(id, next).catch((err) => {
      const status = (err as { status?: number })?.status;
      if (status && status >= 400 && status < 500) {
        setDevices((prev) => prev.map((d) => (d.id === id ? { ...d, state: !next } : d)));
      }
    });
  }, []);

  const setDeviceValue = useCallback((id: number, value: number) => {
    setDevices((prev) => prev.map((d) => (d.id === id ? { ...d, value } : d)));
  }, []);

  const addDevice = useCallback((device: Omit<Device, 'id'>) => {
    setDevices((prev) => [
      { ...device, id: prev.reduce((max, d) => Math.max(max, d.id), 0) + 1 },
      ...prev,
    ]);
  }, []);

  const activateScene = useCallback((id: number) => {
    setScenes((prev) => prev.map((s) => ({ ...s, active: s.id === id })));
  }, []);

  const toggleAutomation = useCallback((id: number) => {
    setAutomations((prev) => prev.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a)));
    api.toggleAutomation(id).catch(() => {
      setAutomations((prev) => prev.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a)));
    });
  }, []);

  const resolveAlert = useCallback((id: number) => {
    setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, resolved: true } : a)));
    // Ne remonte au backend que les alertes réelles (id numérique du serveur, pas les simulations locales).
    if (id < 1e12) api.resolveAlert(id).catch(() => {});
  }, []);

  const addAlert = useCallback((alert: Omit<Alert, 'id'>) => {
    const created: Alert = { ...alert, id: Date.now() };
    setAlerts((prev) => [created, ...prev]);
    return created;
  }, []);

  const value = useMemo<HomeContextValue>(() => {
    const active = devices.filter((d) => d.state && d.status === 'ONLINE');
    return {
      devices, zones, scenes, automations, alerts, sensorSummary,
      loading, connected, esp32Online,
      refresh: load,
      toggleDevice, setDeviceValue, addDevice, activateScene, toggleAutomation,
      resolveAlert, addAlert,
      activeDevices: active.length,
      totalPower: active.reduce((sum, d) => sum + (d.power ?? 0), 0),
      unresolvedAlerts: alerts.filter((a) => !a.resolved).length,
    };
  }, [
    devices, zones, scenes, automations, alerts, sensorSummary,
    loading, connected, esp32Online, load,
    toggleDevice, setDeviceValue, addDevice, activateScene, toggleAutomation, resolveAlert, addAlert,
  ]);

  return <HomeContext value={value}>{children}</HomeContext>;
}

export function useHome(): HomeContextValue {
  const ctx = use(HomeContext);
  if (!ctx) throw new Error('useHome must be used inside HomeProvider');
  return ctx;
}
