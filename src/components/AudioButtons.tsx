import { useEffect, useRef, useState } from 'react';
import { Play, Snail, Loader2, CircleAlert } from 'lucide-react';
import { speak, SLOW_RATE, type PlayResult } from '../lib/speech';
import { track } from '../lib/analytics';
import { useScript } from '../lib/script';

const PROBLEM_TEXT: Record<Exclude<PlayResult, 'ok'>, string> = {
  'no-voice': "Telefoningizda bu til uchun ovoz o'rnatilmagan. Sozlamalar → Til → Matnni o'qish (Google) bo'limidan ovozni yuklab oling.",
  unsupported: "Bu brauzer ovozli o'qishni qo'llamaydi. Chrome yoki Safari brauzerida oching.",
  error: "Ovozni ijro etib bo'lmadi. Yana bir marta bosib ko'ring.",
};

interface Props {
  text: string;
  speechLang: string;      // e.g. en-US
  source: string;          // analytics
  compact?: boolean;
  hideNormal?: boolean;
}

/** ▶ normal and 🐌 slow (0.65x) playback of one foreign phrase. */
export default function AudioButtons({ text, speechLang, source, compact, hideNormal }: Props) {
  const { t } = useScript();
  const [playing, setPlaying] = useState<'normal' | 'slow' | null>(null);
  const [problem, setProblem] = useState<PlayResult | null>(null);
  const alive = useRef(true);
  useEffect(() => () => { alive.current = false; }, []);

  async function play(mode: 'normal' | 'slow') {
    setProblem(null);
    setPlaying(mode);
    track('phrase_played', { source, lang: speechLang, speed: mode });
    const r = await speak(text, speechLang, mode === 'slow' ? SLOW_RATE : 1);
    if (!alive.current) return;
    setPlaying(null);
    if (r !== 'ok') setProblem(r);
  }

  const base = `btn ${compact ? '!min-h-12 !px-3 text-[16px]' : 'flex-1 !px-3 text-[16px] sm:flex-none sm:!px-5'}`;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2">
        {!hideNormal && (
          <button type="button" onClick={() => play('normal')} className={`${base} bg-blue text-white hover:bg-blue-dark`} aria-label={`${t('Tinglash')}: ${text}`}>
            {playing === 'normal' ? <Loader2 aria-hidden="true" className="size-5 animate-spin" /> : <Play aria-hidden="true" className="size-5 fill-current" />}
            {t('Tinglash')}
          </button>
        )}
        <button type="button" onClick={() => play('slow')} className={`${base} border-2 border-blue bg-white text-blue hover:bg-blue/5`} aria-label={`${t('Sekin tinglash')}: ${text}`}>
          {playing === 'slow' ? <Loader2 aria-hidden="true" className="size-5 animate-spin" /> : <Snail aria-hidden="true" className="size-5" />}
          {t('Sekin')}
        </button>
      </div>
      {problem && problem !== 'ok' && (
        <p role="status" className="flex gap-2 rounded-xl bg-gold-soft p-3 text-[15px] text-navy">
          <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
          {t(PROBLEM_TEXT[problem])}
        </p>
      )}
    </div>
  );
}
