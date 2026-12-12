/**
 * Audio playback for phrases.
 *
 * 1. If a phrase has a recorded audio file, play it (playbackRate for slow mode).
 * 2. Otherwise use the browser's built-in speech (Web Speech API, speechSynthesis).
 *
 * Built-in speech depends on the voices installed on the phone. Korean and
 * Chinese voices are sometimes missing on Android, so we report a clear
 * reason instead of failing silently.
 */

export type PlayResult = 'ok' | 'unsupported' | 'no-voice' | 'error';

export const SLOW_RATE = 0.65;

let voicesCache: SpeechSynthesisVoice[] = [];
let currentAudio: HTMLAudioElement | null = null;

export function speechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
}

/** Voices load asynchronously in Chrome; wait up to ~1.5 s for them. */
function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  if (!speechSupported()) return Promise.resolve([]);
  const now = window.speechSynthesis.getVoices();
  if (now.length) {
    voicesCache = now;
    return Promise.resolve(now);
  }
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      voicesCache = window.speechSynthesis.getVoices();
      resolve(voicesCache);
    };
    window.speechSynthesis.addEventListener('voiceschanged', finish, { once: true });
    setTimeout(finish, 1500);
  });
}

// Warm up the voice list early so the first tap is fast.
if (speechSupported()) void loadVoices();

/** Best voice for a BCP-47 code: exact match, then same language, prefer local/Google voices. */
function pickVoice(voices: SpeechSynthesisVoice[], lang: string): SpeechSynthesisVoice | undefined {
  const norm = (l: string) => l.replace('_', '-').toLowerCase();
  const target = norm(lang);
  const base = target.split('-')[0];
  const exact = voices.filter((v) => norm(v.lang) === target);
  const same = exact.length ? exact : voices.filter((v) => norm(v.lang).split('-')[0] === base);
  if (!same.length) return undefined;
  return same.find((v) => /google|natural|enhanced|premium/i.test(v.name)) ?? same.find((v) => v.localService) ?? same[0];
}

export function stopAll(): void {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio = null;
  }
  if (speechSupported()) window.speechSynthesis.cancel();
}

function playFile(url: string, rate: number): Promise<PlayResult> {
  return new Promise((resolve) => {
    const audio = new Audio(url);
    currentAudio = audio;
    audio.playbackRate = rate;
    // keep the pitch natural when slowed down
    (audio as HTMLAudioElement & { preservesPitch?: boolean }).preservesPitch = true;
    audio.onended = () => resolve('ok');
    audio.onerror = () => resolve('error');
    audio.play().catch(() => resolve('error'));
  });
}

/**
 * Speak `text` in `lang` (BCP-47, e.g. "ko-KR"). Resolves when playback ends.
 * `audioUrl` (optional) is a recorded file that takes priority.
 */
export async function speak(text: string, lang: string, rate = 1, audioUrl?: string | null): Promise<PlayResult> {
  stopAll();
  if (audioUrl) {
    const r = await playFile(audioUrl, rate);
    if (r === 'ok') return r;
    // fall through to speech synthesis if the file failed
  }
  if (!speechSupported()) return 'unsupported';

  const voices = voicesCache.length ? voicesCache : await loadVoices();
  const voice = pickVoice(voices, lang);
  // If the browser lists voices but none for this language, it will not speak it.
  if (voices.length > 0 && !voice) return 'no-voice';

  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    if (voice) u.voice = voice;
    u.rate = rate;
    let settled = false;
    const settle = (r: PlayResult) => {
      if (!settled) {
        settled = true;
        resolve(r);
      }
    };
    u.onend = () => settle('ok');
    u.onerror = (e) => {
      // 'interrupted'/'canceled' happen when the user taps another button: not an error
      if (e.error === 'interrupted' || e.error === 'canceled') settle('ok');
      else if (e.error === 'language-unavailable' || e.error === 'voice-unavailable') settle('no-voice');
      // No voices at all on this device: the language simply cannot be spoken.
      else settle(voices.length === 0 ? 'no-voice' : 'error');
    };
    window.speechSynthesis.resume(); // Chrome sometimes starts in a paused state
    window.speechSynthesis.speak(u);
    // Safety net: some engines never fire onend.
    setTimeout(() => settle('ok'), 4000 + text.length * 180 / rate);
  });
}
