/**
 * Conversation shifts, built automatically from src/content/phrases.json.
 *
 * Every profession without a hand-made level gets one shift in a neutral workplace:
 * the player hears the task in Uzbek and says the phrase in the chosen language.
 * Add a profession (professions.json) and its phrases (phrases.json): its shift appears
 * here with no code change, in every language those phrases are translated into.
 */
import { languages, phrases, professions, type Phrase } from '../../lib/content';
import type { Level, Localized, VoiceAnswer, VoiceStep } from '../types';

const SUPERVISOR: { uz: string } & Localized = {
  uz: 'Rahbar', en: 'Supervisor', ru: 'Начальник', de: 'Chef', ko: '팀장님', zh: '主管', tr: 'Şef', pl: 'Kierownik', ja: '主任',
};

const GREETING: Localized = {
  en: "Hello! Let's start the shift.",
  ru: 'Здравствуйте! Начинаем смену.',
  de: 'Hallo! Wir fangen mit der Schicht an.',
  ko: '안녕하세요! 근무를 시작합시다.',
  zh: '你好！我们开始上班吧。',
  tr: 'Merhaba! Vardiyaya başlayalım.',
  pl: 'Dzień dobry! Zaczynamy zmianę.',
  ja: 'こんにちは。仕事を始めましょう。',
};

const OK_REPLY: Localized = {
  en: 'Got it, thank you!',
  ru: 'Понятно, спасибо!',
  de: 'Verstanden, danke!',
  ko: '알겠어요, 고마워요!',
  zh: '明白了，谢谢！',
  tr: 'Anladım, teşekkürler!',
  pl: 'Rozumiem, dziękuję!',
  ja: 'わかりました、ありがとう！',
};

/** General phrases added to every conversation shift (after the profession's own). */
const GENERAL_IDS = ['all-slowly'];

const CJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
const HANGUL = /\p{Script=Hangul}/u;

/**
 * Keywords for the answer checker, taken from the model answer:
 * - Chinese / Japanese (no spaces): a few two-character pieces spread over the sentence;
 * - Korean: the start of each word (endings vary);
 * - other languages: the longest words.
 */
export function autoKeywords(text: string): string[] {
  const clean = text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}\s]+/gu, ' ').trim();
  if (CJK.test(clean)) {
    const chars = clean.replace(/\s+/g, '');
    const pairs: string[] = [];
    for (let i = 0; i + 1 < chars.length; i += 2) pairs.push(chars.slice(i, i + 2));
    const step = Math.max(1, Math.floor(pairs.length / 4));
    return pairs.filter((_, i) => i % step === 0).slice(0, 4);
  }
  const words = clean.split(/\s+/).filter(Boolean);
  if (HANGUL.test(clean)) return [...new Set(words.filter((w) => w.length >= 2).map((w) => w.slice(0, 2)))].slice(0, 4);
  const long = [...new Set(words.filter((w) => w.length >= 4))].sort((a, b) => b.length - a.length).slice(0, 4);
  return long.length ? long : words.slice(0, 3);
}

function hasAll(list: Phrase[], lang: string) {
  return list.every((p) => p.tr[lang]);
}

function buildLevel(professionId: string, code: string): Level | null {
  const own = phrases.filter((p) => p.profession === professionId);
  if (!own.length) return null;
  const list = [...own, ...phrases.filter((p) => GENERAL_IDS.includes(p.id))];
  // wrong answer cards: phrases of other professions
  const others = phrases.filter((p) => p.profession !== professionId && p.profession !== 'all');
  const langs = languages.map((l) => l.code).filter((c) => hasAll(list, c));
  const prof = professions.find((p) => p.id === professionId)!;

  const steps: VoiceStep[] = list.map((p, i) => {
    const answer: Record<string, VoiceAnswer> = {};
    const tips: Localized = {};
    for (const l of langs) {
      const t = p.tr[l]!;
      const pool = others.filter((o) => o.tr[l]);
      const a = (i * 7 + 3) % pool.length;
      let b = (i * 11 + 5) % pool.length;
      if (b === a) b = (b + 1) % pool.length;
      const d: [string, string] = [pool[a].tr[l]!.text, pool[b].tr[l]!.text];
      answer[l] = { expected: t.text, pron: t.pron, keywords: autoKeywords(t.text), distractors: d };
      tips[l] = `O'qilishi: ${t.pron}. Sekin tinglab, takrorlang.`;
    }
    return {
      id: p.id,
      type: 'voice',
      npc: 'boss',
      ...(i === 0 ? { say: GREETING, sayUz: 'Salom! Smenani boshlaymiz.' } : {}),
      task: `Rahbaringizga chet tilida ayting: «${p.uz}»`,
      tip: `Sekin tinglab, takrorlang.`,
      tips,
      reply: OK_REPLY,
      reward: 100,
      answerUz: p.uz,
      answer,
    };
  });

  return {
    id: `${professionId}-talk`,
    code,
    profession: professionId,
    scene: 'workplace',
    access: 'premium',
    title: 'Ish joyidagi suhbat',
    subtitle: `${prof.uz}: rahbaringiz bilan ishdagi asosiy gaplar.`,
    languages: langs,
    player: { start: [0, 4], pos2d: [50, 86] },
    bounds: { minX: -8, maxX: 8, minZ: -6, maxZ: 6 },
    npcs: [{ id: 'boss', name: SUPERVISOR, position: [0, -1], pos2d: [50, 42], color: '#13203B', hat: 'cap' }],
    objects: [],
    steps,
  };
}

/** One conversation shift per profession that has no hand-made level yet. */
export function buildTalkLevels(skip: Set<string>, firstCode: number): Level[] {
  const out: Level[] = [];
  for (const p of professions) {
    if (skip.has(p.id)) continue;
    const lv = buildLevel(p.id, String.fromCharCode(firstCode + out.length));
    if (lv) out.push(lv);
  }
  return out;
}
