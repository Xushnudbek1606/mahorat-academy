/**
 * Answer checking for voice steps.
 *
 * 1. Normalise: lowercase, drop punctuation, number words → digits ("twenty" → "20").
 * 2. Keywords: each required keyword (alternatives separated by "|") counts as found
 *    if it appears as a word, inside the text with spaces removed ("form work" →
 *    "formwork"), or as a near-miss of a long word (speech recognition typos).
 *    Korean, Chinese and Japanese: a keyword counts if it appears anywhere in the text,
 *    because these languages attach endings to words or write without spaces.
 * 3. Similarity with the expected/accepted answers (word overlap + letter edit distance).
 *
 * Accept if ≥ 70% of keywords are found OR similarity ≥ 0.75.
 */
import type { VoiceAnswer } from './types';

export const KEYWORD_THRESHOLD = 0.7;
export const SIMILARITY_THRESHOLD = 0.75;

const NUMBER_WORDS: Record<string, string> = {
  zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9',
  ten: '10', eleven: '11', twelve: '12', thirteen: '13', fourteen: '14', fifteen: '15', sixteen: '16',
  seventeen: '17', eighteen: '18', nineteen: '19', twenty: '20', thirty: '30', forty: '40', fifty: '50',
  hundred: '100',
};

export function normalize(text: string): string {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[‘’ʼ`']/g, '') // don't → dont
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => NUMBER_WORDS[w] ?? w)
    .join(' ');
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length];
}

/** Hangul, Chinese characters, Hiragana, Katakana. */
const CJK = /[\p{Script=Hangul}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;

function keywordFound(alternatives: string, words: string[], joined: string): boolean {
  return alternatives.split('|').some((raw) => {
    const alt = normalize(raw);
    if (!alt) return false;
    if (CJK.test(alt)) return joined.includes(alt.replace(/ /g, ''));
    if (alt.includes(' ')) return ` ${words.join(' ')} `.includes(` ${alt} `) || joined.includes(alt.replace(/ /g, ''));
    if (words.includes(alt)) return true;
    if (alt.length >= 5 && joined.includes(alt)) return true;
    // tolerate small recognition errors in long words
    const maxDist = alt.length >= 8 ? 2 : alt.length >= 5 ? 1 : 0;
    return maxDist > 0 && words.some((w) => Math.abs(w.length - alt.length) <= maxDist && levenshtein(w, alt) <= maxDist);
  });
}

/** Word-overlap (Dice) blended with letter similarity, 0..1. */
export function similarity(a: string, b: string): number {
  const na = normalize(a);
  const nb = normalize(b);
  if (!na || !nb) return 0;
  const wa = na.split(' ');
  const wb = nb.split(' ');
  const bag = [...wb];
  let common = 0;
  for (const w of wa) {
    const i = bag.indexOf(w);
    if (i >= 0) { common++; bag.splice(i, 1); }
  }
  const dice = (2 * common) / (wa.length + wb.length);
  const chars = 1 - levenshtein(na, nb) / Math.max(na.length, nb.length);
  return Math.max(dice, chars);
}

export interface CheckResult {
  accepted: boolean;
  keywordScore: number;
  similarity: number;
  missing: string[];
}

export function checkAnswer(heard: string, answer: VoiceAnswer): CheckResult {
  const norm = normalize(heard);
  const words = norm ? norm.split(' ') : [];
  const joined = words.join('');
  const missing = answer.keywords.filter((k) => !keywordFound(k, words, joined));
  const keywordScore = answer.keywords.length ? (answer.keywords.length - missing.length) / answer.keywords.length : 0;
  const sim = Math.max(...[answer.expected, ...(answer.accepted ?? [])].map((a) => similarity(heard, a)));
  return {
    accepted: words.length > 0 && (keywordScore >= KEYWORD_THRESHOLD || sim >= SIMILARITY_THRESHOLD),
    keywordScore,
    similarity: sim,
    missing,
  };
}

/** Speech recognition returns several guesses; pass if any of them passes. */
export function checkAlternatives(alternatives: string[], answer: VoiceAnswer): CheckResult & { heard: string } {
  let best: CheckResult & { heard: string } = { accepted: false, keywordScore: 0, similarity: 0, missing: answer.keywords, heard: alternatives[0] ?? '' };
  for (const alt of alternatives) {
    const r = checkAnswer(alt, answer);
    if (r.accepted) return { ...r, heard: alt };
    if (r.keywordScore + r.similarity > best.keywordScore + best.similarity) best = { ...r, heard: alt };
  }
  return best;
}
