import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Bot, SendHorizontal, Loader2, CircleAlert, FlaskConical } from 'lucide-react';
import { languages, type LangCode } from '../lib/content';
import { askIzohchi, LimitError, type IzohchiReply } from '../lib/api';
import { track } from '../lib/analytics';
import { useScript } from '../lib/script';
import AudioButtons from './AudioButtons';
import TelegramButton from './TelegramButton';

const FREE = 3;
const KEY = 'mahorat.izohchi.used';
const EXAMPLES = [
  "Ish qachon tugaydi?",
  "Menga dubulg'a kerak",
  "Hujjatlarim shu yerda",
  "Iltimos, sekinroq gapiring",
];

interface Msg {
  id: number;
  question: string;
  lang: LangCode;
  reply?: IzohchiReply;
  error?: 'network' | 'limit';
}

function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}
function readUsed(): number {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '{}');
    return v.day === today() ? Number(v.n) || 0 : 0;
  } catch {
    return 0;
  }
}
function writeUsed(n: number) {
  try { localStorage.setItem(KEY, JSON.stringify({ day: today(), n })); } catch { /* private mode */ }
}

interface Props { profession: string }

/** Izohchi trial: ask in Uzbek, get the phrase in the target language. 3 free questions a day. */
export default function IzohchiChat({ profession }: Props) {
  const { t } = useScript();
  const [langCode, setLangCode] = useState<LangCode>('en');
  const [text, setText] = useState('');
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [busy, setBusy] = useState(false);
  const [used, setUsed] = useState(0);
  const listRef = useRef<HTMLOListElement>(null);
  useEffect(() => setUsed(readUsed()), []);

  const left = Math.max(0, FREE - used);
  const done = left === 0;

  useEffect(() => {
    const el = listRef.current?.lastElementChild;
    if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [msgs]);

  async function ask(q: string) {
    const question = q.trim().slice(0, 300);
    if (!question || busy || done) return;
    const id = Date.now();
    setMsgs((m) => [...m, { id, question, lang: langCode }]);
    setText('');
    setBusy(true);
    track('chat_question', { lang: langCode, profession });
    let next: Partial<Msg>;
    let n = used;
    try {
      const reply = await askIzohchi(question, langCode, profession);
      next = { reply };
      n = typeof reply.remaining === 'number' ? FREE - reply.remaining : used + 1;
    } catch (e) {
      if (e instanceof LimitError) {
        next = { error: 'limit' };
        n = FREE;
      } else next = { error: 'network' };
    }
    n = Math.min(FREE, Math.max(n, used));
    setUsed(n);
    writeUsed(n);
    setMsgs((m) => m.map((x) => (x.id === id ? { ...x, ...next } : x)));
    setBusy(false);
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    void ask(text);
  }

  const trial = msgs.some((m) => m.reply && m.reply.mode !== 'live');

  return (
    <section id="izohchi" className="bg-white py-12 sm:py-16" aria-labelledby="izohchi-title">
      <div className="container-x grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div>
          <p className="eyebrow">{t('Izohchi — AI yordamchi')}</p>
          <h2 id="izohchi-title" className="section-title mt-1">{t("O'zbekcha so'rang — kerakli iborani oling")}</h2>
          <p className="mt-2 text-lg text-muted">
            {t("Ishda nima deyishni bilmasangiz, o'zbekcha yozing. Izohchi tarjimasini, qanday aytilishini va kichik maslahat beradi.")}
          </p>
          <p className="mt-4 rounded-2xl bg-bg p-4 text-[16px] text-navy">
            {t(`Bugun saytda ${FREE} ta bepul savol. Ko'proq savollar — Telegram botda.`)}
          </p>
        </div>

        <div className="card flex flex-col gap-4 p-4 sm:p-6">
          <fieldset>
            <legend className="mb-2 font-bold text-navy">{t('Qaysi tilga?')}</legend>
            <div className="flex flex-wrap gap-2">
              {languages.map((l) => {
                const active = l.code === langCode;
                return (
                  <button
                    key={l.code}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setLangCode(l.code)}
                    className={`min-h-12 rounded-2xl border-2 px-3 text-[16px] font-semibold transition ${active ? 'border-navy bg-navy text-white' : 'border-line bg-white text-navy hover:border-blue'}`}
                  >
                    {t(l.uz)}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <ol ref={listRef} className="flex max-h-[28rem] flex-col gap-3 overflow-y-auto" aria-live="polite" aria-label={t('Suhbat')}>
            {msgs.length === 0 && (
              <li className="flex gap-3 rounded-2xl bg-bg p-4 text-[16px] text-navy">
                <Bot aria-hidden="true" className="size-6 shrink-0 text-blue" />
                {t("Salom! Men Izohchiman. Masalan: «Ish qachon tugaydi?» deb yozing.")}
              </li>
            )}
            {msgs.map((m) => {
              const lang = languages.find((l) => l.code === m.lang)!;
              return (
                <li key={m.id} className="flex flex-col gap-2">
                  <p className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-blue px-4 py-2.5 text-[16px] text-white">{t(m.question)}</p>
                  {!m.reply && !m.error && (
                    <p className="flex items-center gap-2 text-[16px] text-muted"><Loader2 aria-hidden="true" className="size-5 animate-spin" />{t('Izohchi yozmoqda…')}</p>
                  )}
                  {m.error && (
                    <p role="status" className="flex gap-2 rounded-2xl bg-gold-soft p-3 text-[16px] text-navy">
                      <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
                      {m.error === 'limit'
                        ? t("Bugungi bepul savollar tugadi. Telegram botda davom eting.")
                        : t("Ulanishda xatolik. Internetni tekshirib, qayta urinib ko'ring.")}
                    </p>
                  )}
                  {m.reply && (
                    <div className="mr-auto flex w-full max-w-[95%] flex-col gap-2 rounded-2xl rounded-bl-md border-2 border-line bg-white p-4">
                      {m.reply.ok && m.reply.translation ? (
                        <>
                          <p className="text-sm font-bold uppercase tracking-wide text-muted">{t(lang.uz)}</p>
                          <p lang={m.lang} className="text-[20px] font-bold leading-snug text-navy">{m.reply.translation}</p>
                          {m.reply.pron && (
                            <p className="rounded-xl bg-bg px-3 py-2 text-[16px] text-navy">
                              <span className="font-semibold text-muted">{t('Aytilishi')}: </span>
                              <span className="font-semibold">{t(m.reply.pron)}</span>
                            </p>
                          )}
                          <AudioButtons text={m.reply.translation} speechLang={lang.speech} source="izohchi" compact />
                        </>
                      ) : null}
                      {m.reply.tip && <p className="text-[16px] text-navy">💡 {t(m.reply.tip)}</p>}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>

          {done ? (
            <div className="flex flex-col gap-3 rounded-2xl bg-gold-soft p-4">
              <p className="text-[17px] font-semibold text-navy">{t("Bugungi 3 ta bepul savol tugadi. Izohchi bilan Telegram botda davom eting.")}</p>
              <TelegramButton label="Telegram botda davom etish" source="izohchi" start={`izohchi_${langCode}`} className="w-full sm:w-auto" />
            </div>
          ) : (
            <form onSubmit={submit} className="flex flex-col gap-3">
              <div className="flex flex-wrap gap-2">
                {EXAMPLES.map((ex) => (
                  <button key={ex} type="button" disabled={busy} onClick={() => void ask(ex)} className="min-h-12 rounded-full border-2 border-line bg-bg px-3 text-[15px] font-semibold text-navy hover:border-blue disabled:opacity-50">
                    {t(ex)}
                  </button>
                ))}
              </div>
              <label htmlFor="izohchi-input" className="sr-only">{t('Savolingiz')}</label>
              <div className="flex gap-2">
                <input
                  id="izohchi-input"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  maxLength={300}
                  placeholder={t("O'zbekcha yozing…")}
                  autoComplete="off"
                  className="min-h-14 min-w-0 flex-1 rounded-2xl border-2 border-line bg-white px-4 text-[17px] text-navy focus:border-blue"
                />
                <button type="submit" disabled={busy || !text.trim()} className="btn-blue !px-4 disabled:opacity-50" aria-label={t('Yuborish')}>
                  {busy ? <Loader2 aria-hidden="true" className="size-5 animate-spin" /> : <SendHorizontal aria-hidden="true" className="size-5" />}
                </button>
              </div>
              <p className="text-[15px] text-muted">{t(`Bugun qoldi: ${left} ta savol`)}</p>
            </form>
          )}

          {trial && (
            <p className="flex items-start gap-2 text-[15px] text-muted">
              <FlaskConical aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              {t("Sinov rejimi: javoblar tayyor iboralar ro'yxatidan olinmoqda.")}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
