/**
 * Mahorat Academy backend (Phase 2): tiny Node server, no framework.
 *
 *   POST /api/izohchi   Izohchi chat proxy (AI, or mock mode without a key)
 *   POST /api/leads     phone number from the level quiz (consent required)
 *   GET  /api/health
 *   everything else     the built site from dist/ (run `npm run build` first)
 *
 * Run: npm run build && npm start   (Node ≥ 22.18 runs this TypeScript file directly)
 * Config: environment variables, see .env.example.
 */
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { readFileSync, existsSync, statSync, createReadStream } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { askIzohchi, isMockMode } from './izohchi.ts';
import { saveLead } from './db.ts';
import { take } from './rateLimit.ts';
import type { MockPhrase } from '../src/lib/izohchiMock.ts';

const PORT = Number(process.env.PORT || 8787);
const FREE_PER_DAY = Number(process.env.FREE_QUESTIONS_PER_DAY || 3);
const IP_PER_DAY = Number(process.env.IP_QUESTIONS_PER_DAY || 300);
const TRUST_PROXY = process.env.TRUST_PROXY === '1';
const DIST = resolve('dist');

const phrases = (JSON.parse(readFileSync('src/content/phrases.json', 'utf8')) as { phrases: MockPhrase[] }).phrases;
/** Valid target languages = the ones listed in languages.json (adding a language needs no server change). */
const LANG_CODES = new Set(
  (JSON.parse(readFileSync('src/content/languages.json', 'utf8')) as { languages: { code: string }[] }).languages.map((l) => l.code),
);

// ---------- helpers ----------
function send(res: ServerResponse, status: number, body: unknown) {
  const json = JSON.stringify(body);
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(json);
}

async function readJson(req: IncomingMessage, maxBytes = 8_000): Promise<Record<string, unknown>> {
  let size = 0;
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size > maxBytes) throw new HttpError(413, 'Too large');
    chunks.push(chunk as Buffer);
  }
  try {
    const v = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
    return v && typeof v === 'object' ? v : {};
  } catch {
    throw new HttpError(400, 'Invalid JSON');
  }
}

class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function clientIp(req: IncomingMessage): string {
  if (TRUST_PROXY) {
    const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
    if (fwd) return fwd;
  }
  return req.socket.remoteAddress || 'unknown';
}

/** +998 90 123 45 67 → +998901234567. Accepts 9 local digits (Uzbekistan) or 9–15 international digits. */
export function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/[^\d+]/g, '');
  const plain = digits.replace(/\+/g, '');
  if (/^\d{9}$/.test(plain)) return `+998${plain}`;
  if (/^\d{10,15}$/.test(plain)) return `+${plain}`;
  return null;
}

async function notifyTelegram(text: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chat = process.env.TELEGRAM_LEADS_CHAT_ID;
  if (!token || !chat) return;
  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: chat, text }),
    });
  } catch (e) {
    console.warn('Telegram notify failed:', (e as Error).message);
  }
}

// ---------- API ----------
async function handleIzohchi(req: IncomingMessage, res: ServerResponse) {
  const body = await readJson(req);
  const question = String(body.question ?? '').trim();
  const lang = String(body.lang ?? 'en');
  const profession = body.profession ? String(body.profession).slice(0, 40) : undefined;
  const clientId = String(body.clientId ?? '').slice(0, 64);
  if (!question || question.length > 300) return send(res, 400, { error: 'bad_question' });
  if (!LANG_CODES.has(lang)) return send(res, 400, { error: 'bad_lang' });

  // Limits: FREE_PER_DAY per device (many mobile users share one IP), plus a looser per-IP cap.
  if (take(`ip:${clientIp(req)}`, IP_PER_DAY) < 0) return send(res, 429, { error: 'limit' });
  const remaining = take(`c:${clientId || clientIp(req)}`, FREE_PER_DAY);
  if (remaining < 0) return send(res, 429, { error: 'limit', remaining: 0 });

  try {
    const answer = await askIzohchi(question, lang, profession, phrases);
    send(res, 200, { ...answer, remaining });
  } catch (e) {
    console.error('Izohchi error:', e);
    send(res, 502, { error: 'ai_unavailable' });
  }
}

async function handleLead(req: IncomingMessage, res: ServerResponse) {
  const body = await readJson(req);
  if (body.consent !== true) return send(res, 400, { error: 'consent_required' });
  const phone = normalizePhone(String(body.phone ?? ''));
  if (!phone) return send(res, 400, { error: 'bad_phone' });
  if (take(`lead:${clientIp(req)}`, 20) < 0) return send(res, 429, { error: 'limit' });
  const type = String(body.type ?? 'quiz').slice(0, 20);
  const name = body.name ? String(body.name).trim().slice(0, 80) : null;
  const lang = body.lang ? String(body.lang).slice(0, 5) : null;
  const profession = body.profession ? String(body.profession).slice(0, 40) : null;
  const payload = body.result ? JSON.stringify(body.result).slice(0, 1000) : null;
  const id = saveLead({ type, phone, name, lang, profession, payload });
  void notifyTelegram(`Yangi ariza (${type}) #${id}\nTel: ${phone}${name ? `\nIsm: ${name}` : ''}\nTil: ${lang ?? '-'}\nNatija: ${payload ?? '-'}`);
  send(res, 201, { ok: true });
}

// ---------- static site ----------
const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml', '.webmanifest': 'application/manifest+json', '.mp3': 'audio/mpeg',
};

function serveStatic(req: IncomingMessage, res: ServerResponse) {
  const url = new URL(req.url || '/', 'http://x');
  let file = normalize(join(DIST, decodeURIComponent(url.pathname)));
  if (file !== DIST && !file.startsWith(DIST + sep)) return send(res, 403, { error: 'forbidden' });
  if (!existsSync(file) || statSync(file).isDirectory()) file = join(DIST, 'index.html'); // single-page app
  if (!existsSync(file)) return send(res, 404, { error: 'not_built', hint: 'run npm run build' });
  const immutable = url.pathname.startsWith('/assets/');
  res.writeHead(200, {
    'content-type': MIME[extname(file)] ?? 'application/octet-stream',
    'cache-control': immutable ? 'public, max-age=31536000, immutable' : 'no-cache',
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'strict-origin-when-cross-origin',
  });
  createReadStream(file).pipe(res);
}

// ---------- server ----------
const server = createServer(async (req, res) => {
  try {
    const path = (req.url || '/').split('?')[0];
    if (path === '/api/health') return send(res, 200, { ok: true, izohchi: isMockMode() ? 'mock' : 'live' });
    if (path === '/api/izohchi' && req.method === 'POST') return await handleIzohchi(req, res);
    if (path === '/api/leads' && req.method === 'POST') return await handleLead(req, res);
    if (path.startsWith('/api/')) return send(res, 404, { error: 'not_found' });
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { error: 'method' });
    serveStatic(req, res);
  } catch (e) {
    if (e instanceof HttpError) return send(res, e.status, { error: e.message });
    console.error(e);
    send(res, 500, { error: 'server' });
  }
});

server.listen(PORT, () => {
  console.log(`Mahorat Academy server on http://localhost:${PORT} (Izohchi: ${isMockMode() ? 'mock mode' : 'live'})`);
});
