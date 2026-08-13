import * as Haptics from 'expo-haptics';
import * as Speech from 'expo-speech';
import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent,
  type ExpoSpeechRecognitionErrorEvent,
  type ExpoSpeechRecognitionResultEvent,
} from 'expo-speech-recognition';
import { useCallback, useEffect, useRef, useState } from 'react';

import {
  containsWakeWord,
  extractCommandAfterWake,
  makeId,
  parseCommand,
  type ActionChip,
  type Exchange,
} from '@/lib/voice-nlp';
import { useHome } from '@/store/home-store';

type Mode = 'off' | 'command' | 'wake';

const COMMAND_TIMEOUT_MS = 7000;

export function useVoiceControl() {
  const { devices, setDeviceState } = useHome();

  const [listening, setListening] = useState(false);
  const [wakeActive, setWakeActive] = useState(false);
  const [wakeHeard, setWakeHeard] = useState(false);
  const [interim, setInterim] = useState('');
  const [history, setHistory] = useState<Exchange[]>([]);
  const [lastExchange, setLastExchange] = useState<Exchange | null>(null);
  const [supported, setSupported] = useState(true);

  // Refs
  const modeRef = useRef<Mode>('off');
  const runningRef = useRef(false);
  const pendingRef = useRef<Mode | null>(null);
  const wakeActiveRef = useRef(false);
  const gotFinalRef = useRef(false);
  const timedOutRef = useRef(false);
  const wakeTriggeredRef = useRef(false);
  const commandFromWakeRef = useRef(false);
  const nextAfterWakeRef = useRef<(() => void) | null>(null);
  const cmdTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wakeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const grantedRef = useRef(false);
  const handlersRef = useRef<{
    onResult: (ev: ExpoSpeechRecognitionResultEvent) => void;
    onEnd: () => void;
    onError: (ev: ExpoSpeechRecognitionErrorEvent) => void;
  } | null>(null);

  // Check support on mount
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const available = ExpoSpeechRecognitionModule.isRecognitionAvailable?.() ?? true;
        if (mounted) setSupported(available);
      } catch {
        if (mounted) setSupported(true);
      }
    })();
    return () => { mounted = false; };
  }, []);

  // Cleanup all timers on unmount
  useEffect(() => {
    return () => {
      wakeActiveRef.current = false;
      if (wakeTimerRef.current) clearTimeout(wakeTimerRef.current);
      if (cmdTimeoutRef.current) clearTimeout(cmdTimeoutRef.current);
      try { ExpoSpeechRecognitionModule.abort(); } catch {}
      Speech.stop();
    };
  }, []);

  const pushExchange = useCallback((ex: Exchange) => {
    setHistory((prev) => [...prev, ex]);
    setLastExchange(ex);
  }, []);

  const chime = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  }, []);

  const speak = useCallback((text: string, onDone?: () => void) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      onDone?.();
    };
    try {
      Speech.stop();
      Speech.speak(text, {
        language: 'fr-FR',
        rate: 1.02,
        pitch: 1.05,
        onDone: finish,
        onStopped: finish,
        onError: finish,
      });
    } catch {
      finish();
      return;
    }
    setTimeout(finish, Math.min(9000, 1400 + text.length * 85));
  }, []);

  const handleTranscript = useCallback(
    (transcript: string, fromWake = false, onDone?: () => void) => {
      if (!transcript.trim()) {
        onDone?.();
        return;
      }

      const parsed = parseCommand(transcript, devices);
      let reply: string;
      const chips: ActionChip[] = [];

      if (parsed.isGreeting) {
        const hour = new Date().getHours();
        const greet = hour < 18 ? 'Bonjour' : 'Bonsoir';
        reply = `${greet} ! Je suis prêt. Vous pouvez me demander d'allumer ou d'éteindre vos appareils.`;
      } else if (parsed.isStatus && parsed.targets.length > 0) {
        const onDevices = parsed.targets.filter((a) => devices.find((x) => x.id === a.id)?.state);
        const offDevices = parsed.targets.filter((a) => !devices.find((x) => x.id === a.id)?.state);
        reply =
          onDevices.length > 0
            ? `${onDevices.map((a) => a.name).join(', ')} ${onDevices.length > 1 ? 'sont allumés' : 'est allumé'}.`
            : `${offDevices.map((a) => a.name).join(', ')} ${offDevices.length > 1 ? 'sont éteints' : 'est éteint'}.`;
      } else if (parsed.action === null) {
        reply = "Je n'ai pas compris l'action. Dites « allume » ou « éteins » suivi du nom de l'appareil.";
      } else if (parsed.targets.length === 0) {
        reply =
          parsed.matchedZones.length === 0 && parsed.matchedGroups.length === 0
            ? 'Aucun appareil trouvé. Précisez le nom ou la pièce.'
            : 'Aucun appareil ne correspond dans cette pièce.';
      } else {
        const newState = parsed.action === 'on';
        for (const a of parsed.targets) {
          if (a.state !== newState) setDeviceState(a.id, newState);
          chips.push({ name: a.name, zone: a.zone, state: newState });
        }
        const verb = newState ? 'allumé' : 'éteint';
        if (chips.length === 1) reply = `${chips[0].name} ${verb}.`;
        else if (chips.length <= 3) reply = `${chips.map((c) => c.name).join(', ')} ${verb}s.`;
        else reply = `${chips.length} appareils ${verb}s.`;
      }

      speak(reply, onDone);
      pushExchange({ id: makeId(), userText: transcript, reply, actions: chips, ts: new Date(), fromWake });
    },
    [devices, setDeviceState, speak, pushExchange],
  );

  const clearWakeTimer = useCallback(() => {
    if (wakeTimerRef.current) {
      clearTimeout(wakeTimerRef.current);
      wakeTimerRef.current = null;
    }
  }, []);

  const clearCmdTimeout = useCallback(() => {
    if (cmdTimeoutRef.current) {
      clearTimeout(cmdTimeoutRef.current);
      cmdTimeoutRef.current = null;
    }
  }, []);

  // scheduleWake - defined early so launch can use it via ref
  const scheduleWake = useCallback(
    (delayMs = 300) => {
      clearWakeTimer();
      wakeTimerRef.current = setTimeout(() => {
        if (wakeActiveRef.current) requestStart('wake');
      }, delayMs);
    },
    [clearWakeTimer],
  );

  // requestStart - defined before launch
  const requestStart = useCallback(
    (mode: Mode) => {
      if (runningRef.current) {
        pendingRef.current = mode;
        try { ExpoSpeechRecognitionModule.abort(); } catch {}
      } else {
        launch(mode);
      }
    },
    [], // launch will be added via ref
  );

  // launch - uses scheduleWake via ref to avoid circular dependency
  const launch = useCallback(
    (mode: Mode) => {
      if (mode === 'off') return;
      modeRef.current = mode;
      runningRef.current = true;

      if (mode === 'command') {
        gotFinalRef.current = false;
        timedOutRef.current = false;
        setInterim('');
        setWakeHeard(false);
        setListening(true);
        try {
          ExpoSpeechRecognitionModule.start({
            lang: 'fr-FR',
            interimResults: true,
            continuous: false,
            maxAlternatives: 1,
          });
        } catch {
          runningRef.current = false;
          modeRef.current = 'off';
          setListening(false);
          return;
        }
        clearCmdTimeout();
        cmdTimeoutRef.current = setTimeout(() => {
          timedOutRef.current = true;
          try { ExpoSpeechRecognitionModule.stop(); } catch {}
          speak("Je n'ai pas entendu de commande.", () => {
            if (wakeActiveRef.current) scheduleWake(300);
          });
        }, COMMAND_TIMEOUT_MS);
      } else {
        // wake mode
        wakeTriggeredRef.current = false;
        try {
          ExpoSpeechRecognitionModule.start({
            lang: 'fr-FR',
            interimResults: false,
            continuous: true,
            maxAlternatives: 3,
          });
        } catch {
          runningRef.current = false;
          modeRef.current = 'off';
          scheduleWake(1500);
        }
      }
    },
    [speak, clearCmdTimeout, scheduleWake],
  );

  // Update requestStart with launch reference
  useEffect(() => {
    requestStart = useCallback(
      (mode: Mode) => {
        if (runningRef.current) {
          pendingRef.current = mode;
          try { ExpoSpeechRecognitionModule.abort(); } catch {}
        } else {
          launch(mode);
        }
      },
      [launch],
    );
  }, [launch]);

  // Handlers
  const onResult = useCallback(
    (ev: ExpoSpeechRecognitionResultEvent) => {
      const mode = modeRef.current;
      if (mode === 'command') {
        const transcript = ev.results?.[0]?.transcript ?? '';
        if (!ev.isFinal) {
          setInterim(transcript);
          return;
        }
        clearCmdTimeout();
        gotFinalRef.current = true;
        setInterim('');
        const fromWake = commandFromWakeRef.current;
        commandFromWakeRef.current = false;
        handleTranscript(transcript, fromWake, () => {
          if (wakeActiveRef.current) scheduleWake(300);
        });
      } else if (mode === 'wake') {
        if (!ev.isFinal || wakeTriggeredRef.current) return;
        for (const alt of ev.results ?? []) {
          const t = alt.transcript;
          if (!t || !containsWakeWord(t)) continue;

          wakeTriggeredRef.current = true;
          setWakeHeard(true);
          chime();

          const inline = extractCommandAfterWake(t);
          if (inline.length > 3) {
            nextAfterWakeRef.current = () =>
              handleTranscript(inline, true, () => {
                if (wakeActiveRef.current) scheduleWake(400);
              });
          } else {
            nextAfterWakeRef.current = () => {
              commandFromWakeRef.current = true;
              speak('Oui ?', () => {
                if (wakeActiveRef.current) launch('command');
              });
            };
          }
          try { ExpoSpeechRecognitionModule.stop(); } catch {}
          return;
        }
      }
    },
    [handleTranscript, clearCmdTimeout, chime, speak, launch, scheduleWake],
  );

  const onEnd = useCallback(() => {
    runningRef.current = false;
    const mode = modeRef.current;
    modeRef.current = 'off';

    if (mode === 'command') {
      setListening(false);
      setInterim('');
    }

    const pending = pendingRef.current;
    pendingRef.current = null;
    if (pending) {
      launch(pending);
      return;
    }

    if (mode === 'wake' && wakeTriggeredRef.current) {
      const fn = nextAfterWakeRef.current;
      nextAfterWakeRef.current = null;
      wakeTriggeredRef.current = false;
      fn?.();
      return;
    }

    if (mode === 'wake') {
      if (wakeActiveRef.current) scheduleWake(400);
      return;
    }

    if (mode === 'command') {
      if (!gotFinalRef.current && !timedOutRef.current && wakeActiveRef.current) {
        scheduleWake(300);
      }
    }
  }, [launch, scheduleWake]);

  const onError = useCallback(
    (ev: ExpoSpeechRecognitionErrorEvent) => {
      clearCmdTimeout();
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
        grantedRef.current = false;
        wakeActiveRef.current = false;
        setWakeActive(false);
        pushExchange({
          id: makeId(),
          userText: '',
          reply: 'Accès micro refusé — autorisez le micro dans les réglages du téléphone.',
          actions: [],
          ts: new Date(),
        });
        return;
      }
      if (
        modeRef.current === 'command' &&
        ev.error !== 'aborted' &&
        ev.error !== 'no-speech' &&
        ev.error !== 'speech-timeout'
      ) {
        pushExchange({
          id: makeId(),
          userText: '',
          reply: `Erreur micro : ${ev.error}`,
          actions: [],
          ts: new Date(),
        });
      }
    },
    [clearCmdTimeout, pushExchange],
  );

  // Keep handlersRef updated
  useEffect(() => {
    handlersRef.current = { onResult, onEnd, onError };
  }, [onResult, onEnd, onError]);

  useSpeechRecognitionEvent('result', useCallback((e) => handlersRef.current?.onResult(e), []));
  useSpeechRecognitionEvent('end', useCallback(() => handlersRef.current?.onEnd(), []));
  useSpeechRecognitionEvent('error', useCallback((e) => handlersRef.current?.onError(e), []));

  const ensurePermission = useCallback(async () => {
    if (grantedRef.current) return true;
    try {
      const current = await ExpoSpeechRecognitionModule.getPermissionsAsync();
      if (current.granted) {
        grantedRef.current = true;
        return true;
      }
      const res = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      grantedRef.current = res.granted;
      if (!res.granted) {
        pushExchange({
          id: makeId(),
          userText: '',
          reply: 'Micro refusé — autorisez le micro pour utiliser la commande vocale.',
          actions: [],
          ts: new Date(),
        });
      }
      return res.granted;
    } catch {
      return true;
    }
  }, [pushExchange]);

  const toggleMic = useCallback(async () => {
    if (listening) {
      clearCmdTimeout();
      try { ExpoSpeechRecognitionModule.stop(); } catch {}
      return;
    }
    const ok = await ensurePermission();
    if (!ok) return;
    commandFromWakeRef.current = false;
    clearWakeTimer();
    requestStart('command');
  }, [listening, ensurePermission, clearCmdTimeout, clearWakeTimer, requestStart]);

  const stopListening = useCallback(() => {
    clearCmdTimeout();
    try { ExpoSpeechRecognitionModule.stop(); } catch {}
  }, [clearCmdTimeout]);

  const toggleWakeWord = useCallback(async () => {
    const next = !wakeActiveRef.current;
    if (next) {
      const ok = await ensurePermission();
      if (!ok) return;
    }
    wakeActiveRef.current = next;
    setWakeActive(next);
    setWakeHeard(false);

    if (next) {
      requestStart('wake');
    } else {
      clearWakeTimer();
      pendingRef.current = null;
      try { ExpoSpeechRecognitionModule.abort(); } catch {}
    }
  }, [ensurePermission, clearWakeTimer, requestStart]);

  return {
    listening,
    wakeActive,
    wakeHeard,
    interim,
    supported,
    history,
    lastExchange,
    toggleMic,
    stopListening,
    toggleWakeWord,
  };
}