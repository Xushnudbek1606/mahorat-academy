/**
 * Site-wide configuration. Values that you must fill in are written as [LIKE_THIS].
 * Public values can be overridden with VITE_* env vars (see .env.example).
 * Never put API keys here — everything in src/ ends up in the browser.
 */
export const TELEGRAM_BOT_URL: string =
  import.meta.env.VITE_TELEGRAM_BOT_URL || 'https://t.me/mahorat_izohchi_bot';

/** Builds a bot deep link. `start` may only contain A–Z, a–z, 0–9, _ and - (Telegram rule). */
export function botLink(start?: string): string {
  if (!start) return TELEGRAM_BOT_URL;
  return `${TELEGRAM_BOT_URL}?start=${encodeURIComponent(start)}`;
}

export const CONTACT = {
  phoneDisplay: '+998 77 267 70 96',
  phoneHref: 'tel:+998772677096',
  telegramHandle: '@mustafoyevalisher',
  telegramHref: 'https://t.me/mustafoyevalisher',
  privacyUrl: '[PRIVACY_POLICY_URL]',
};

/**
 * Premium simulator levels. Payments arrive in Phase 3, so for now every level
 * is playable and premium ones only show a "Premium" badge. Set to true once
 * paid access is checked (then premium levels show the "choose a plan" dialog).
 */
export const PREMIUM_LOCK_ENABLED = false;
