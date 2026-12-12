import { useRef } from 'react';
import { Gamepad2, Mic, Footprints, Coins, X } from 'lucide-react';
import { track } from '../lib/analytics';
import { useScript } from '../lib/script';
import TelegramButton from './TelegramButton';

/**
 * Section 3: entry point to the 3D simulator.
 * Phase 1: the button opens a "coming soon" dialog. In Phase 2 it will
 * lazy-load the game (React.lazy) so the landing page stays light.
 */
export default function SimulatorTeaser() {
  const { t } = useScript();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const steps = [
    { icon: Mic, title: 'Ovoz bilan javob bering', text: "Usta sizga gapiradi — siz mikrofon orqali javob berasiz." },
    { icon: Footprints, title: 'Harakat qiling', text: "“Bolg'ani olib kel” desa — borib, bolg'ani olasiz." },
    { icon: Coins, title: 'Maosh ishlang', text: "To'g'ri javob uchun virtual maosh va yulduzlar olasiz." },
  ];

  return (
    <section id="simulator" className="bg-white py-12 sm:py-16" aria-labelledby="sim-title">
      <div className="container-x">
        <div className="on-dark grid items-center gap-8 overflow-hidden rounded-[28px] bg-gradient-to-br from-blue to-navy p-6 text-white sm:p-10 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-sm font-bold text-gold">
              <Gamepad2 aria-hidden="true" className="size-4" /> Izohchi {t('Simulyator')}
            </p>
            <h2 id="sim-title" className="mt-3 text-[28px] font-bold leading-tight sm:text-4xl">
              {t("Xorijdagi birinchi ish kuningizni o'ynab ko'ring")}
            </h2>
            <p className="mt-3 text-lg text-white/85">
              {t("3D o'yinda ish joyiga tushasiz: usta, inspektor va hamkasblar siz bilan chet tilida gaplashadi.")}
            </p>
            <button
              type="button"
              className="btn-gold mt-6 w-full text-lg sm:w-auto sm:px-8"
              onClick={() => {
                track('game_teaser_opened');
                dialogRef.current?.showModal();
              }}
            >
              <Gamepad2 aria-hidden="true" className="size-6" />
              {t("Birinchi smenangizni o'ynab ko'ring")}
            </button>
          </div>

          <ol className="grid gap-3">
            {steps.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="flex gap-3 rounded-2xl bg-white/10 p-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-gold text-navy">
                  <Icon aria-hidden="true" className="size-6" />
                </span>
                <div>
                  <p className="font-bold">
                    <span className="sr-only">{i + 1}. </span>{t(title)}
                  </p>
                  <p className="text-[15px] text-white/80">{t(text)}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <dialog
        ref={dialogRef}
        aria-labelledby="sim-dialog-title"
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl bg-white p-0 text-ink shadow-2xl"
        onClick={(e) => { if (e.target === dialogRef.current) dialogRef.current?.close(); }}
      >
        <div className="relative p-6">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="absolute right-3 top-3 grid size-12 place-items-center rounded-full hover:bg-bg"
            aria-label={t('Yopish')}
          >
            <X aria-hidden="true" className="size-6" />
          </button>
          <span className="grid size-14 place-items-center rounded-2xl bg-gold-soft text-navy">
            <Gamepad2 aria-hidden="true" className="size-8" />
          </span>
          <h3 id="sim-dialog-title" className="mt-4 pr-10 text-2xl font-bold text-navy">{t('Simulyator tez orada ochiladi')}</h3>
          <p className="mt-2 text-[17px] text-muted">
            {t("Birinchi smenalar: “Quruvchi — usta bilan ertalab” va “Haydovchi — chegara punkti”. Ochilganda sizga Telegram orqali xabar beramiz.")}
          </p>
          <TelegramButton label="Ochilganda xabar bering" source="simulator_dialog" start="notify_simulator" className="mt-5 w-full" />
        </div>
      </dialog>
    </section>
  );
}
