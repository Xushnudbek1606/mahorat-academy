import { useState } from 'react';
import { Check, Calculator, Info } from 'lucide-react';
import { formatSom, pricing } from '../lib/content';
import { useScript } from '../lib/script';
import TelegramButton from './TelegramButton';

/** Section 7: plans + optional (conditional) state-compensation calculator. Content: src/content/pricing.json */
export default function Pricing() {
  const { t } = useScript();
  const paid = pricing.plans.filter((p) => p.price > 0);
  const [calcPlan, setCalcPlan] = useState(paid[paid.length - 1]?.id ?? '');
  const chosen = paid.find((p) => p.id === calcPlan);
  const youPay = chosen ? chosen.price * (1 - pricing.compensationRate) : 0;
  const cur = t(pricing.currency);
  const pct = Math.round(pricing.compensationRate * 100);

  return (
    <section id="pricing" className="bg-white py-12 sm:py-16" aria-labelledby="pricing-title">
      <div className="container-x">
        <p className="eyebrow">{t('Narxlar')}</p>
        <h2 id="pricing-title" className="section-title mt-1">{t('Bepul boshlang, keyin tanlang')}</h2>

        <ul className="mt-8 grid gap-4 lg:grid-cols-3">
          {pricing.plans.map((p) => (
            <li
              key={p.id}
              className={`relative flex flex-col rounded-3xl border-2 p-5 sm:p-6 ${p.highlight ? 'border-gold bg-gold-soft' : 'border-line bg-white'}`}
            >
              {p.badge && (
                <span className="absolute -top-3 right-5 rounded-full bg-gold px-3 py-1 text-sm font-bold text-navy">{t(p.badge)}</span>
              )}
              <h3 className="text-xl font-bold text-navy">{t(p.name)}</h3>
              <p className="mt-3 flex flex-wrap items-baseline gap-x-2">
                <span className="font-display text-[34px] font-bold leading-none text-navy">
                  {p.price === 0 ? t('0 so\'m') : `${formatSom(p.price)} ${cur}`}
                </span>
                {p.period && <span className="text-muted">{t(p.period)}</span>}
              </p>
              {p.compareAt && (
                <p className="mt-1 text-[15px] text-muted">
                  <span className="sr-only">{t('Odatiy narx')}: </span>
                  <s>{formatSom(p.compareAt)} {cur}</s> {t('(3 × oylik)')}
                </p>
              )}
              <ul className="mt-4 flex flex-1 flex-col gap-2">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-2 text-[16px]">
                    <Check aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-blue" strokeWidth={3} />
                    {t(f)}
                  </li>
                ))}
              </ul>
              <TelegramButton
                label={p.cta}
                source={`pricing_${p.id}`}
                start={p.start}
                variant={p.highlight ? 'gold' : p.price === 0 ? 'ghost' : 'blue'}
                className="mt-5 w-full"
              />
            </li>
          ))}
        </ul>

        <p className="mt-4 text-[15px] text-muted">
          {t("To'lov usullari")}: <span className="font-semibold text-navy">Payme · Click · Uzcard · Humo</span>
        </p>

        {/* Conditional compensation calculator */}
        <div className="card mt-8 bg-bg p-5 sm:p-6">
          <h3 className="flex items-start gap-2 text-xl font-bold text-navy">
            <Calculator aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-blue" />
            {t(`Davlat ${pct}% kompensatsiyasi kalkulyatori`)}
          </h3>
          <p className="mt-1 text-[16px] text-muted">
            {t(`Agar til kurslari uchun davlat ${pct}% kompensatsiyasi sizga tegishli bo'lsa:`)}
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-[auto_1fr] sm:items-center">
            <div role="radiogroup" aria-label={t('Tarif')} className="flex flex-wrap gap-2">
              {paid.map((p) => (
                <label
                  key={p.id}
                  className={`flex min-h-12 cursor-pointer items-center gap-2 rounded-2xl border-2 px-4 font-semibold has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-blue ${
                    calcPlan === p.id ? 'border-navy bg-navy text-white' : 'border-line bg-white text-navy'
                  }`}
                >
                  <input type="radio" name="calc-plan" value={p.id} checked={calcPlan === p.id} onChange={() => setCalcPlan(p.id)} className="sr-only" />
                  {t(p.name)}
                </label>
              ))}
            </div>
            <p className="text-lg text-navy" aria-live="polite">
              {t("Siz to'laysiz")}:{' '}
              <strong className="font-display text-2xl">{formatSom(youPay)} {cur}</strong>
              {chosen && <span className="text-muted"> ({t('o\'rniga')} {formatSom(chosen.price)} {cur})</span>}
            </p>
          </div>
          <p className="mt-4 flex items-start gap-2 text-[15px] text-muted">
            <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            {t("Bu faqat taxminiy hisob. Kompensatsiya kimga va qanday tartibda berilishini amaldagi rasmiy qoidalardan tekshiring. [COMPENSATION_RULES_LINK]")}
          </p>
        </div>
      </div>
    </section>
  );
}
