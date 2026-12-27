# Mahorat Academy — landing page

"Xorijda ishlash uchun kasbiy til — 3 oyda." Website for a 3-month work-language course for Uzbek workers going abroad.

**Status: Phase 2** — landing page (hero, phrase demo with audio, 12-week programme, pricing with calculator, FAQ), Latin/Cyrillic toggle, Telegram CTAs, plus:
- **Work simulator** (3D with React Three Fiber, and a Lite 2D mode): Level A "Builder — morning with the foreman" (free), Level B "Driver — border checkpoint" (Premium).
- **Izohchi chat trial**: 3 free questions a day, then the Telegram bot. AI on the backend, or mock mode without a key.
- **"Find your level" quiz**: 5 questions → approximate level → phone number with consent → Telegram.

## Run it

Needs Node.js 22.18+ (the backend runs TypeScript directly and uses the built-in `node:sqlite`).

```bash
npm install
npm run dev:api    # backend on http://localhost:8787 (run in a second terminal)
npm run dev        # site on http://localhost:5173 (/api is forwarded to 8787)
npm test           # answer-checking tests
npm run build      # type-check + production build into dist/
npm start          # production: serves dist/ + /api on one port (PORT, default 8787)
```

**Deploy options**
- **With the backend (recommended):** run `npm run build && npm start` on a VPS (behind nginx, set `TRUST_PROXY=1`). One process serves the site and the API.
- **Static only** (Vercel/Netlify, step-by-step in Uzbek: [docs/DEPLOY-VERCEL.md](docs/DEPLOY-VERCEL.md)): `dist/` works on its own. Izohchi then answers from the ready phrase list in the browser, and the quiz form shows an error and offers to send the result straight to the Telegram bot. To use a backend on another domain, set `VITE_API_BASE=https://api.example.com` at build time (and allow CORS there).

### Configuration

Copy `.env.example` to `.env` and set:

| Variable | Meaning |
|---|---|
| `VITE_TELEGRAM_BOT_URL` | Bot link. Default: `https://t.me/mahorat_izohchi_bot` |

Then replace the remaining placeholders (search the project for `[`):

| Placeholder | Where |
|---|---|
| `[YOUR_DOMAIN]` | `index.html`, `public/robots.txt`, `public/sitemap.xml` |
| `[PRIVACY_POLICY_URL]` | `src/config.ts` |
| `[COMPENSATION_RULES_LINK]` | `src/components/Pricing.tsx` (official source for the 50% rule) |

**Never put API keys in `src/` or `VITE_*` variables** — they are shipped to the browser. The Izohchi AI key lives only on the backend.

### Backend (server/)

| Variable | Meaning |
|---|---|
| `ANTHROPIC_API_KEY` | Claude API key. **Empty = mock mode** (ready phrases only, no cost). |
| `IZOHCHI_MODEL` | Default `claude-opus-5-5` (best quality, $4 / $20 per million tokens in/out; one question is roughly 1–2 thousand tokens, ≈ $0.01–0.03). For a much cheaper option set `claude-haiku-5-5` ($0.10 / $0.50). |
| `IZOHCHI_MOCK` | `1` = force mock mode even with a key. |
| `FREE_QUESTIONS_PER_DAY` | Per device (anonymous browser id), default 3. |
| `IP_QUESTIONS_PER_DAY` | Per IP, default 300 — protects the API bill. It is high because many workers share one Wi-Fi/mobile IP. |
| `TRUST_PROXY` | `1` behind nginx/Cloudflare (read the client IP from X-Forwarded-For). |
| `PORT`, `DATABASE_FILE` | Default `8787`, `server/data/mahorat.db`. |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_LEADS_CHAT_ID` | Optional: send each new quiz lead to a Telegram chat. |

Endpoints: `GET /api/health`, `POST /api/izohchi`, `POST /api/leads` (rejected without `consent: true`). Leads (phone numbers) are stored in SQLite under `server/data/` — this folder is git-ignored; back it up and keep it private.

The per-device limit can be bypassed by clearing the browser; the per-IP limit is the real cost guard. The bot is where unlimited questions live.

### Telegram bot start parameters

The site opens `https://t.me/mahorat_izohchi_bot?start=…`. The bot should handle:

| Parameter | From |
|---|---|
| `site_<place>` | general buttons |
| `demo_<profession>_<lang>` | phrase demo |
| `shift_<level>_<lang>` | simulator end screen ("send phrases") |
| `izohchi_<lang>` | chat after the 3 free questions |
| `quiz_<lang>_<start\|basic\|good>` | quiz result |
| `premium_<level>` | locked Premium level |
| `notify_simulator` | "notify me" buttons |

## Project structure

```
src/
  content/            ← all text content as JSON (edit these, not the components)
    professions.json  18 professions (id, icon, Uzbek name)
    languages.json    8 target languages (code, speech code, countries)
    phrases.json      phrases with translations + Uzbek-letter pronunciation
    program.json      12-week programme
    pricing.json      plans, prices, compensation rate
    faq.json          questions and answers
  components/         one file per page section
  lib/
    translit.ts       Uzbek Latin → Cyrillic converter
    script.tsx        Latin/Cyrillic context (saved in localStorage)
    speech.ts         audio: recorded file if present, else Web Speech API
    analytics.ts      track(event, props) → window.dataLayer
    content.ts        typed access to the JSON files
    icons.ts          icon name → lucide icon
  config.ts           bot link, contacts
```

### Uzbek text and the script toggle

Write all Uzbek text **once, in Latin** (`o'`, `g'`, `sh`, `ch`). It is converted to Cyrillic automatically by `src/lib/translit.ts`. If a word converts wrongly, add it to `EXCEPTIONS` in that file. Brand names that must stay in Latin go into `PROTECTED`. ALL-CAPS abbreviations (CMR, EN) are never converted.

In components, wrap Uzbek strings with `t()`:

```tsx
const { t } = useScript();
<h2>{t("Bepul sinab ko'rish")}</h2>
```

Foreign phrases (English, Russian, …) are never converted.

## How to add content

### A new phrase
Add an object to `src/content/phrases.json`:

```json
{
  "id": "builder-scaffold",
  "profession": "builder",
  "category": "safety",
  "uz": "Havozani tekshirdim, xavfsiz.",
  "audio": null,
  "tr": {
    "en": { "text": "I checked the scaffolding, it is safe.", "pron": "Ay chekt di skefolding, it iz seyf." },
    "ru": { "text": "…", "pron": "…", "review": "needs-native-speaker" }
  }
}
```

- `profession`: a profession id, or `"all"` for phrases every worker needs (used to fill the demo up to 3 phrases).
- `pron`: pronunciation in **Uzbek Latin letters** (no `w`, `c` or English `th`; use `u`/`v`, `k`/`s`, `z`/`d`). It is shown in Cyrillic automatically.
- `review: "needs-native-speaker"`: keep this until a native speaker has checked the translation; the demo shows a small "being checked" note for such phrases. Remove the field once reviewed.
- `audio` (optional): recorded files take priority over the browser voice, e.g. `{ "en": "/audio/en/builder-scaffold.mp3" }` with the file in `public/audio/en/`. Slow mode plays the file at 0.65×.

The demo shows the first 3 phrases of the chosen profession (in file order), then fills up with `"all"` phrases.

### A new profession
1. Add `{ "id": "cleaner", "icon": "sparkles", "uz": "Farrosh" }` to `professions.json`.
2. If the icon is new, import it from `lucide-react` in `src/lib/icons.ts` and add it to the `icons` map (see https://lucide.dev/icons).
3. Add at least 3 phrases with `"profession": "cleaner"` to `phrases.json`.
4. That is all: the simulator builds a conversation shift for it automatically (`src/game/levels/talk.ts`), in every language its phrases are translated into.

### A new language
1. Add it to `languages.json`, e.g. `{ "code": "tr", "speech": "tr-TR", "uz": "Turk tili", "short": "TR", "countries": "Turkiya" }`.
2. Add `"tr": { "text": …, "pron": … }` to phrases. Phrases without that language are skipped automatically.
3. No code change is needed: the site, the quiz, Izohchi (the server accepts every code in `languages.json`) and the conversation shifts pick it up. For a clearer AI prompt, add the language's English name to `LANG_NAMES` in `server/izohchi.ts`; for the supervisor's name and greeting in the conversation shifts, add it to `SUPERVISOR`, `GREETING` and `OK_REPLY` in `src/game/levels/talk.ts`.
4. The two hand-made shifts (builder, driver) need their own translations in their JSON files.
5. If the script is not Latin/Cyrillic/Korean/Chinese/Japanese, add a `:lang(xx)` font rule in `src/index.css`.

### A new simulator level
Every profession without a hand-made level already has an automatic conversation shift (`talk.ts`). A hand-made level replaces it.
Levels are JSON files in `src/game/levels/` (format: `src/game/types.ts`). Copy `builder-morning.json` and edit:
- `npcs`, `objects` (3D `position` [x, z] and 2D `pos2d` in % of the screen), `bounds`.
- `steps`: `voice` (NPC says `say`, player answers; `answer.<lang>` has `expected`, `pron`, `keywords` — each item is `word|synonym`, 70% must match — and 2 wrong `distractors` for the hint cards), `action` (pick up an object; `effect: wear|hold`, optional `deliverTo` an NPC) or `drive` (drive to a zone).
- Register it in `handMade` in `src/game/levels/index.ts`. Optional per-language `tips` replace `tip`. Add test answers to `src/game/matcher.test.ts` and run `npm test`.
- `access: "premium"` locks a level once `PREMIUM_LOCK_ENABLED` in `src/config.ts` is `true` (it is `false` until payments exist).

### The quiz
`src/content/quiz.json` points at phrase ids, so it works in every language. `read` = see the phrase, `listen` = audio only, `say` = see Uzbek, pick the foreign phrase.

## Audio notes

- Audio uses the browser's built-in voices (Web Speech API) unless a recorded file is given.
- Voices depend on the phone. Korean and Chinese are sometimes missing on Android. In that case the card explains how to install the voice (Settings → Language → Text-to-speech, Google) instead of failing silently.
- For the offline PWA (Phase 3) we'll need recorded MP3 files, because browser voices can't be cached.

## Analytics

`track()` in `src/lib/analytics.ts` pushes events to `window.dataLayer`. Add Google Tag Manager (or another tool) in `index.html` to collect them. Current events: `profession_selected`, `language_selected`, `phrase_played`, `telegram_cta_clicked`, `game_teaser_opened`, `game_started`, `game_finished`, `chat_question`, `quiz_started`, `quiz_finished`, `form_submitted`, `script_changed`.

## Honesty rules

- No testimonials, user counts or statistics are shown until real data exists. The testimonials section does not exist yet on purpose.
- Non-English translations are marked for native-speaker review.
- The compensation calculator is shown as conditional, with a note to check the current official rules.

## Quality checks

Lighthouse (mobile, local production build): Performance 99, Accessibility 100, Best Practices 100. SEO is 83 only because `[YOUR_DOMAIN]` placeholders make the canonical and robots.txt invalid; it goes up once you fill them in.

## Roadmap

- **Phase 2 (done):** 3D simulator (Level A builder, Level B driver) + Lite 2D mode, Izohchi chat trial with backend proxy (mock mode), level quiz.
- **Phase 3:** B2B section and form, certificate check, PWA offline, leaderboard, payments.

Logo files are in `public/brand/` (`logo-full.png` = full logo, `logo-mark.*` = emblem only, used in the header and footer). The favicon and `apple-touch-icon.png` are the emblem on a white square.

See `CREDITS.md` for fonts, icons and assets.
