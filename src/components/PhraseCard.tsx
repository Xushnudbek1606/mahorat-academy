import { useEffect, useRef, useState } from 'react';
import { Play, Snail, Loader2, CircleAlert } from 'lucide-react';
import type { Language, Phrase } from '../lib/content';
import { speak, SLOW_RATE, type PlayResult } from '../lib/speech';
import { track } from '../lib/analytics';
import { useScript } from '../lib/script';

interface Props {
  phrase: Phrase;
  lang: Language;
  index: number;
}

const PROBLEM_TEXT: Record<Exclude<PlayResult, 'ok'>, string> = {
  'no-voice':
    "Telefoningizda bu til uchun ovoz o'rnatilmagan. Sozlamalar → Til → Matnni o'qish (Google) bo'limidan ovozni yuklab oling yoki Chrome brauzerida oching.",
  unsupported: "Bu brauzer ovozli o'qishni qo'llamaydi. Iltimos, Chrome yoki Safari brauzerida oching.",
  error: "Ovozni ijro etib bo'lmadi. Yana bir marta bosib ko'ring.",
};

/** One phrase: Uzbek meaning, foreign text, pronunciation, ▶ normal and ▶ slow audio. */
export default function PhraseCard({ phrase, lang, index }: Props) {
  const { t } = useScript();
  const tr = phrase.tr[lang.code]!;
  const [playing, setPlaying] = useState<'normal' | 'slow' | null>(null);
  const [problem, setProblem] = useState<PlayResult | null>(null);
  const alive = useRef(true);
  useEffect(() => () => { alive.current = false; }, []);

  // Reset state when the phrase or language changes.
  useEffect(() => { setProblem(null); setPlaying(null); }, [phrase.id, lang.code]);

  async function play(mode: 'normal' | 'slow') {
    setProblem(null);
    setPlaying(mode);
    track('phrase_played', { phrase: phrase.id, lang: lang.code, speed: mode });
    const result = await speak(tr.text, lang.speech, mode === 'slow' ? SLOW_RATE : 1, phrase.audio?.[lang.code]);
    if (!alive.current) return;
    setPlaying(null);
    if (result !== 'ok') setProblem(result);
  }

  const btnBase = 'btn flex-1 !px-3 text-[16px] sm:flex-none sm:!px-5';
  return (
    <li className="card flex flex-col gap-3 p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-gold-soft font-display font-bold text-navy">
          {index + 1}
        </span>
        <p className="pt-0.5 text-[17px] font-semibold text-muted">{t(phrase.uz)}</p>
      </div>

      <p lang={lang.code} className="text-[22px] font-bold leading-snug text-navy sm:text-2xl">
        {tr.text}
      </p>

      <p className="rounded-xl bg-bg px-3 py-2 text-[16px] text-navy">
        <span className="font-semibold text-muted">{t('Aytilishi')}: </span>
        <span className="font-semibold">{t(tr.pron)}</span>
      </p>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => play('normal')}
          className={`${btnBase} bg-blue text-white hover:bg-blue-dark`}
          aria-label={`${t('Tinglash')}: ${tr.text}`}
        >
          {playing === 'normal' ? <Loader2 aria-hidden="true" className="size-5 animate-spin" /> : <Play aria-hidden="true" className="size-5 fill-current" />}
          {t('Tinglash')}
        </button>
        <button
          type="button"
          onClick={() => play('slow')}
          className={`${btnBase} border-2 border-blue bg-white text-blue hover:bg-blue/5`}
          aria-label={`${t('Sekin tinglash')}: ${tr.text}`}
        >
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
    </li>
  );
}
