/**
 * Latin / Cyrillic script switch for Uzbek UI text.
 * Usage: const { t } = useScript();  <h1>{t("Bepul sinab ko'rish")}</h1>
 * The choice is stored in localStorage and mirrored on <html data-script="...">.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { toCyrillic } from './translit';
import { track } from './analytics';

export type Script = 'latn' | 'cyrl';
const KEY = 'mahorat.script';

interface Ctx { script: Script; setScript: (s: Script) => void; t: (s: string) => string }
const ScriptContext = createContext<Ctx | null>(null);

function initialScript(): Script {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'latn' || saved === 'cyrl') return saved;
  } catch { /* private mode */ }
  return 'latn';
}

export function ScriptProvider({ children }: { children: ReactNode }) {
  const [script, setScriptState] = useState<Script>(initialScript);

  useEffect(() => {
    document.documentElement.dataset.script = script;
    document.documentElement.lang = script === 'cyrl' ? 'uz-Cyrl' : 'uz';
  }, [script]);

  const setScript = useCallback((s: Script) => {
    setScriptState(s);
    try { localStorage.setItem(KEY, s); } catch { /* ignore */ }
    track('script_changed', { script: s });
  }, []);

  const value = useMemo<Ctx>(() => ({
    script,
    setScript,
    t: script === 'cyrl' ? toCyrillic : (s: string) => s,
  }), [script, setScript]);

  return <ScriptContext.Provider value={value}>{children}</ScriptContext.Provider>;
}

export function useScript(): Ctx {
  const ctx = useContext(ScriptContext);
  if (!ctx) throw new Error('useScript must be used inside <ScriptProvider>');
  return ctx;
}
