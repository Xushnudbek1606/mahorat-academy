import { CircleCheck } from 'lucide-react';
import { program } from '../lib/content';
import { useScript } from '../lib/script';

/** Section 5: 12-week programme, grouped by month. Content: src/content/program.json */
export default function Program() {
  const { t } = useScript();
  const accents = ['bg-blue text-white', 'bg-gold text-navy', 'bg-navy text-white'];
  return (
    <section id="program" className="py-12 sm:py-16" aria-labelledby="program-title">
      <div className="container-x">
        <p className="eyebrow">{t('12 haftalik dastur')}</p>
        <h2 id="program-title" className="section-title mt-1">{t("Oddiydan murakkabga — 3 oyda ishga tayyor")}</h2>
        <p className="mt-2 max-w-2xl text-lg text-muted">{t("30% asosiy til, 70% kasbingizga oid iboralar. Har hafta — yangi ish vaziyati.")}</p>

        <ol className="mt-8 grid gap-5 lg:grid-cols-3">
          {program.map((m, mi) => (
            <li key={m.month} className="card flex flex-col p-5 sm:p-6">
              <div className="flex items-center gap-3">
                <span className={`rounded-xl px-3 py-1.5 font-display text-[15px] font-bold ${accents[mi % 3]}`}>
                  {t(`${m.month}-oy`)}
                </span>
                <h3 className="text-xl font-bold text-navy">{t(m.title)}</h3>
              </div>
              <p className="mt-2 text-[16px] text-muted">{t(m.summary)}</p>
              <ol className="mt-4 flex flex-col gap-0 border-l-2 border-line pl-4">
                {m.weeks.map((w) => (
                  <li key={w.week} className="relative pb-4 last:pb-0">
                    <span aria-hidden="true" className="absolute -left-[23px] top-1 size-3 rounded-full border-2 border-white bg-blue ring-2 ring-blue/30" />
                    <p className="text-sm font-bold uppercase tracking-wide text-blue">{t(`${w.week}-hafta`)}</p>
                    <p className="font-bold text-navy">{t(w.title)}</p>
                    <p className="text-[15px] text-muted">{t(w.text)}</p>
                  </li>
                ))}
              </ol>
            </li>
          ))}
        </ol>

        <p className="mt-6 flex items-center gap-2 font-semibold text-navy">
          <CircleCheck aria-hidden="true" className="size-6 text-blue" />
          {t('Kurs oxirida — ishga kirish suhbati simulyatsiyasi va sertifikat.')}
        </p>
      </div>
    </section>
  );
}
