/**
 * Calls to our own backend (server/). In development Vite forwards /api to
 * localhost:8787 (vite.config.ts). If the backend is not reachable (e.g. the
 * site is deployed as static files only), Izohchi falls back to ready phrases.
 */
import { mockAnswer, type IzohchiAnswer } from './izohchiMock';
import { phrases, type LangCode } from './content';

export const API_BASE: string = import.meta.env.VITE_API_BASE || '';

export type IzohchiReply = IzohchiAnswer & { mode: 'live' | 'mock' | 'offline'; remaining?: number };

/** Anonymous random id per browser: the free-question limit is per device, not per IP. */
export function clientId(): string {
  try {
    let id = localStorage.getItem('mahorat.cid');
    if (!id) {
      id = crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      localStorage.setItem('mahorat.cid', id);
    }
    return id;
  } catch {
    return 'anon';
  }
}

export class LimitError extends Error {}

export async function askIzohchi(question: string, lang: LangCode, profession?: string): Promise<IzohchiReply> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/izohchi`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ question, lang, profession, clientId: clientId() }),
    });
  } catch {
    return { ...mockAnswer(question, phrases, lang), mode: 'offline' };
  }
  if (res.status === 429) throw new LimitError('limit');
  // no backend deployed (static hosting returns 404/405 or the HTML page)
  if (res.status === 404 || res.status === 405 || !(res.headers.get('content-type') || '').includes('json')) {
    return { ...mockAnswer(question, phrases, lang), mode: 'offline' };
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export interface LeadInput {
  type: 'quiz';
  phone: string;
  name?: string;
  consent: true;
  lang?: string;
  profession?: string;
  result?: Record<string, unknown>;
}

export async function sendLead(lead: LeadInput): Promise<'ok' | 'bad_phone' | 'error'> {
  try {
    const res = await fetch(`${API_BASE}/api/leads`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(lead),
    });
    if (res.status === 201) return 'ok';
    if (res.status === 400) {
      const j = await res.json().catch(() => ({}));
      if (j.error === 'bad_phone') return 'bad_phone';
    }
    return 'error';
  } catch {
    return 'error';
  }
}

/** Same rule as the server: 9 local digits → +998…, or 10–15 international digits. */
export function isValidPhone(raw: string): boolean {
  const plain = raw.replace(/[^\d]/g, '');
  return /^\d{9}$/.test(plain) || /^\d{10,15}$/.test(plain);
}
