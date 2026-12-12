/**
 * Uzbek Latin → Uzbek Cyrillic transliteration.
 *
 * All Uzbek copy (and the Uzbek-letter pronunciations) is written ONCE in Latin;
 * the Cyrillic version is produced here. Foreign phrases (English, Russian, …) are
 * never passed through this function.
 *
 * Rules (simplified official orthography):
 *  - o' → ў, g' → ғ, sh → ш, ch → ч, ts → ц
 *  - yo → ё, yu → ю, ya → я, ye → е
 *  - e → э at the start of a word or after a vowel, otherwise е
 *  - a lone apostrophe (tutuq belgisi) → ъ
 * Words that break the rules go into EXCEPTIONS. Brand names and ALL-CAPS
 * abbreviations (CMR, EN, …) are kept in Latin.
 */

const APOS = "'‘’ʻʼ`";
const VOWELS = 'aeiouAEIOUўЎ';

/** Lowercase word → Cyrillic. Checked before the rules. */
const EXCEPTIONS: Record<string, string> = {
  konveyer: 'конвейер',
  konveyerda: 'конвейерда',
  sertifikat: 'сертификат',
  sertifikatni: 'сертификатни',
};

/** Kept in Latin in both scripts. */
const PROTECTED = ['Mahorat Academy', 'Telegram', 'Izohchi', 'Payme', 'Click', 'Uzcard', 'Humo', 'Google', 'Chrome', 'Safari', 'Android', 'iPhone', 'AI'];

const SINGLE: Record<string, string> = {
  a: 'а', b: 'б', d: 'д', f: 'ф', g: 'г', h: 'ҳ', i: 'и', j: 'ж', k: 'к', l: 'л',
  m: 'м', n: 'н', o: 'о', p: 'п', q: 'қ', r: 'р', s: 'с', t: 'т', u: 'у', v: 'в',
  x: 'х', y: 'й', z: 'з', w: 'в', c: 'к',
};

const DIGRAPHS: Record<string, string> = {
  sh: 'ш', ch: 'ч', ts: 'ц', yo: 'ё', yu: 'ю', ya: 'я', ye: 'е',
};

function matchCase(src: string, out: string): string {
  return src[0] !== src[0].toLowerCase() ? out[0].toUpperCase() + out.slice(1) : out;
}

function convertWord(word: string): string {
  const lower = word.toLowerCase();
  if (EXCEPTIONS[lower]) return matchCase(word, EXCEPTIONS[lower]);
  let out = '';
  let i = 0;
  while (i < word.length) {
    const ch = word[i];
    const lo = ch.toLowerCase();
    const next = word[i + 1] ?? '';
    // o' and g'
    if ((lo === 'o' || lo === 'g') && next && APOS.includes(next)) {
      out += matchCase(ch, lo === 'o' ? 'ў' : 'ғ');
      i += 2;
      continue;
    }
    const pair = (lo + next.toLowerCase());
    if (DIGRAPHS[pair]) {
      out += matchCase(ch, DIGRAPHS[pair]);
      i += 2;
      continue;
    }
    if (lo === 'e') {
      const prev = word[i - 1];
      const atStart = i === 0 || !/[a-zA-ZЀ-ӿ]/.test(prev);
      const afterVowel = prev !== undefined && VOWELS.includes(prev);
      out += matchCase(ch, atStart || afterVowel ? 'э' : 'е');
      i += 1;
      continue;
    }
    if (APOS.includes(ch)) {
      // apostrophe between letters = tutuq belgisi; otherwise keep as punctuation
      const prevIsLetter = /[a-zA-Z]/.test(word[i - 1] ?? '');
      const nextIsLetter = /[a-zA-Z]/.test(next);
      out += prevIsLetter && nextIsLetter ? 'ъ' : ch;
      i += 1;
      continue;
    }
    out += SINGLE[lo] ? matchCase(ch, SINGLE[lo]) : ch;
    i += 1;
  }
  return out;
}

export function toCyrillic(text: string): string {
  if (!text) return text;
  // 1. hide protected terms behind placeholders
  const saved: string[] = [];
  let s = text;
  for (const term of PROTECTED) {
    s = s.split(term).join(`\u0000${saved.push(term) - 1}\u0000`);
  }
  // 2. convert word by word; keep ALL-CAPS abbreviations (2+ letters) in Latin
  s = s.replace(/[A-Za-z'‘’ʻʼ`]+/g, (w) =>
    /^[A-Z]{2,}$/.test(w) ? w : convertWord(w),
  );
  // 3. restore protected terms
  return s.replace(/\u0000(\d+)\u0000/g, (_, n) => saved[Number(n)]);
}
