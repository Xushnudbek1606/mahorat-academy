/**
 * One shift (level) of the simulator: step logic + game UI.
 * The world (3D or Lite 2D) only draws and reports interactions; all rules live here,
 * so both modes behave the same.
 */
import { Component, lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { X, Coins, Play, Snail, Languages, Lightbulb, Hand, Box as BoxIcon, Monitor, Loader2, Info, CircleCheck } from 'lucide-react';
import type { ActionStep, DriveStep, Level, Step, VoiceStep } from './types';
import type { Language } from '../lib/content';
import type { NpcAnim, WorldState } from './world/types';
import World2D from './world/World2D';
import Joystick from './ui/Joystick';
import MicButton from './ui/MicButton';
import EndScreen, { type ShiftResult } from './ui/EndScreen';
import { checkAlternatives } from './matcher';
import { useSpeechRecognition, type SRError } from './useSpeechRecognition';
import { recordShift } from './progress';
import { speak, stopAll, SLOW_RATE } from '../lib/speech';
import { track } from '../lib/analytics';
import { useScript } from '../lib/script';

const World3D = lazy(() => import('./world/World3D'));

const MIC_EXPLAINED_KEY = 'mahorat.sim.micExplained';
const SHOW_UZ_KEY = 'mahorat.sim.showUz';

interface Props {
  level: Level;
  lang: Language;
  mode: '3d' | '2d';
  onModeChange: (m: '3d' | '2d', reason: 'user' | 'low-fps' | '3d-failed') => void;
  onExit: () => void;
}

interface Tip {
  text: string;
  /** phrase Izohchi replays slowly */
  phrase?: string;
}

type Feedback = { kind: 'ok'; coins: number } | null;

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const initialWorld = (level: Level): WorldState => ({
  wearing: [],
  held: null,
  taken: [],
  barrierOpen: false,
  mode: 'walk',
  npcAnim: Object.fromEntries(level.npcs.map((n) => [n.id, 'idle' as NpcAnim])),
  hintTarget: null,
  active: [],
});

export default function GameScreen({ level, lang, mode, onModeChange, onExit }: Props) {
  const { t } = useScript();
  const [runId, setRunId] = useState(0); // bump to restart the shift
  const [stepIndex, setStepIndex] = useState(0);
  const [world, setWorld] = useState<WorldState>(() => initialWorld(level));
  const [subPhase, setSubPhase] = useState<'pick' | 'deliver'>('pick');
  const [busy, setBusy] = useState(false); // between success and next step
  const [tip, setTip] = useState<Tip | null>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [showCards, setShowCards] = useState(false);
  const [heard, setHeard] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [near, setNear] = useState<string | null>(null);
  const [actionTick, setActionTick] = useState(0);
  const [coins, setCoins] = useState(0);
  const [result, setResult] = useState<ShiftResult | null>(null);
  const [micDialog, setMicDialog] = useState(false);
  const [srBlocked, setSrBlocked] = useState<null | 'denied' | 'network' | 'declined'>(null);
  const [showUz, setShowUz] = useState(() => {
    try { return localStorage.getItem(SHOW_UZ_KEY) === '1'; } catch { return false; }
  });
  const [isTouch] = useState(() => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches);
  const [speaking, setSpeaking] = useState(false);

  // per-step and per-shift counters (refs: no re-render needed)
  const stepMistakes = useRef(0);
  const stepHinted = useRef(false);
  const totals = useRef({ hints: 0, mistakes: 0 });
  const speakToken = useRef(0);
  const input = useRef({ x: 0, y: 0 });

  const step = level.steps[stepIndex];
  const npc = level.npcs.find((n) => n.id === step?.npc);
  const line = step?.say?.[lang.code] ?? '';
  const voice = step?.type === 'voice' ? (step as VoiceStep).answer[lang.code] : undefined;
  const maxCoins = useMemo(() => level.steps.reduce((s, x) => s + x.reward, 0), [level]);

  const sr = useSpeechRecognition({
    lang: lang.speech,
    onResult: (alts) => handleVoice(alts),
    onError: (e) => handleSrError(e),
  });
  const canUseMic = sr.supported && !srBlocked;

  const setAnim = useCallback((id: string, anim: NpcAnim) => {
    setWorld((w) => ({ ...w, npcAnim: { ...w.npcAnim, [id]: anim } }));
  }, []);

  /** NPC speaks (talk animation while the voice plays). */
  const npcSay = useCallback(async (text: string, rate = 1) => {
    if (!text || !step) return;
    const token = ++speakToken.current;
    setSpeaking(true);
    setAnim(step.npc, 'talk');
    await speak(text, lang.speech, rate);
    if (token === speakToken.current) {
      setSpeaking(false);
      setAnim(step.npc, 'idle');
    }
  }, [lang.speech, setAnim, step]);

  // ---- which things are usable right now
  const active = useMemo(() => {
    if (!step || busy) return [];
    if (step.type === 'action') {
      const s = step as ActionStep;
      if (subPhase === 'deliver' && s.deliverTo) return [s.deliverTo];
      return level.objects.filter((o) => !world.taken.includes(o.id)).map((o) => o.id);
    }
    if (step.type === 'drive') return (level.zones ?? []).map((z) => z.id);
    return [];
  }, [step, busy, subPhase, level, world.taken]);

  useEffect(() => {
    setWorld((w) => (w.active.join() === active.join() ? w : { ...w, active }));
  }, [active]);

  // ---- start of each step
  useEffect(() => {
    if (!step) return;
    stepMistakes.current = 0;
    stepHinted.current = false;
    setSubPhase('pick');
    setTip(null);
    setShowCards(!canUseMic && step.type === 'voice');
    setHeard(null);
    setStatus(null);
    setWorld((w) => ({
      ...w,
      hintTarget: null,
      ...(step.type === 'drive' ? { mode: 'drive' as const, barrierOpen: (step as DriveStep).opens ? true : w.barrierOpen } : {}),
    }));
    const timer = setTimeout(() => npcSay(line), 450);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepIndex, runId]);

  useEffect(() => () => stopAll(), []);

  // ---- keyboard: WASD / arrows to move, E to act
  useEffect(() => {
    const keys = new Set<string>();
    const apply = () => {
      const x = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
      const y = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0);
      input.current = { x, y };
    };
    const isTyping = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      return el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable;
    };
    const down = (e: KeyboardEvent) => {
      if (isTyping(e)) return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        keys.add(k);
        apply();
        e.preventDefault();
      } else if (k === 'e') setActionTick((n) => n + 1);
    };
    const up = (e: KeyboardEvent) => {
      keys.delete(e.key.toLowerCase());
      apply();
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  // ---- outcomes
  const finishShift = useCallback((finalCoins: number) => {
    const { hints, mistakes } = totals.current;
    const stars = hints === 0 && mistakes <= 1 ? 3 : hints + mistakes <= 3 ? 2 : 1;
    const p = recordShift(level.id, stars, finalCoins);
    track('game_finished', { level: level.id, lang: lang.code, stars, coins: finalCoins, mode });
    setResult({ stars, coins: finalCoins, maxCoins, hints, mistakes, streak: p.streak });
  }, [level.id, lang.code, maxCoins, mode]);

  const succeed = useCallback(async (hinted: boolean) => {
    if (!step || busy) return;
    setBusy(true);
    setTip(null);
    setShowCards(false);
    if (hinted) totals.current.hints++;
    const earned = hinted ? Math.round(step.reward / 2) : step.reward;
    const newCoins = coins + earned;
    setCoins(newCoins);
    setFeedback({ kind: 'ok', coins: earned });
    setAnim(step.npc, 'nod');
    const reply = step.reply?.[lang.code];
    if (reply) await speak(reply, lang.speech, 1);
    await new Promise((r) => setTimeout(r, reply ? 400 : 1300));
    setFeedback(null);
    setAnim(step.npc, 'idle');
    setBusy(false);
    if (stepIndex + 1 < level.steps.length) setStepIndex((i) => i + 1);
    else finishShift(newCoins);
  }, [step, busy, coins, setAnim, lang, stepIndex, level.steps.length, finishShift]);

  /** Uzbek tip for the current language (names the words in that language). */
  const tipOf = (s: Step) => s.tips?.[lang.code] ?? s.tip;

  const mistake = useCallback((text: string, phrase?: string, hintTarget?: string) => {
    if (!step) return;
    stepMistakes.current++;
    totals.current.mistakes++;
    setAnim(step.npc, 'shake');
    setTimeout(() => setAnim(step.npc, 'idle'), 1100);
    setTip({ text, phrase });
    if (phrase) void speak(phrase, lang.speech, SLOW_RATE);
    if (stepMistakes.current >= 2) {
      if (step.type === 'voice') setShowCards(true);
      if (hintTarget) setWorld((w) => ({ ...w, hintTarget }));
    }
  }, [step, setAnim, lang.speech]);

  // ---- world interactions (pick up / hand over / reach a ramp)
  const onInteract = useCallback((id: string) => {
    if (!step || busy) return;
    if (step.type === 'action') {
      const s = step as ActionStep;
      if (subPhase === 'pick') {
        const obj = level.objects.find((o) => o.id === id);
        if (!obj) return; // tapping an NPC before picking: ignore
        if (id === s.target) {
          setWorld((w) => ({
            ...w,
            taken: [...w.taken, id],
            wearing: s.effect === 'wear' ? [...w.wearing, id] : w.wearing,
            held: s.effect === 'hold' ? id : w.held,
            hintTarget: s.deliverTo ? s.deliverTo : null,
          }));
          if (s.deliverTo) {
            setSubPhase('deliver');
            setTip(null);
            // the delivery target is highlighted on purpose: the language part is done
          } else void succeed(stepHinted.current || stepMistakes.current >= 2);
        } else {
          const word = obj.label[lang.code] ?? obj.label.uz;
          mistake(`Bu — "${word}" (${obj.label.uz}). ${tipOf(s)}`, line, s.target);
        }
      } else if (id === s.deliverTo) {
        setWorld((w) => ({ ...w, held: null, hintTarget: null }));
        void succeed(stepHinted.current || stepMistakes.current >= 2);
      }
    } else if (step.type === 'drive') {
      const s = step as DriveStep;
      if (id === s.target) void succeed(stepMistakes.current >= 2);
      else {
        const z = level.zones?.find((x) => x.id === id);
        mistake(`Bu — ${z?.label ?? '?'}-rampa. ${tipOf(s)}`, line, s.target);
      }
    }
  }, [step, busy, subPhase, level, lang.code, mistake, succeed, line]);

  // ---- voice answers
  function handleVoice(alts: string[]) {
    if (!step || step.type !== 'voice' || !voice || busy) return;
    const r = checkAlternatives(alts, voice);
    setHeard(r.heard);
    setStatus(null);
    if (r.accepted) void succeed(stepHinted.current);
    else mistake(tipOf(step), voice.expected);
  }

  function handleSrError(e: SRError) {
    if (e === 'no-speech') setStatus(t("Ovoz eshitilmadi. Tugmani bosib turing, gapiring, keyin qo'yib yuboring."));
    else if (e === 'not-allowed') {
      setSrBlocked('denied');
      setShowCards(true);
    } else if (e === 'network') {
      setSrBlocked('network');
      setShowCards(true);
    } else setStatus(t("Ovozni tanib bo'lmadi. Yana urinib ko'ring yoki kartani tanlang."));
  }

  const startMic = () => {
    if (busy) return;
    try {
      if (!localStorage.getItem(MIC_EXPLAINED_KEY)) {
        setMicDialog(true);
        return;
      }
    } catch { /* ignore */ }
    speakToken.current++; // stop NPC talk animation
    stopAll();
    setStatus(null);
    sr.start();
  };

  const openHelp = () => {
    stepHinted.current = true;
    setShowCards(true);
  };

  const cards = useMemo(
    () => (voice ? shuffle([voice.expected, ...voice.distractors]) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [stepIndex, runId, lang.code],
  );

  const chooseCard = async (text: string) => {
    if (!voice || busy) return;
    await speak(text, lang.speech, 1);
    if (text === voice.expected) void succeed(canUseMic); // cards are the normal input when the mic can't be used
    else if (step) mistake(tipOf(step), voice.expected);
  };

  const restart = () => {
    stopAll();
    totals.current = { hints: 0, mistakes: 0 };
    setWorld(initialWorld(level));
    setCoins(0);
    setResult(null);
    setStepIndex(0);
    setRunId((n) => n + 1);
    track('game_started', { level: level.id, lang: lang.code, mode, replay: true });
  };

  // ---- action button label (3D)
  const nearLabel = (() => {
    if (!near) return null;
    const o = level.objects.find((x) => x.id === near);
    if (o) return `${t('Olish')}: ${o.label[lang.code] ?? o.label.uz}`;
    const n = level.npcs.find((x) => x.id === near);
    if (n) return `${t('Berish')}: ${t(n.name.uz)}`;
    return null;
  })();

  if (result) {
    return <EndScreen level={level} lang={lang} result={result} onReplay={restart} onMenu={onExit} />;
  }
  if (!step) return null;

  const taskText = step.type === 'action' && subPhase === 'deliver' ? (step as ActionStep).deliverTask ?? step.task : step.task;
  const worldProps = { level, state: world, input, actionTick, onInteract, onNear: setNear };
  const showMoveControls = mode === '3d' && step.type !== 'voice' && !busy;

  return (
    <div className="flex h-full flex-col bg-navy">
      {/* top bar */}
      <div className="on-dark flex h-14 shrink-0 items-center gap-2 px-2 text-white">
        <button type="button" onClick={onExit} className="grid size-11 place-items-center rounded-xl hover:bg-white/10" aria-label={t('Smenani tugatish')}>
          <X aria-hidden="true" className="size-6" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-bold">{level.code} · {t(level.title)}</p>
          <div className="mt-0.5 flex gap-1" aria-label={t(`${stepIndex + 1}-vazifa, jami ${level.steps.length}`)}>
            {level.steps.map((s, i) => (
              <span key={s.id} className={`h-1.5 w-6 rounded-full ${i < stepIndex ? 'bg-gold' : i === stepIndex ? 'bg-white' : 'bg-white/25'}`} />
            ))}
          </div>
        </div>
        <span className="flex items-center gap-1 rounded-xl bg-white/10 px-2.5 py-1.5 font-display font-bold text-gold" aria-label={t(`Virtual maosh: ${coins}`)}>
          <Coins aria-hidden="true" className="size-5" /> {coins}
        </span>
        <button
          type="button"
          onClick={() => onModeChange(mode === '3d' ? '2d' : '3d', 'user')}
          className="flex h-11 items-center gap-1 rounded-xl bg-white/10 px-2.5 text-sm font-bold hover:bg-white/20"
          aria-label={mode === '3d' ? t('2D rejimga o\'tish') : t('3D rejimga o\'tish')}
        >
          {mode === '3d' ? <Monitor aria-hidden="true" className="size-4" /> : <BoxIcon aria-hidden="true" className="size-4" />}
          {mode === '3d' ? '2D' : '3D'}
        </button>
      </div>

      {/* world */}
      <div className="relative min-h-0 flex-1 overflow-hidden bg-[#cfe8ff]">
        {mode === '3d' ? (
          <Suspense fallback={<div className="grid h-full place-items-center text-navy"><Loader2 aria-hidden="true" className="size-10 animate-spin" /><span className="sr-only">{t('Yuklanmoqda')}</span></div>}>
            <World3DGuard onFail={() => onModeChange('2d', '3d-failed')}>
              <World3D {...worldProps} onLowFps={() => onModeChange('2d', 'low-fps')} onFail={() => onModeChange('2d', '3d-failed')} />
            </World3DGuard>
          </Suspense>
        ) : (
          <World2D {...worldProps} />
        )}

        {/* success toast */}
        {feedback && (
          <div role="status" className="pop-in absolute left-1/2 top-1/2 flex items-center gap-2 rounded-2xl bg-white px-5 py-3 text-xl font-bold text-navy shadow-xl">
            <CircleCheck aria-hidden="true" className="size-7 text-green-600" /> {t("To'g'ri!")}
            <span className="flex items-center gap-1 text-[#a8690f]"><Coins aria-hidden="true" className="size-5" />+{feedback.coins}</span>
          </div>
        )}

        {/* Izohchi tip */}
        {tip && (
          <div className="absolute inset-x-2 bottom-2 z-10 flex gap-2 rounded-2xl bg-white p-3 shadow-xl sm:left-auto sm:right-3 sm:max-w-sm" role="alert">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-gold text-navy"><Lightbulb aria-hidden="true" className="size-6" /></span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-blue">Izohchi</p>
              <p className="text-[15px] text-navy">{t(tip.text)}</p>
              {tip.phrase && (
                <button type="button" onClick={() => speak(tip.phrase!, lang.speech, SLOW_RATE)} className="mt-1 inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-bg px-3 text-[15px] font-bold text-blue">
                  <Snail aria-hidden="true" className="size-4" /> <span lang={lang.code}>{tip.phrase}</span>
                </button>
              )}
            </div>
            <button type="button" onClick={() => setTip(null)} className="grid size-10 shrink-0 place-items-center rounded-full hover:bg-bg" aria-label={t('Yopish')}>
              <X aria-hidden="true" className="size-5" />
            </button>
          </div>
        )}

        {/* movement controls (3D) */}
        {showMoveControls && !tip && (
          isTouch ? (
            <>
              <div className="absolute bottom-3 left-3"><Joystick input={input} label={t('Yurish uchun joystik')} /></div>
              {nearLabel && step.type === 'action' && (
                <button type="button" onClick={() => setActionTick((n) => n + 1)} className="btn-gold absolute bottom-6 right-3 min-h-16 max-w-[55%] text-[16px]">
                  <Hand aria-hidden="true" className="size-6 shrink-0" /> <span className="truncate">{nearLabel}</span>
                </button>
              )}
            </>
          ) : (
            <>
              <p className="pointer-events-none absolute bottom-3 left-3 rounded-xl bg-navy/70 px-3 py-2 text-sm font-semibold text-white">
                {t('Yurish: W A S D yoki strelkalar · Narsani sichqoncha bilan bosing')}
              </p>
              {nearLabel && step.type === 'action' && (
                <button type="button" onClick={() => setActionTick((n) => n + 1)} className="btn-gold absolute bottom-3 right-3">
                  <Hand aria-hidden="true" className="size-5" /> {nearLabel} <kbd className="rounded bg-navy/10 px-1.5 text-sm">E</kbd>
                </button>
              )}
            </>
          )
        )}
      </div>

      {/* dialogue panel */}
      <div className="max-h-[52%] shrink-0 overflow-y-auto rounded-t-3xl bg-white px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
        {line ? (
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-lg px-2 py-0.5 text-sm font-bold text-white" style={{ background: npc?.color ?? '#13203B' }}>{npc ? t(npc.name.uz) : ''}</span>
              {speaking && <span className="text-sm text-muted" aria-hidden="true">…</span>}
              <div className="ml-auto flex gap-1">
                <button type="button" onClick={() => npcSay(line)} className="grid size-11 place-items-center rounded-xl bg-bg text-blue" aria-label={t('Qayta tinglash')}>
                  <Play aria-hidden="true" className="size-5 fill-current" />
                </button>
                <button type="button" onClick={() => npcSay(line, SLOW_RATE)} className="grid size-11 place-items-center rounded-xl bg-bg text-blue" aria-label={t('Sekin tinglash')}>
                  <Snail aria-hidden="true" className="size-5" />
                </button>
                <button
                  type="button"
                  aria-pressed={showUz}
                  onClick={() => {
                    setShowUz((v) => {
                      try { localStorage.setItem(SHOW_UZ_KEY, v ? '0' : '1'); } catch { /* ignore */ }
                      return !v;
                    });
                  }}
                  className={`flex h-11 items-center gap-1 rounded-xl px-2.5 text-sm font-bold ${showUz ? 'bg-navy text-white' : 'bg-bg text-navy'}`}
                >
                  <Languages aria-hidden="true" className="size-4" /> {t("O'zbekcha")}
                </button>
              </div>
            </div>
            <p lang={lang.code} className="mt-1.5 text-[22px] font-bold leading-snug text-navy">“{line}”</p>
            {showUz && step.sayUz && <p className="text-[16px] text-muted">{t(step.sayUz)}</p>}
          </div>
        ) : null}

        <p className="mt-2 flex items-start gap-2 rounded-xl bg-gold-soft px-3 py-2 text-[16px] font-semibold text-navy">
          <Info aria-hidden="true" className="mt-0.5 size-5 shrink-0" /> {t(taskText)}
        </p>

        {step.type === 'voice' && voice && (
          <div className="mt-3 flex flex-col gap-2">
            {srBlocked === 'denied' && <p className="text-[15px] text-muted">{t("Mikrofonga ruxsat berilmadi. Javobni kartadan tanlang. Ruxsatni brauzer sozlamalarida yoqishingiz mumkin.")}</p>}
            {srBlocked === 'network' && <p className="text-[15px] text-muted">{t("Ovozni tanish uchun internet kerak. Hozircha javobni kartadan tanlang.")}</p>}
            {!sr.supported && <p className="text-[15px] text-muted">{t("Kechirasiz, bu brauzer ovozni tanimaydi. Javobni kartadan tanlang — so'ng ovoz chiqarib takrorlang.")}</p>}

            {showCards && (
              <ul className="flex flex-col gap-2" aria-label={t('Javob kartalari')}>
                {cards.map((c) => (
                  <li key={c}>
                    <button type="button" disabled={busy} onClick={() => chooseCard(c)} lang={lang.code} className="flex min-h-12 w-full items-center gap-2 rounded-2xl border-2 border-line bg-white px-3 py-2 text-left text-[17px] font-semibold text-navy hover:border-blue">
                      <Play aria-hidden="true" className="size-4 shrink-0 fill-blue text-blue" /> {c}
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {canUseMic && (
              <div className="flex gap-2">
                <MicButton
                  listening={sr.listening}
                  disabled={busy}
                  label={sr.listening ? t("Gapiring… qo'yib yuboring") : t('Bosib turib gapiring')}
                  onStart={startMic}
                  onStop={sr.stop}
                />
                {!showCards && (
                  <button type="button" onClick={openHelp} className="btn-ghost min-h-16 shrink-0 !px-3 text-[16px]">
                    <Lightbulb aria-hidden="true" className="size-5" /> {t('Yordam')}
                  </button>
                )}
              </div>
            )}
            {sr.listening && sr.interim && <p lang={lang.code} className="text-[16px] italic text-muted">{sr.interim}</p>}
            {!sr.listening && heard && <p className="text-[15px] text-muted">{t('Siz aytdingiz')}: <span lang={lang.code} className="font-semibold text-navy">“{heard}”</span></p>}
            {status && <p role="status" className="text-[15px] text-navy">{status}</p>}
          </div>
        )}

        {mode === '2d' && step.type !== 'voice' && (
          <p className="mt-2 text-[15px] text-muted">{t('Rasmdagi kerakli narsaga bosing.')}</p>
        )}
      </div>

      {/* microphone explanation (shown once, before the browser asks) */}
      {micDialog && (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-navy/60 p-4" role="dialog" aria-modal="true" aria-labelledby="mic-title">
          <div className="w-full max-w-md rounded-3xl bg-white p-6">
            <h2 id="mic-title" className="text-2xl font-bold text-navy">{t('Mikrofon kerak')}</h2>
            <p className="mt-2 text-[17px] text-muted">
              {t("Javobingizni eshitish uchun brauzer mikrofonga ruxsat so'raydi. “Ruxsat berish” (Allow) tugmasini bosing.")}
            </p>
            <p className="mt-2 text-[15px] text-muted">
              {t("Ovozni brauzeringiz matnga aylantiradi. Mahorat Academy ovozingizni yozib olmaydi va saqlamaydi.")}
            </p>
            <p className="mt-2 text-[15px] text-muted">{t("Keyin: tugmani bosib turing, gapiring va qo'yib yuboring.")}</p>
            <div className="mt-5 flex flex-col gap-2 sm:flex-row-reverse">
              <button
                type="button"
                className="btn-gold flex-1"
                onClick={() => {
                  try { localStorage.setItem(MIC_EXPLAINED_KEY, '1'); } catch { /* ignore */ }
                  setMicDialog(false);
                }}
              >
                {t('Tushunarli')}
              </button>
              <button
                type="button"
                className="btn-ghost flex-1"
                onClick={() => {
                  setMicDialog(false);
                  setShowCards(true);
                  setSrBlocked('declined');
                }}
              >
                {t('Kartalar bilan davom etish')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** If the 3D world throws (no GPU, blocked WebGL, chunk failed to load), fall back to 2D instead of a blank screen. */
class World3DGuard extends Component<{ onFail: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.warn('3D failed, switching to 2D', error);
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
