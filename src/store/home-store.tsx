import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { io, type Socket } from 'socket.io-client';

import {
  scenes as initialScenes,
  type Alert,
  type Device,
  type Scene,
  type SensorSummary,
  type Zone,
} from '@/data/fake-data';
import {
  adaptActuator,
  adaptAlert,
  buildSensorSummary,
  buildZones,
  mergeLiveSensor,
  toBool,
} from '@/lib/adapters';
import {
  api,
  type ApiActuator,
  type ApiAlert,
  type ApiAutomation,
  type ApiSensorReading,
  type AutomationPayload,
} from '@/lib/api';
import { WS_URL } from '@/lib/config';
import { presentAlertNotification } from '@/lib/notifications';
import { storageGet, TOKEN_KEY, USER_KEY } from '@/lib/storage';
import { useAuth } from '@/store/auth-store';

const EMPTY_SENSORS: SensorSummary = {
  temperature: 0, humidity: 0, gas: 0, light: 0, airQuality: 'BON', power: 0, motion: false,
};

type HomeContextValue = {
  devices: Device[];
  zones: Zone[];
  scenes: Scene[];
  automations: ApiAutomation[];
  alerts: Alert[];
  sensorSummary: SensorSummary;
  loading: boolean;
  connected: boolean;
  esp32Online: boolean;
  refresh: () => void;
  toggleDevice: (id: number) => void;
  setDeviceState: (id: number, state: boolean) => void;
  setDeviceValue: (id: number, value: number) => void;
  addDevice: (device: Omit<Device, 'id'>) => void;
  activateScene: (id: number) => void;
  toggleAutomation: (id: number) => void;
  createAutomation: (payload: AutomationPayload) => Promise<void>;
  updateAutomation: (id: number, payload: AutomationPayload) => Promise<void>;
  deleteAutomation: (id: number) => Promise<void>;
  resolveAlert: (id: number) => void;
  activeDevices: number;
  totalPower: number;
  unresolvedAlerts: number;
  toggleAllOn: () => void;
  toggleAllOff: () => void;
  allOn: boolean;
  anyOn: boolean;
  anyPending: boolean;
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
  const [automations, setAutomations] = useState<ApiAutomation[]>([]);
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
      setAutomations(unwrap<ApiAutomation>(aut.value, 'automations'));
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

    const connectSocket = async () => {
      const t = (await storageGet(TOKEN_KEY)) ?? token;
      if (cancelled || !t) return;

      const userRaw = await storageGet(USER_KEY);
      const userId = userRaw ? (JSON.parse(userRaw)?.id ?? null) : null;
      if (cancelled) return;

      socket = io(WS_URL, {
        auth: { token: t, userId },
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        reconnectionAttempts: Infinity,
        timeout: 10000,
        autoConnect: true,
      });

      // Le serveur temps réel (Render free tier) peut être en veille ou hors
      // ligne : socket.io retente indéfiniment (reconnectionAttempts: Infinity).
      // On ne journalise l'échec qu'une seule fois par « série » de tentatives
      // pour ne pas spammer la console à chaque retry (toutes les ~1-5 s).
      let loggedConnectError = false;

      socket.on('connect', () => {
        loggedConnectError = false;
        if (!cancelled) setConnected(true);
      });
      socket.on('disconnect', (reason) => {
        if (!cancelled) setConnected(false);
        console.log('[WS] Disconnected:', reason);
      });
      socket.on('connect_error', (err) => {
        if (!loggedConnectError) {
          loggedConnectError = true;
          console.warn('[WS] Connection error (nouvelles tentatives en arrière-plan):', err.message);
        }
      });

      socket.on('sensor:update', (data: Record<string, unknown>) => {
        if (cancelled) return;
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
        if (cancelled) return;
        if (status === 'ONLINE') setEsp32Online(true);
        setReadings((prev) => prev.map((r) => (r.device_id === deviceId ? { ...r, status } : r)));
        setDevices((prev) => prev.map((d) => (d.id === deviceId ? { ...d, status } : d)));
      });

      socket.on('actuator:update', (data: Record<string, unknown>) => {
        if (cancelled) return;
        setDevices((prev) =>
          prev.map((d) => (d.id === (data.id as number) ? { ...d, state: toBool(data.state) } : d)),
        );
      });

      socket.on('alert:new', (data: ApiAlert) => {
        if (cancelled) return;
        const alert = adaptAlert(data);
        if (!knownAlertIds.current.has(alert.id)) {
          knownAlertIds.current.add(alert.id);
          setAlerts((prev) => [alert, ...prev]);
          presentAlertNotification(alert);
        }
      });

      socket.on('alert:resolved', ({ id }: { id: number }) => {
        if (cancelled) return;
        setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, resolved: true } : a)));
      });

      socket.on('device:online', ({ deviceIds }: { deviceIds?: number[] }) => {
        if (cancelled) return;
        setEsp32Online(true);
        const mark = <T extends { status: 'ONLINE' | 'OFFLINE' }>(item: T, id: number) =>
          !deviceIds || deviceIds.includes(id) ? { ...item, status: 'ONLINE' as const } : item;
        setReadings((prev) => prev.map((r) => mark(r, r.device_id)));
        setDevices((prev) => prev.map((d) => mark(d, d.id)));
      });
    };

    connectSocket();

    // Maintient un trafic sortant régulier sur le socket : sans ça, un proxy
    // intermédiaire (Render free tier, load balancer…) peut considérer la
    // connexion comme inactive et la couper silencieusement — le client reste
    // "connected" mais ne reçoit plus rien jusqu'au prochain ping/pong
    // engine.io. Même mécanisme que le dashboard web (SmartHouse).
    const keepAliveId = setInterval(() => {
      if (socket?.connected) socket.emit('esp32:keepalive');
    }, 2000);

    // En React Native, l'OS gèle les timers JS (donc le ping/pong d'engine.io)
    // quand l'appli passe en arrière-plan. Le socket redevient "zombie" au
    // retour au premier plan : `connected` reste à true côté client mais plus
    // aucun événement n'arrive, et il ne se reconnecte jamais tout seul (pas
    // de `disconnect` déclenché). Le web n'a pas ce problème (l'onglet ne se
    // fige pas), mais côté mobile il faut forcer une reconnexion + un
    // rafraîchissement HTTP à chaque retour au premier plan.
    let appState: AppStateStatus = AppState.currentState;
    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (/inactive|background/.test(appState) && nextState === 'active') {
        socket?.disconnect();
        socket?.connect();
        load();
      }
      appState = nextState;
    });

    return () => {
      cancelled = true;
      clearInterval(keepAliveId);
      appStateSub.remove();
      socket?.off('connect');
      socket?.off('disconnect');
      socket?.off('connect_error');
      socket?.off('sensor:update');
      socket?.off('device:status');
      socket?.off('actuator:update');
      socket?.off('alert:new');
      socket?.off('alert:resolved');
      socket?.off('device:online');
      socket?.disconnect();
      setConnected(false);
    };
  }, [token, load]);

  // ── Zones dérivées (appareils + relevés) ──────────────────────────────
  const zones = useMemo(() => buildZones(devices, readings), [devices, readings]);

  // Ref sur l'état courant des appareils : permet de calculer l'état cible
  // d'un toggle de façon synchrone et fiable, même quand plusieurs toggles
  // s'enchaînent dans le même tick (ex. « allume toutes les lumières »).
  // On ne peut pas se fier à une valeur affectée à l'intérieur de l'updater
  // de `setDevices` : React ne l'exécute de façon synchrone que pour la 1ʳᵉ
  // mise à jour d'un batch (optimisation « eager state »).
  const devicesRef = useRef<Device[]>(devices);
  useEffect(() => {
    devicesRef.current = devices;
  }, [devices]);

  // ── Actions ───────────────────────────────────────────────────────────
  const toggleDevice = useCallback((id: number) => {
    const current = devicesRef.current.find((d) => d.id === id);
    if (!current) return;
    const previousState = current.state;
    const next = !previousState;
    // Optimistic update
    devicesRef.current = devicesRef.current.map((d) => (d.id === id ? { ...d, state: next } : d));
    setDevices((prev) => prev.map((d) => (d.id === id ? { ...d, state: next } : d)));
    api.controlActuator(id, next).catch((err) => {
      const status = (err as { status?: number })?.status;
      if (status && status >= 400 && status < 500) {
        // Rollback to previous state
        devicesRef.current = devicesRef.current.map((d) =>
          d.id === id ? { ...d, state: previousState } : d,
        );
        setDevices((prev) => prev.map((d) => (d.id === id ? { ...d, state: previousState } : d)));
      }
    });
  }, []);

  const setDeviceState = useCallback((id: number, state: boolean) => {
    const current = devicesRef.current.find((d) => d.id === id);
    if (!current) return;
    if (current.state === state) return;
    const previousState = current.state;
    devicesRef.current = devicesRef.current.map((d) => (d.id === id ? { ...d, state } : d));
    setDevices((prev) => prev.map((d) => (d.id === id ? { ...d, state } : d)));
    api.controlActuator(id, state).catch((err) => {
      const status = (err as { status?: number })?.status;
      if (status && status >= 400 && status < 500) {
        // Rollback to previous state
        devicesRef.current = devicesRef.current.map((d) =>
          d.id === id ? { ...d, state: previousState } : d,
        );
        setDevices((prev) => prev.map((d) => (d.id === id ? { ...d, state: previousState } : d)));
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

  const reloadAutomations = useCallback(async () => {
    try {
      const res = await api.getAutomations();
      setAutomations(unwrap<ApiAutomation>(res, 'automations'));
    } catch {}
  }, []);

  const toggleAutomation = useCallback((id: number) => {
    setAutomations((prev) => prev.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a)));
    api.toggleAutomation(id).catch(() => {
      setAutomations((prev) => prev.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a)));
    });
  }, []);

  const createAutomation = useCallback(
    async (payload: AutomationPayload) => {
      await api.createAutomation(payload);
      await reloadAutomations();
    },
    [reloadAutomations],
  );

  const updateAutomation = useCallback(
    async (id: number, payload: AutomationPayload) => {
      await api.updateAutomation(id, payload);
      await reloadAutomations();
    },
    [reloadAutomations],
  );

  const deleteAutomation = useCallback(
    async (id: number) => {
      setAutomations((prev) => prev.filter((a) => a.id !== id));
      try {
        await api.deleteAutomation(id);
      } catch {
        await reloadAutomations();
      }
    },
    [reloadAutomations],
  );

  const resolveAlert = useCallback((id: number) => {
    setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, resolved: true } : a)));
    api.resolveAlert(id).catch(() => {});
  }, []);

  // Helper to sequence API calls with small delay to avoid rate limiting
  const sequenceControl = useCallback(async (deviceIds: number[], targetState: boolean) => {
    for (let i = 0; i < deviceIds.length; i++) {
      const id = deviceIds[i];
      const current = devicesRef.current.find((d) => d.id === id);
      if (!current || current.state === targetState) continue;
      
      const previousState = current.state;
      devicesRef.current = devicesRef.current.map((d) => (d.id === id ? { ...d, state: targetState } : d));
      setDevices((prev) => prev.map((d) => (d.id === id ? { ...d, state: targetState } : d)));
      
      try {
        await api.controlActuator(id, targetState);
      } catch (err) {
        const status = (err as { status?: number })?.status;
        if (status && status >= 400 && status < 500) {
          devicesRef.current = devicesRef.current.map((d) =>
            d.id === id ? { ...d, state: previousState } : d,
          );
          setDevices((prev) => prev.map((d) => (d.id === id ? { ...d, state: previousState } : d)));
        }
      }
      
      // Small delay between calls to avoid overwhelming the backend/ESP32
      if (i < deviceIds.length - 1) {
        await new Promise((r) => setTimeout(r, 100));
      }
    }
  }, []);

  const toggleAllOn = useCallback(() => {
    const onlineDevices = devicesRef.current.filter((d) => d.status === 'ONLINE' && !d.state);
    const deviceIds = onlineDevices.map((d) => d.id);
    sequenceControl(deviceIds, true);
  }, [sequenceControl]);

  const toggleAllOff = useCallback(() => {
    const onlineDevices = devicesRef.current.filter((d) => d.status === 'ONLINE' && d.state);
    const deviceIds = onlineDevices.map((d) => d.id);
    sequenceControl(deviceIds, false);
  }, [sequenceControl]);

  // Ref sur les scènes courantes, pour lire leurs règles au moment de l'activation
  // sans avoir à réabonner `activateScene` à chaque changement de `scenes`.
  const scenesRef = useRef<Scene[]>(scenes);
  useEffect(() => {
    scenesRef.current = scenes;
  }, [scenes]);

  // ── Scènes : action concrète (comme « Tout allumer / éteindre ») ──────
  // Applique les règles de la scène (par type d'appareil) aux appareils réels
  // via `sequenceControl`, au lieu de se contenter de marquer la scène
  // « active » sans effet — le backend n'ayant pas de notion de scène, tout
  // se joue ici côté mobile en pilotant directement les actionneurs.
  const activateScene = useCallback(
    (id: number) => {
      const scene = scenesRef.current.find((s) => s.id === id);
      setScenes((prev) => prev.map((s) => ({ ...s, active: s.id === id })));
      if (!scene?.rules?.length) return;

      (async () => {
        for (const rule of scene.rules) {
          const deviceIds = devicesRef.current
            .filter((d) => rule.types.includes(d.type) && d.status === 'ONLINE' && d.state !== rule.state)
            .map((d) => d.id);
          if (deviceIds.length > 0) await sequenceControl(deviceIds, rule.state);
        }
      })();
    },
    [sequenceControl],
  );

  const value = useMemo<HomeContextValue>(() => {
    const active = devices.filter((d) => d.state && d.status === 'ONLINE');
    const onlineDevices = devices.filter((d) => d.status === 'ONLINE');
    const allOnValue = onlineDevices.length > 0 && onlineDevices.every((d) => d.state);
    const anyOnValue = onlineDevices.some((d) => d.state);
    return {
      devices, zones, scenes, automations, alerts, sensorSummary,
      loading, connected, esp32Online,
      refresh: load,
      toggleDevice, setDeviceState, setDeviceValue, addDevice, activateScene, toggleAutomation,
      createAutomation, updateAutomation, deleteAutomation,
      resolveAlert,
      toggleAllOn, toggleAllOff,
      activeDevices: active.length,
      totalPower: active.reduce((sum, d) => sum + (d.power ?? 0), 0),
      unresolvedAlerts: alerts.filter((a) => !a.resolved).length,
      allOn: allOnValue,
      anyOn: anyOnValue,
      anyPending: false,
    };
  }, [
    devices, zones, scenes, automations, alerts, sensorSummary,
    loading, connected, esp32Online, load,
    toggleDevice, setDeviceState, setDeviceValue, addDevice, activateScene, toggleAutomation,
    createAutomation, updateAutomation, deleteAutomation, resolveAlert,
    toggleAllOn, toggleAllOff,
  ]);

  return <HomeContext value={value}>{children}</HomeContext>;
}

export function useHome(): HomeContextValue {
  const ctx = use(HomeContext);
  if (!ctx) throw new Error('useHome must be used inside HomeProvider');
  return ctx;
}
