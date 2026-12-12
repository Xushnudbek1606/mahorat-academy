import { Headphones } from 'lucide-react';
import { professions, languages } from '../lib/content';
import { icons } from '../lib/icons';
import { useScript } from '../lib/script';
import TelegramButton from './TelegramButton';

interface Props {
  selected: string;
  onSelect: (id: string) => void;
}

export default function Hero({ selected, onSelect }: Props) {
  const { t } = useScript();
  return (
    <section id="top" className="relative overflow-hidden bg-navy text-white on-dark" aria-labelledby="hero-title">
      {/* soft decorative shapes (pure CSS, no image download) */}
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-blue/30 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 -left-20 size-72 rounded-full bg-gold/15 blur-3xl" />

      <div className="container-x relative pb-10 pt-8 sm:pb-16 sm:pt-14">
        <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-[15px] font-semibold text-gold">
          {languages.map((l) => t(l.uz.replace(' tili', ''))).join(' · ')}
        </p>
        <h1 id="hero-title" className="max-w-3xl text-[34px] font-bold leading-[1.1] sm:text-5xl lg:text-6xl">
          {t('Xorijda ishlash uchun kasbiy til')} <span className="whitespace-nowrap text-gold">— {t('3 oyda')}</span>
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-white/85 sm:text-xl">
          {t("Og'ir grammatikasiz. 30% asosiy til va 70% ishda kerak bo'ladigan tayyor iboralar. Telefoningizda, o'z kasbingiz bo'yicha.")}
        </p>

        <h2 className="mt-8 flex items-center gap-2 text-lg font-bold text-white sm:text-xl">
          <Headphones aria-hidden="true" className="size-6 text-gold" />
          {t('Kasbingizni tanlang va iborani hoziroq eshiting')}
        </h2>
        <ul className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 lg:grid-cols-6">
          {professions.map((p) => {
            const Icon = icons[p.icon];
            const active = p.id === selected;
            return (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => onSelect(p.id)}
                  aria-pressed={active}
                  className={`flex h-full min-h-[92px] w-full flex-col items-center justify-center gap-1.5 rounded-2xl border-2 px-1.5 py-3 text-center text-[14px] font-semibold leading-tight transition sm:text-[15px] ${
                    active ? 'border-gold bg-gold text-navy' : 'border-white/15 bg-white/5 text-white hover:border-gold/70 hover:bg-white/10'
                  }`}
                >
                  {Icon && <Icon aria-hidden="true" className="size-7" strokeWidth={1.8} />}
                  {t(p.uz)}
                </button>
              </li>
            );
          })}
        </ul>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
          <TelegramButton label="Bepul sinab ko'rish" source="hero" className="w-full text-lg sm:w-auto sm:px-8" />
          <p className="text-[15px] text-white/75">{t("Saytda ro'yxatdan o'tish shart emas. Bepul darslar Telegram botda.")}</p>
        </div>
      </div>
    </section>
  );
}
