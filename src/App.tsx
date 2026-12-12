import { useCallback, useState } from 'react';
import Header from './components/Header';
import Hero from './components/Hero';
import PhraseDemo from './components/PhraseDemo';
import SimulatorTeaser from './components/SimulatorTeaser';
import Program from './components/Program';
import Pricing from './components/Pricing';
import Faq from './components/Faq';
import Footer from './components/Footer';
import { track } from './lib/analytics';
import { useScript } from './lib/script';

/**
 * Phase 1 landing page.
 * Testimonials are intentionally NOT rendered: we only show real reviews,
 * and there are none yet. Phase 2/3 sections (Izohchi chat, level quiz, B2B,
 * certificate check) will be inserted between the sections below.
 */
export default function App() {
  const { t } = useScript();
  const [profession, setProfession] = useState('driver');

  // Hero buttons: choose a profession and jump straight to the phrases.
  const chooseFromHero = useCallback((id: string) => {
    setProfession(id);
    track('profession_selected', { profession: id, source: 'hero' });
    document.getElementById('demo')?.scrollIntoView({ block: 'start' });
  }, []);

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-xl focus:bg-white focus:px-4 focus:py-3 focus:font-bold">
        {t("Asosiy qismga o'tish")}
      </a>
      <Header />
      <main id="main">
        <Hero selected={profession} onSelect={chooseFromHero} />
        <PhraseDemo profession={profession} onProfession={setProfession} />
        <SimulatorTeaser />
        <Program />
        <Pricing />
        <Faq />
      </main>
      <Footer />
    </>
  );
}
