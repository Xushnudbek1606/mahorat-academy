import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Gamepad2, Mic, Footprints, Coins, Loader2 } from 'lucide-react';
import { track } from '../lib/analytics';
import { useScript } from '../lib/script';

// The whole simulator (and three.js) is downloaded only when the player opens it.
const SimulatorApp = lazy(() => import('../game/SimulatorApp'));

/**
 * Section 3: entry point to the simulator. The button lazy-loads the game in a
 * full-screen overlay. The phone's Back button closes it (history entry #simulyator).
 */
export default function SimulatorTeaser() {
  const { t } = useScript();
  const [open, setOpen] = useState(false);

  const openSim = useCallback(() => {
    track('game_teaser_opened');
    history.pushState({ sim: true }, '', '#simulyator');
    setOpen(true);
  }, []);
  const closeSim = useCallback(() => {
    if (history.state?.sim) history.back(); // popstate below closes it
    else setOpen(false);
  }, []);

  // While open, the page behind the simulator is inert (no focus, hidden from screen readers).
  useEffect(() => {
    const root = document.getElementById('root');
    if (!root) return;
    root.inert = open;
    return () => { root.inert = false; };
  }, [open]);

  useEffect(() => {
    const onPop = () => setOpen(Boolean(history.state?.sim));
    window.addEventListener('popstate', onPop);
    // direct link to /#simulyator opens the simulator
    if (location.hash === '#simulyator') {
      history.replaceState({ sim: true }, '', '#simulyator');
      setOpen(true);
    }
    return () => window.removeEventListener('popstate', onPop);
  }, []);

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
              onClick={openSim}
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

      {open && createPortal(
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 grid place-items-center bg-navy text-white" role="status">
              <span className="flex items-center gap-3 text-lg font-semibold"><Loader2 aria-hidden="true" className="size-7 animate-spin text-gold" /> {t('Yuklanmoqda…')}</span>
            </div>
          }
        >
          <SimulatorApp onClose={closeSim} />
        </Suspense>,
        document.body,
      )}
    </section>
  );
}
