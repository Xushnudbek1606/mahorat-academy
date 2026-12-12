/**
 * Hold-to-talk speech recognition (Web Speech API).
 * Chrome on Android and desktop support it; some iPhones/browsers don't. In that
 * case `supported` is false and the game uses phrase cards only.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

// Minimal typings (the API is not in TypeScript's DOM lib everywhere).
interface SRAlternative { transcript: string; confidence: number }
interface SRResult { isFinal: boolean; length: number; [i: number]: SRAlternative }
interface SREvent { resultIndex: number; results: { length: number; [i: number]: SRResult } }
interface SRErrorEvent { error: string }
interface SR {
  lang: string; continuous: boolean; interimResults: boolean; maxAlternatives: number;
  start(): void; stop(): void; abort(): void;
  onresult: ((e: SREvent) => void) | null;
  onerror: ((e: SRErrorEvent) => void) | null;
  onend: (() => void) | null;
}
type SRCtor = new () => SR;

function getCtor(): SRCtor | null {
  const w = window as unknown as { SpeechRecognition?: SRCtor; webkitSpeechRecognition?: SRCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export type SRError = 'not-allowed' | 'no-speech' | 'network' | 'other';

interface Options {
  lang: string;
  /** called once per press with all recognition guesses (best first) */
  onResult: (alternatives: string[]) => void;
  onError: (e: SRError) => void;
}

export function useSpeechRecognition({ lang, onResult, onError }: Options) {
  const [supported] = useState(() => typeof window !== 'undefined' && getCtor() !== null);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const recRef = useRef<SR | null>(null);
  const collected = useRef<string[]>([]);
  const handlers = useRef({ onResult, onError });
  handlers.current = { onResult, onError };

  useEffect(() => () => recRef.current?.abort(), []);

  const start = useCallback(() => {
    const Ctor = getCtor();
    if (!Ctor) return;
    recRef.current?.abort();
    const rec = new Ctor();
    rec.lang = lang;
    rec.continuous = true; // keep listening while the button is held
    rec.interimResults = true;
    rec.maxAlternatives = 3;
    collected.current = [];
    let errored = false;
    rec.onresult = (e) => {
      const finals: string[][] = [];
      let live = '';
      for (let i = 0; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) {
          const alts: string[] = [];
          for (let j = 0; j < r.length; j++) alts.push(r[j].transcript);
          finals.push(alts);
        } else live += r[0].transcript;
      }
      // Combine final segments: best guesses joined, plus each alternative of the last segment.
      const best = finals.map((a) => a[0]).join(' ').trim();
      const extra = finals.length ? finals[finals.length - 1].slice(1).map((a) => [...finals.slice(0, -1).map((f) => f[0]), a].join(' ').trim()) : [];
      collected.current = [best, ...extra].filter(Boolean);
      setInterim((best + ' ' + live).trim());
    };
    rec.onerror = (e) => {
      errored = true;
      const map: Record<string, SRError> = { 'not-allowed': 'not-allowed', 'service-not-allowed': 'not-allowed', 'no-speech': 'no-speech', network: 'network' };
      if (e.error !== 'aborted') handlers.current.onError(map[e.error] ?? 'other');
    };
    rec.onend = () => {
      setListening(false);
      recRef.current = null;
      if (errored) return;
      if (collected.current.length) handlers.current.onResult(collected.current);
      else handlers.current.onError('no-speech');
    };
    recRef.current = rec;
    setInterim('');
    setListening(true);
    try {
      rec.start();
    } catch {
      setListening(false);
      handlers.current.onError('other');
    }
  }, [lang]);

  /** Release: stop listening; the final result arrives via onend → onResult. */
  const stop = useCallback(() => recRef.current?.stop(), []);
  const cancel = useCallback(() => {
    recRef.current?.abort();
    setListening(false);
  }, []);

  return { supported, listening, interim, start, stop, cancel };
}
