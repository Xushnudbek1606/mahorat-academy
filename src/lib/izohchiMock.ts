/**
 * Izohchi mock mode: answers from the ready-made phrase list (src/content/phrases.json)
 * instead of calling the AI. Used by the backend when no API key is set, and by the
 * browser when the backend is not reachable (e.g. a static-only deploy).
 *
 * Kept free of imports so both Node (server/) and Vite (src/) can use it.
 */

export interface MockPhrase {
  id: string;
  uz: string;
  tr: Record<string, { text: string; pron: string } | undefined>;
}

export interface IzohchiAnswer {
  ok: boolean;
  translation: string;
  pron: string;
  tip: string;
}

const CYR: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm',
  н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 'ts', ч: 'ch', ш: 'sh', ъ: "'", ь: '',
  э: 'e', ю: 'yu', я: 'ya', ў: "o'", қ: 'q', ғ: "g'", ҳ: 'h',
};

/** Lowercase Uzbek (Latin or Cyrillic) → simple Latin word list. */
export function uzWords(text: string): string[] {
  const latin = text
    .toLowerCase()
    .split('')
    .map((c) => CYR[c] ?? c)
    .join('')
    .replace(/[‘’ʻʼ`']/g, '')
    .replace(/[^a-z0-9]+/g, ' ');
  return latin.split(' ').filter((w) => w.length > 1 && !STOP.has(w));
}

// question words that say nothing about the phrase itself
const STOP = new Set([
  'qanday', 'deyiladi', 'aytiladi', 'aytaman', 'deyman', 'deyishadi', 'deb', 'qilib', 'inglizcha', 'ruscha', 'nemischa',
  'koreyscha', 'xitoycha', 'turkcha', 'polyakcha', 'yaponcha', 'ingliz', 'rus', 'nemis', 'koreys', 'xitoy', 'turk',
  'polyak', 'yapon', 'tilida', 'tilda', 'ishda', 'menga', 'ayting',
  'iltimos', 'nima', 'kerak', 'va', 'bu', 'how', 'say',
]);

function stem(w: string): string {
  return w.length > 5 ? w.slice(0, 5) : w; // crude: Uzbek suffixes vary a lot
}

/** Best matching ready phrase for an Uzbek question, or null. */
export function findPhrase<T extends MockPhrase>(question: string, phrases: T[], lang: string): T | null {
  const q = new Set(uzWords(question).map(stem));
  if (!q.size) return null;
  let best: T | null = null;
  let bestScore = 0;
  for (const p of phrases) {
    if (!p.tr[lang]) continue;
    const words = uzWords(p.uz).map(stem);
    if (!words.length) continue;
    const common = words.filter((w) => q.has(w)).length;
    const score = common / Math.max(words.length, q.size);
    if (common >= 1 && score > bestScore) {
      best = p;
      bestScore = score;
    }
  }
  return bestScore >= 0.3 ? best : null;
}

export function mockAnswer(question: string, phrases: MockPhrase[], lang: string): IzohchiAnswer {
  const p = findPhrase(question, phrases, lang);
  if (!p) {
    return {
      ok: false,
      translation: '',
      pron: '',
      tip: "Sinov rejimida faqat tayyor iboralar bor. Masalan, so'rang: \"Ehtiyot bo'ling\" qanday deyiladi?",
    };
  }
  const tr = p.tr[lang]!;
  return {
    ok: true,
    translation: tr.text,
    pron: tr.pron,
    tip: `Bu ibora: "${p.uz}". Avval sekin tinglang, keyin 3 marta ovoz chiqarib takrorlang.`,
  };
}
