/**
 * Izohchi Simulator: full-screen overlay with the shift menu and the game.
 * Lazy-loaded from the landing page (src/components/SimulatorTeaser.tsx).
 */
import { useEffect, useRef, useState } from 'react';
import { X, Star, Lock, Play, Mic, Hand, Coins, Gamepad2 } from 'lucide-react';
import { levels } from './levels';
import type { Level } from './types';
import GameScreen from './GameScreen';
import { getProgress } from './progress';
import { hasWebGL, initialMode, saveMode, type ModeReason } from './deviceCheck';
import { languages, professions, type LangCode } from '../lib/content';
import { PREMIUM_LOCK_ENABLED } from '../config';
import { track } from '../lib/analytics';
import { useScript } from '../lib/script';
import TelegramButton from '../components/TelegramButton';

export default function SimulatorApp({ onClose }: { onClose: () => void }) {
  const { t } = useScript();
  const [{ mode, reason }, setModeState] = useState(() => initialMode());
  const [playing, setPlaying] = useState<Level | null>(null);
  const [langCode, setLangCode] = useState<LangCode>('en');
  const [profFilter, setProfFilter] = useState<string>('all');
  const [locked, setLocked] = useState<Level | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [progress, setProgress] = useState(getProgress);
  const root = useRef<HTMLDivElement>(null);

  // lock page scroll, focus the overlay, Esc closes the menu
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    root.current?.focus();
    return () => { document.body.style.overflow = prev; };
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !playing) onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [playing, onClose]);

  const lang = languages.find((l) => l.code === langCode)!;

  const setMode = (m: '3d' | '2d', why: ModeReason) => {
    if (m === '3d' && !hasWebGL()) {
      setNotice("Bu brauzerda 3D ishlamaydi (WebGL o'chirilgan yoki qo'llanmaydi). Chrome brauzerida oching yoki 2D rejimda davom eting.");
      return;
    }
    setModeState({ mode: m, reason: why });
    if (why === 'user') saveMode(m);
    if (why === 'low-fps') setNotice("Telefoningiz 3D uchun sekin ishlayapti, shuning uchun 2D rejimga o'tdik. Smena davom etadi.");
    if (why === '3d-failed') {
      saveMode('2d');
      setNotice("3D bu qurilmada ishga tushmadi, shuning uchun 2D rejimga o'tdik. Smena davom etadi.");
    }
  };

  const start = (level: Level) => {
    if (PREMIUM_LOCK_ENABLED && level.access === 'premium') {
      setLocked(level);
      return;
    }
    track('game_started', { level: level.id, lang: langCode, mode });
    setPlaying(level);
  };

  const modeNote: Record<ModeReason, string | null> = {
    'auto-3d': null,
    user: null,
    'no-webgl': "Brauzeringiz 3D ni qo'llamaydi, shuning uchun yengil 2D rejim yoqildi.",
    'slow-device': "Telefoningiz uchun yengil 2D rejim tanlandi. Xohlasangiz, o'yinda 3D ga o'tishingiz mumkin.",
    'low-fps': null,
    '3d-failed': "Oldingi safar 3D ishga tushmadi, shuning uchun yengil 2D rejim yoqildi.",
  };

  return (
    <div ref={root} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Izohchi Simulator" className="fixed inset-0 z-50 h-[100dvh] bg-bg outline-none">
      {playing ? (
        <>
          <GameScreen
            key={playing.id + langCode}
            level={playing}
            lang={lang}
            mode={mode}
            onModeChange={setMode}
            onExit={() => {
              setPlaying(null);
              setProgress(getProgress());
            }}
          />
          {notice && (
            <div role="status" className="absolute inset-x-3 top-16 z-20 flex items-start gap-2 rounded-2xl bg-white p-3 text-[15px] text-navy shadow-xl">
              <span className="flex-1">{t(notice)}</span>
              <button type="button" onClick={() => setNotice(null)} className="grid size-9 place-items-center rounded-full hover:bg-bg" aria-label={t('Yopish')}><X aria-hidden="true" className="size-5" /></button>
            </div>
          )}
        </>
      ) : (
        <div className="h-full overflow-y-auto">
          <div className="on-dark sticky top-0 z-10 flex h-14 items-center gap-2 bg-navy px-2 text-white">
            <button type="button" onClick={onClose} className="grid size-11 place-items-center rounded-xl hover:bg-white/10" aria-label={t('Yopish')}>
              <X aria-hidden="true" className="size-6" />
            </button>
            <p className="flex items-center gap-2 font-display text-lg font-bold"><Gamepad2 aria-hidden="true" className="size-5 text-gold" /> Izohchi {t('Simulyator')}</p>
            <span className="ml-auto flex items-center gap-1 rounded-xl bg-white/10 px-2.5 py-1.5 font-display font-bold text-gold" aria-label={t(`Jami virtual maosh: ${progress.totalCoins}`)}>
              <Coins aria-hidden="true" className="size-5" /> {progress.totalCoins}
            </span>
          </div>

          <div className="mx-auto flex max-w-2xl flex-col gap-5 p-4 pb-10 sm:p-6">
            <div>
              <h2 className="text-[26px] font-bold leading-tight text-navy">{t('Xorijdagi birinchi ish kuningiz')}</h2>
              <p className="mt-1 text-[17px] text-muted">{t("Har bir smenada hamkasbingiz chet tilida gapiradi. Siz ovoz bilan javob berasiz va aytilgan ishni bajarasiz.")}</p>
              {progress.streak > 0 && <p className="mt-2 font-semibold text-navy">🔥 {t(`${progress.streak} kun ketma-ket ishdasiz`)}</p>}
            </div>

            <ul className="grid gap-2 text-[16px] text-navy sm:grid-cols-3">
              <li className="flex items-center gap-2 rounded-2xl bg-white p-3"><Mic aria-hidden="true" className="size-5 shrink-0 text-blue" /> {t('Tugmani bosib turib gapiring')}</li>
              <li className="flex items-center gap-2 rounded-2xl bg-white p-3"><Hand aria-hidden="true" className="size-5 shrink-0 text-blue" /> {t('Kerakli narsani olib keling')}</li>
              <li className="flex items-center gap-2 rounded-2xl bg-white p-3"><Coins aria-hidden="true" className="size-5 shrink-0 text-blue" /> {t('Virtual maosh ishlang')}</li>
            </ul>

            <fieldset>
              <legend className="mb-2 font-bold text-navy">{t('Til')}</legend>
              <div className="flex flex-wrap gap-2">
                {languages.map((l) => {
                  const available = levels.some((lv) => lv.languages.includes(l.code));
                  const active = l.code === langCode;
                  return (
                    <button
                      key={l.code}
                      type="button"
                      disabled={!available}
                      aria-pressed={active}
                      onClick={() => setLangCode(l.code)}
                      className={`min-h-12 rounded-2xl border-2 px-3 text-[15px] font-semibold ${active ? 'border-navy bg-navy text-white' : 'border-line bg-white text-navy'} disabled:opacity-60`}
                    >
                      {t(l.uz)}{!available && <span className="ml-1 text-xs">({t('tez orada')})</span>}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <fieldset>
              <legend className="mb-2 font-bold text-navy">{t("Ko'rinish")}</legend>
              <div className="grid grid-cols-2 gap-2">
                {(['3d', '2d'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={mode === m}
                    onClick={() => setMode(m, 'user')}
                    className={`min-h-12 rounded-2xl border-2 px-3 text-[16px] font-semibold ${mode === m ? 'border-navy bg-navy text-white' : 'border-line bg-white text-navy hover:border-blue'}`}
                  >
                    {m === '3d' ? '3D' : t('Yengil 2D')}
                  </button>
                ))}
              </div>
            </fieldset>

            {notice && !playing && (
              <p role="status" className="rounded-2xl bg-gold-soft p-3 text-[15px] text-navy">{t(notice)}</p>
            )}
            {!notice && modeNote[reason] && <p className="rounded-2xl bg-gold-soft p-3 text-[15px] text-navy">{t(modeNote[reason]!)}</p>}

            <div>
              <label htmlFor="sim-prof" className="mb-2 block font-bold text-navy">{t('Kasb')}</label>
              <select
                id="sim-prof"
                value={profFilter}
                onChange={(e) => setProfFilter(e.target.value)}
                className="min-h-12 w-full rounded-2xl border-2 border-line bg-white px-3 text-[17px] font-semibold text-navy focus:border-blue"
              >
                <option value="all">{t(`Barcha kasblar (${levels.length} smena)`)}</option>
                {professions.filter((p) => levels.some((lv) => lv.profession === p.id)).map((p) => (
                  <option key={p.id} value={p.id}>{t(p.uz)}</option>
                ))}
              </select>
            </div>

            <ul className="flex flex-col gap-3">
              {levels.filter((lv) => profFilter === 'all' || lv.profession === profFilter).map((lv) => {
                const prof = professions.find((p) => p.id === lv.profession);
                const best = progress.best[lv.id];
                const hasLang = lv.languages.includes(langCode);
                return (
                  <li key={lv.id} className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                    <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-navy font-display text-2xl font-bold text-gold">{lv.code}</span>
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2">
                        <span className="text-lg font-bold text-navy">{t(lv.title)}</span>
                        <span className="rounded-full bg-bg px-2 py-0.5 text-sm font-semibold text-muted">{prof ? t(prof.uz) : ''}</span>
                        {lv.access === 'free' ? (
                          <span className="rounded-full bg-green-100 px-2 py-0.5 text-sm font-bold text-green-800">{t('Bepul')}</span>
                        ) : (
                          <span className="rounded-full bg-gold px-2 py-0.5 text-sm font-bold text-navy">Premium{!PREMIUM_LOCK_ENABLED && ` · ${t('hozircha ochiq')}`}</span>
                        )}
                      </p>
                      <p className="text-[15px] text-muted">{t(lv.subtitle)}</p>
                      {best && (
                        <p className="mt-1 flex items-center gap-1 text-sm font-semibold text-navy" aria-label={t(`Eng yaxshi natija: ${best.stars} yulduz`)}>
                          {[1, 2, 3].map((i) => <Star key={i} aria-hidden="true" className={`size-4 ${i <= best.stars ? 'fill-gold text-gold' : 'text-line'}`} />)}
                        </p>
                      )}
                    </div>
                    <button type="button" disabled={!hasLang} onClick={() => start(lv)} className="btn-gold shrink-0 sm:px-6">
                      {PREMIUM_LOCK_ENABLED && lv.access === 'premium' ? <Lock aria-hidden="true" className="size-5" /> : <Play aria-hidden="true" className="size-5 fill-current" />}
                      {t('Boshlash')}
                    </button>
                  </li>
                );
              })}
            </ul>

            <p className="text-[15px] text-muted">
              {t("Telefoningiz 3D da qiynalsa, yengil 2D ni tanlang — vazifalar bir xil.")}
            </p>
          </div>
        </div>
      )}

      {locked && (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-navy/60 p-4" role="dialog" aria-modal="true" aria-labelledby="lock-title">
          <div className="w-full max-w-md rounded-3xl bg-white p-6">
            <h2 id="lock-title" className="text-2xl font-bold text-navy">{t('Bu smena Premium tarifda')}</h2>
            <p className="mt-2 text-[17px] text-muted">{t("Birinchi smena bepul. Qolgan smenalar oylik yoki to'liq kurs tarifida ochiladi.")}</p>
            <TelegramButton label="Tarifni tanlash" source="sim_locked" start={`premium_${locked.id}`} className="mt-5 w-full" />
            <button type="button" onClick={() => setLocked(null)} className="btn-ghost mt-2 w-full">{t('Orqaga')}</button>
          </div>
        </div>
      )}
    </div>
  );
}
