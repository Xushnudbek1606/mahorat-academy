/** Typed access to the JSON content files in src/content. */
import professionsData from '../content/professions.json';
import languagesData from '../content/languages.json';
import phrasesData from '../content/phrases.json';
import programData from '../content/program.json';
import pricingData from '../content/pricing.json';
import faqData from '../content/faq.json';

/** A language code from languages.json (en, ru, de, ko, zh, tr, pl, ja, …). Adding a language needs no code change. */
export type LangCode = string;

export interface Profession { id: string; icon: string; uz: string }
export interface Language { code: LangCode; speech: string; uz: string; short: string; countries: string }
export interface PhraseTranslation { text: string; pron: string; review?: string }
export interface Phrase {
  id: string;
  profession: string; // a profession id, or "all"
  category: string;
  uz: string;
  audio: Partial<Record<LangCode, string>> | null;
  tr: Partial<Record<LangCode, PhraseTranslation>>;
}
export interface Plan {
  id: string; name: string; price: number; period: string; features: string[];
  cta: string; start: string; compareAt?: number; badge?: string; highlight?: boolean;
}

export const professions = professionsData.professions as Profession[];
export const languages = languagesData.languages as Language[];
export const phrases = phrasesData.phrases as Phrase[];
export const program = programData.months;
export const pricing = pricingData as { currency: string; compensationRate: number; plans: Plan[] };
export const faq = faqData.items as { q: string; a: string; languagesList?: boolean }[];

/**
 * Phrases for the demo: profession-specific ones first, then general ("all")
 * phrases to fill up to `count`. Only phrases that have the chosen language.
 */
export function demoPhrases(professionId: string, lang: LangCode, count = 3): Phrase[] {
  const has = (p: Phrase) => Boolean(p.tr[lang]);
  const own = phrases.filter((p) => p.profession === professionId && has(p));
  const general = phrases.filter((p) => p.profession === 'all' && has(p));
  return [...own, ...general].slice(0, count);
}

/** 149000 → "149 000" (non-breaking space so the number never wraps). */
export function formatSom(n: number): string {
  return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}
