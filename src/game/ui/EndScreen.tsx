/** End of shift: stars, virtual salary, streak, new phrases with audio, Telegram button. */
import { useState } from 'react';
import { Star, Coins, Flame, Play, Snail, RotateCcw, ArrowRight } from 'lucide-react';
import type { Level } from '../types';
import type { Language } from '../../lib/content';
import { speak, SLOW_RATE } from '../../lib/speech';
import { useScript } from '../../lib/script';
import TelegramButton from '../../components/TelegramButton';

export interface ShiftResult {
  stars: number;
  coins: number;
  maxCoins: number;
  hints: number;
  mistakes: number;
  streak: number;
}

interface Props {
  level: Level;
  lang: Language;
  result: ShiftResult;
  onReplay: () => void;
  onMenu: () => void;
}

export default function EndScreen({ level, lang, result, onReplay, onMenu }: Props) {
  const { t } = useScript();
  const [playing, setPlaying] = useState<string | null>(null);

  // Phrases of this shift: what the NPC said + what the player had to say.
  const phrases: { text: string; uz: string; who: string }[] = [];
  for (const s of level.steps) {
    const said = s.say?.[lang.code];
    if (said) phrases.push({ text: said, uz: s.sayUz ?? '', who: level.npcs.find((n) => n.id === s.npc)?.name.uz ?? '' });
    if (s.type === 'voice') {
      const a = s.answer[lang.code];
      if (a) phrases.push({ text: a.expected, uz: s.answerUz, who: 'Siz' });
    }
  }

  const play = async (key: string, text: string, rate: number) => {
    setPlaying(key);
    await speak(text, lang.speech, rate);
    setPlaying(null);
  };

  const title = result.stars === 3 ? "Ajoyib smena!" : result.stars === 2 ? 'Yaxshi ish!' : 'Smena tugadi!';
  return (
    <div className="h-full overflow-y-auto bg-bg">
      <div className="mx-auto flex max-w-xl flex-col gap-4 p-4 pb-10 sm:p-6">
        <div className="card p-5 text-center">
          <p className="eyebrow">{t('Smena tugadi')} · {level.code}</p>
          <h2 className="mt-1 text-[28px] font-bold text-navy">{t(title)}</h2>
          <div className="mt-3 flex justify-center gap-2" role="img" aria-label={t(`${result.stars} ta yulduz (3 tadan)`)}>
            {[1, 2, 3].map((i) => (
              <Star key={i} aria-hidden="true" className={`size-12 ${i <= result.stars ? 'fill-gold text-gold' : 'text-line'}`} strokeWidth={1.5} />
            ))}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 text-left">
            <div className="rounded-2xl bg-gold-soft p-3">
              <p className="flex items-center gap-1.5 text-sm font-bold text-navy"><Coins aria-hidden="true" className="size-4" /> {t('Virtual maosh')}</p>
              <p className="font-display text-2xl font-bold text-navy">{result.coins} <span className="text-base text-muted">/ {result.maxCoins}</span></p>
            </div>
            <div className="rounded-2xl bg-bg p-3">
              <p className="flex items-center gap-1.5 text-sm font-bold text-navy"><Flame aria-hidden="true" className="size-4 text-[#d9480f]" /> {t('Ketma-ket kunlar')}</p>
              <p className="font-display text-2xl font-bold text-navy">{result.streak}</p>
            </div>
          </div>
          <p className="mt-3 text-[15px] text-muted">
            {result.streak > 1 ? t(`${result.streak} kun ketma-ket ishdasiz. Ertaga ham keling!`) : t('Ertaga yana bir smena o\'ynab, ketma-ketlikni boshlang.')}
          </p>
          {(result.hints > 0 || result.mistakes > 0) && (
            <p className="mt-1 text-[15px] text-muted">
              {t(`Yordamdan foydalanildi: ${result.hints} marta · Xatolar: ${result.mistakes}. 3 yulduz uchun yordamsiz javob bering.`)}
            </p>
          )}
        </div>

        <div className="card p-5">
          <h3 className="text-xl font-bold text-navy">{t('Bugungi iboralar')}</h3>
          <ul className="mt-3 flex flex-col gap-3">
            {phrases.map((p, i) => (
              <li key={i} className="rounded-2xl bg-bg p-3">
                <p className="text-sm font-semibold text-muted">{t(p.who)} · {t(p.uz)}</p>
                <p lang={lang.code} className="mt-0.5 text-[18px] font-bold text-navy">{p.text}</p>
                <div className="mt-2 flex gap-2">
                  <button type="button" onClick={() => play(`${i}n`, p.text, 1)} className="btn min-h-11 flex-1 bg-blue !py-2 text-[15px] text-white" aria-label={`${t('Tinglash')}: ${p.text}`}>
                    <Play aria-hidden="true" className={`size-4 fill-current ${playing === `${i}n` ? 'animate-pulse' : ''}`} /> {t('Tinglash')}
                  </button>
                  <button type="button" onClick={() => play(`${i}s`, p.text, SLOW_RATE)} className="btn min-h-11 flex-1 border-2 border-blue bg-white !py-2 text-[15px] text-blue" aria-label={`${t('Sekin tinglash')}: ${p.text}`}>
                    <Snail aria-hidden="true" className="size-4" /> {t('Sekin')}
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <TelegramButton label="Iboralarni Telegramga yuborish" source="sim_end" start={`shift_${level.id}_${lang.code}`} className="mt-4 w-full" />
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <button type="button" onClick={onReplay} className="btn-ghost flex-1"><RotateCcw aria-hidden="true" className="size-5" /> {t('Qayta o\'ynash')}</button>
          <button type="button" onClick={onMenu} className="btn-blue flex-1">{t('Boshqa smenalar')} <ArrowRight aria-hidden="true" className="size-5" /></button>
        </div>
      </div>
    </div>
  );
}
