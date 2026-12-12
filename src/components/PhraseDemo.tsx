import { useMemo, useState } from 'react';
import { Info } from 'lucide-react';
import { demoPhrases, languages, professions, type LangCode } from '../lib/content';
import { track } from '../lib/analytics';
import { useScript } from '../lib/script';
import PhraseCard from './PhraseCard';
import TelegramButton from './TelegramButton';

interface Props {
  profession: string;
  onProfession: (id: string) => void;
}

/** Section 2: choose profession + language → 3 ready phrases with audio. */
export default function PhraseDemo({ profession, onProfession }: Props) {
  const { t } = useScript();
  const [langCode, setLangCode] = useState<LangCode>('en');
  const lang = languages.find((l) => l.code === langCode)!;
  const list = useMemo(() => demoPhrases(profession, langCode, 3), [profession, langCode]);
  const needsReview = list.some((p) => p.tr[langCode]?.review);

  return (
    <section id="demo" className="py-12 sm:py-16" aria-labelledby="demo-title">
      <div className="container-x">
        <p className="eyebrow">{t('Bepul namuna')}</p>
        <h2 id="demo-title" className="section-title mt-1">{t('Kasbingiz va davlatingizni tanlang')}</h2>
        <p className="mt-2 max-w-2xl text-lg text-muted">{t("Ishda birinchi kundanoq kerak bo'ladigan 3 ta ibora. Tugmani bosing va tinglang.")}</p>

        <div className="mt-6 grid gap-5 lg:grid-cols-[320px_1fr] lg:gap-8">
          {/* Controls */}
          <div className="flex flex-col gap-5">
            <div>
              <label htmlFor="demo-profession" className="mb-2 block font-bold text-navy">{t('Kasbingiz')}</label>
              <select
                id="demo-profession"
                value={profession}
                onChange={(e) => {
                  onProfession(e.target.value);
                  track('profession_selected', { profession: e.target.value, source: 'demo' });
                }}
                className="min-h-14 w-full appearance-none rounded-2xl border-2 border-line bg-white bg-[length:20px] bg-[right_16px_center] bg-no-repeat px-4 pr-12 text-[18px] font-semibold text-navy focus:border-blue"
                style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2313203B' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")" }}
              >
                {professions.map((p) => (
                  <option key={p.id} value={p.id}>{t(p.uz)}</option>
                ))}
              </select>
            </div>

            <fieldset>
              <legend className="mb-2 font-bold text-navy">{t('Qaysi tilda?')}</legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 lg:grid-cols-1">
                {languages.map((l) => {
                  const active = l.code === langCode;
                  return (
                    <button
                      key={l.code}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setLangCode(l.code);
                        track('language_selected', { lang: l.code });
                      }}
                      className={`flex min-h-12 items-center gap-2 rounded-2xl border-2 px-3 text-left text-[16px] font-semibold transition ${
                        active ? 'border-navy bg-navy text-white' : 'border-line bg-white text-navy hover:border-blue'
                      } ${l.code === 'zh' ? 'col-span-2 sm:col-span-1' : ''}`}
                    >
                      <span className={`rounded-md px-1.5 py-0.5 text-xs font-bold ${active ? 'bg-gold text-navy' : 'bg-bg text-muted'}`}>{l.short}</span>
                      {t(l.uz)}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          </div>

          {/* Phrases */}
          <div>
            <ul className="flex flex-col gap-3" aria-live="polite">
              {list.map((p, i) => (
                <PhraseCard key={`${p.id}-${langCode}`} phrase={p} lang={lang} index={i} />
              ))}
            </ul>
            {needsReview && (
              <p className="mt-3 flex items-start gap-2 text-[15px] text-muted">
                <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                {t("Bu tildagi tarjimalar hozir ona tili egalari tomonidan tekshirilmoqda.")}
              </p>
            )}
            <div className="mt-6 flex flex-col items-start gap-3 rounded-3xl bg-gold-soft p-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[17px] font-semibold text-navy">{t("Yana 50 ta ibora va kunlik mashqlar — bepul, Telegram botda.")}</p>
              <TelegramButton label="Davom ettirish" source="demo" start={`demo_${profession}_${langCode}`} className="w-full shrink-0 sm:w-auto" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
