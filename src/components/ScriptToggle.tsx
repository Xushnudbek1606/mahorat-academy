import { useScript, type Script } from '../lib/script';

/** Latin / Кирилл switch. Labels are fixed (each shown in its own script). */
export default function ScriptToggle() {
  const { script, setScript } = useScript();
  const opt = (value: Script, label: string, lang: string) => (
    <button
      type="button"
      lang={lang}
      aria-pressed={script === value}
      onClick={() => setScript(value)}
      className={`min-h-11 min-w-[56px] rounded-xl px-2 sm:px-3 text-[15px] font-bold transition ${
        script === value ? 'bg-navy text-white' : 'text-navy hover:bg-white'
      }`}
    >
      {label}
    </button>
  );
  return (
    <div role="group" aria-label="Yozuv / Ёзув" className="flex rounded-2xl bg-bg p-1 ring-1 ring-line">
      {opt('latn', 'Lotin', 'uz-Latn')}
      {opt('cyrl', 'Кирилл', 'uz-Cyrl')}
    </div>
  );
}
