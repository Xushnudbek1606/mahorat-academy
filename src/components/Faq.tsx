import { ChevronDown } from 'lucide-react';
import { faq, languages } from '../lib/content';
import { useScript } from '../lib/script';
import TelegramButton from './TelegramButton';

/** Section 10: FAQ using native <details> (works without JS, keyboard friendly). */
export default function Faq() {
  const { t } = useScript();
  return (
    <section id="faq" className="py-12 sm:py-16" aria-labelledby="faq-title">
      <div className="container-x max-w-3xl">
        <p className="eyebrow">{t('Savollar')}</p>
        <h2 id="faq-title" className="section-title mt-1">{t("Ko'p beriladigan savollar")}</h2>
        <div className="mt-6 flex flex-col gap-3">
          {faq.map((item, i) => (
            <details key={item.q} className="card group p-0" open={i === 0}>
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 rounded-3xl px-5 py-4 text-[18px] font-bold text-navy [&::-webkit-details-marker]:hidden">
                {t(item.q)}
                <ChevronDown aria-hidden="true" className="size-6 shrink-0 text-blue transition group-open:rotate-180" />
              </summary>
              <div className="px-5 pb-5 text-[17px] text-muted">
                <p>{t(item.a)}</p>
                {item.languagesList && (
                  <ul className="mt-3 flex flex-col gap-2">
                    {languages.map((l) => (
                      <li key={l.code} className="flex flex-wrap gap-x-2">
                        <span className="font-bold text-navy">{t(l.uz)}</span>— {t(l.countries)}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </details>
          ))}
        </div>
        <div className="mt-8 rounded-3xl bg-navy p-6 text-white on-dark sm:flex sm:items-center sm:justify-between sm:gap-4">
          <p className="text-lg font-semibold">{t('Savolingiz qoldimi? Telegramda yozing — javob beramiz.')}</p>
          <TelegramButton label="Bepul sinab ko'rish" source="faq" className="mt-4 w-full shrink-0 sm:mt-0 sm:w-auto" />
        </div>
      </div>
    </section>
  );
}
