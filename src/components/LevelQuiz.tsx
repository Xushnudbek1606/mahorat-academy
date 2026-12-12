import { useMemo, useState, type FormEvent } from 'react';
import { Check, X, Volume2, Loader2, CircleAlert, RotateCcw } from 'lucide-react';
import quizData from '../content/quiz.json';
import { languages, phrases, type LangCode, type Phrase } from '../lib/content';
import { isValidPhone, sendLead } from '../lib/api';
import { track } from '../lib/analytics';
import { useScript } from '../lib/script';
import { CONTACT } from '../config';
import AudioButtons from './AudioButtons';
import TelegramButton from './TelegramButton';

type Kind = 'read' | 'listen' | 'say';
interface Q { kind: Kind; phrase: string; distractors: string[] }
interface Level { id: string; min: number; title: string; text: string }

const QUESTIONS = quizData.questions as Q[];
const LEVELS = quizData.levels as Level[];
const byId = (id: string) => phrases.find((p) => p.id === id)!;

function shuffle<T>(a: T[]): T[] {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

const PROMPT: Record<Kind, string> = {
  read: "Bu ibora nimani anglatadi?",
  listen: "Tinglang. Bu ibora nimani anglatadi?",
  say: "Buni qanday aytasiz?",
};

/** "Find your level": 5 questions → approximate level → send the result to Telegram. */
export default function LevelQuiz({ profession }: { profession: string }) {
  const { t } = useScript();
  const [langCode, setLangCode] = useState<LangCode>('en');
  const [step, setStep] = useState(-1); // -1 = start screen, 0..4 questions, 5 = result
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const lang = languages.find((l) => l.code === langCode)!;

  const options = useMemo(
    () => QUESTIONS.map((q) => shuffle([q.phrase, ...q.distractors]).map(byId)),
    // reshuffle on every restart
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [step === -1, langCode],
  );

  const total = QUESTIONS.length;
  const level = [...LEVELS].reverse().find((l) => score >= l.min)!;

  function start() {
    setScore(0);
    setPicked(null);
    setStep(0);
    track('quiz_started', { lang: langCode });
  }

  function choose(id: string) {
    if (picked) return;
    setPicked(id);
    if (id === QUESTIONS[step].phrase) setScore((s) => s + 1);
  }

  function next() {
    setPicked(null);
    const n = step + 1;
    setStep(n);
    if (n === total) track('quiz_finished', { lang: langCode });
  }

  const optionLabel = (p: Phrase, kind: Kind) =>
    kind === 'say' ? <span lang={langCode}>{p.tr[langCode]?.text}</span> : t(p.uz);

  return (
    <section id="daraja" className="py-12 sm:py-16" aria-labelledby="quiz-title">
      <div className="container-x max-w-3xl">
        <p className="eyebrow">{t('Bepul test · 2 daqiqa')}</p>
        <h2 id="quiz-title" className="section-title mt-1">{t('Darajangizni bilib oling')}</h2>
        <p className="mt-2 text-lg text-muted">{t("5 ta savol. Natijaga qarab qaysi oydan boshlashni maslahat beramiz.")}</p>

        <div className="card mt-6 p-4 sm:p-6">
          {step === -1 && (
            <div className="flex flex-col gap-5">
              <fieldset>
                <legend className="mb-2 font-bold text-navy">{t('Qaysi tilni tekshiramiz?')}</legend>
                <div className="flex flex-wrap gap-2">
                  {languages.map((l) => (
                    <button
                      key={l.code}
                      type="button"
                      aria-pressed={l.code === langCode}
                      onClick={() => setLangCode(l.code)}
                      className={`min-h-12 rounded-2xl border-2 px-3 text-[16px] font-semibold ${l.code === langCode ? 'border-navy bg-navy text-white' : 'border-line bg-white text-navy hover:border-blue'}`}
                    >
                      {t(l.uz)}
                    </button>
                  ))}
                </div>
              </fieldset>
              <button type="button" onClick={start} className="btn-gold w-full sm:w-auto">{t('Testni boshlash')}</button>
            </div>
          )}

          {step >= 0 && step < total && (() => {
            const q = QUESTIONS[step];
            const target = byId(q.phrase);
            const tr = target.tr[langCode]!;
            return (
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between text-[15px] font-semibold text-muted">
                  <span>{t(`Savol ${step + 1} / ${total}`)}</span>
                  <span className="flex gap-1" aria-hidden="true">
                    {QUESTIONS.map((_, i) => (
                      <span key={i} className={`h-2 w-6 rounded-full ${i < step ? 'bg-blue' : i === step ? 'bg-gold' : 'bg-line'}`} />
                    ))}
                  </span>
                </div>
                <p className="text-[19px] font-bold text-navy">{t(PROMPT[q.kind])}</p>

                {q.kind === 'read' && (
                  <div className="rounded-2xl bg-bg p-4">
                    <p lang={langCode} className="text-[22px] font-bold text-navy">{tr.text}</p>
                    <div className="mt-3"><AudioButtons text={tr.text} speechLang={lang.speech} source="quiz" compact /></div>
                  </div>
                )}
                {q.kind === 'listen' && (
                  <div className="flex flex-col gap-2 rounded-2xl bg-bg p-4">
                    <p className="flex items-center gap-2 text-[16px] text-muted"><Volume2 aria-hidden="true" className="size-5" />{t('Matn yashirilgan — faqat tinglang.')}</p>
                    <AudioButtons text={tr.text} speechLang={lang.speech} source="quiz" compact />
                    {picked && <p lang={langCode} className="text-[18px] font-bold text-navy">{tr.text}</p>}
                  </div>
                )}
                {q.kind === 'say' && <p className="rounded-2xl bg-bg p-4 text-[20px] font-bold text-navy">{t(target.uz)}</p>}

                <div className="grid gap-2" role="group" aria-label={t('Javob variantlari')}>
                  {options[step].map((p) => {
                    const right = p.id === q.phrase;
                    const state = !picked ? '' : right ? 'border-green-600 bg-green-50' : p.id === picked ? 'border-red-500 bg-red-50' : 'opacity-60';
                    return (
                      <button
                        key={p.id}
                        type="button"
                        disabled={!!picked}
                        onClick={() => choose(p.id)}
                        className={`flex min-h-14 items-center gap-3 rounded-2xl border-2 border-line bg-white px-4 py-3 text-left text-[17px] font-semibold text-navy hover:border-blue disabled:cursor-default ${state}`}
                      >
                        <span className="flex-1">{optionLabel(p, q.kind)}</span>
                        {picked && right && <Check aria-label={t("To'g'ri")} className="size-6 shrink-0 text-green-700" />}
                        {picked && !right && p.id === picked && <X aria-label={t("Noto'g'ri")} className="size-6 shrink-0 text-red-600" />}
                      </button>
                    );
                  })}
                </div>
                {picked && (
                  <button type="button" onClick={next} className="btn-blue w-full sm:w-auto" autoFocus>
                    {step + 1 === total ? t("Natijani ko'rish") : t('Keyingi savol')}
                  </button>
                )}
              </div>
            );
          })()}

          {step === total && <Result score={score} total={total} level={level} langCode={langCode} profession={profession} onRestart={() => setStep(-1)} />}
        </div>
      </div>
    </section>
  );
}

function Result({ score, total, level, langCode, profession, onRestart }: {
  score: number; total: number; level: Level; langCode: LangCode; profession: string; onRestart: () => void;
}) {
  const { t } = useScript();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+998 ');
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'bad_phone' | 'error'>('idle');
  const [showErrors, setShowErrors] = useState(false);
  const phoneOk = isValidPhone(phone);
  const start = `quiz_${langCode}_${level.id}`;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setShowErrors(true);
    if (!phoneOk || !consent) return;
    setStatus('sending');
    const r = await sendLead({
      type: 'quiz', phone, name: name.trim() || undefined, consent: true, lang: langCode, profession,
      result: { score, total, level: level.id },
    });
    setStatus(r === 'ok' ? 'sent' : r);
    if (r === 'ok') track('form_submitted', { form: 'quiz', lang: langCode, level: level.id });
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="rounded-2xl bg-navy p-5 text-white">
        <p className="text-[15px] font-semibold text-white/75">{t(`Natija: ${score} / ${total}`)}</p>
        <p className="mt-1 font-display text-3xl font-bold text-gold">{t(level.title)}</p>
        <p className="mt-2 text-[17px]">{t(level.text)}</p>
        <p className="mt-3 text-[14px] text-white/70">{t("Bu taxminiy natija: 5 ta savol to'liq darajani ko'rsata olmaydi.")}</p>
      </div>

      {status === 'sent' ? (
        <div className="flex flex-col gap-3 rounded-2xl bg-gold-soft p-5" role="status">
          <p className="text-[17px] font-semibold text-navy">{t("Rahmat! Natijangiz qabul qilindi. Endi Telegram botni oching — u yerda sizga mos darslar bor.")}</p>
          <TelegramButton label="Natijamni Telegramga yuborish" source="quiz_result" start={start} className="w-full sm:w-auto" />
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          <p className="text-[17px] font-bold text-navy">{t("Natija va shaxsiy reja olish uchun raqamingizni qoldiring")}</p>
          <div>
            <label htmlFor="quiz-name" className="mb-1 block font-semibold text-navy">{t('Ismingiz (ixtiyoriy)')}</label>
            <input id="quiz-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoComplete="given-name"
              className="min-h-14 w-full rounded-2xl border-2 border-line bg-white px-4 text-[17px] text-navy focus:border-blue" />
          </div>
          <div>
            <label htmlFor="quiz-phone" className="mb-1 block font-semibold text-navy">{t('Telefon raqamingiz')}</label>
            <input id="quiz-phone" type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20} autoComplete="tel"
              aria-invalid={showErrors && !phoneOk} aria-describedby="quiz-phone-err"
              className="min-h-14 w-full rounded-2xl border-2 border-line bg-white px-4 text-[17px] text-navy focus:border-blue aria-[invalid=true]:border-red-500" />
            {showErrors && !phoneOk && <p id="quiz-phone-err" className="mt-1 text-[15px] text-red-700">{t("Raqamni to'liq yozing, masalan: +998 90 123 45 67")}</p>}
          </div>
          <label className="flex cursor-pointer items-start gap-3 text-[16px] text-navy">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-6 shrink-0 accent-blue" aria-invalid={showErrors && !consent} />
            <span>
              {t("Mahorat Academy menga natija va darslar haqida qo'ng'iroq qilishi yoki Telegramda yozishiga roziman.")}{' '}
              <a href={CONTACT.privacyUrl} className="font-semibold text-blue underline">{t('Maxfiylik siyosati')}</a>
            </span>
          </label>
          {showErrors && !consent && <p className="-mt-2 text-[15px] text-red-700">{t('Davom etish uchun rozilik belgisini qo\'ying.')}</p>}
          {(status === 'error' || status === 'bad_phone') && (
            <p role="status" className="flex gap-2 rounded-xl bg-gold-soft p-3 text-[15px] text-navy">
              <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
              {status === 'bad_phone' ? t("Raqam noto'g'ri ko'rinadi. Tekshirib qayta yuboring.") : t("Yuborib bo'lmadi. Natijani to'g'ridan-to'g'ri Telegram botga yuborishingiz mumkin.")}
            </p>
          )}
          <div className="flex flex-col gap-2 sm:flex-row">
            <button type="submit" disabled={status === 'sending'} className="btn-gold w-full sm:w-auto">
              {status === 'sending' && <Loader2 aria-hidden="true" className="size-5 animate-spin" />}
              {t('Natijamni yuborish')}
            </button>
            {status === 'error' && <TelegramButton label="Telegram orqali yuborish" source="quiz_fallback" start={start} variant="ghost" className="w-full sm:w-auto" />}
          </div>
        </form>
      )}

      <button type="button" onClick={onRestart} className="btn-ghost w-full sm:w-auto">
        <RotateCcw aria-hidden="true" className="size-5" />{t('Qaytadan topshirish')}
      </button>
    </div>
  );
}
