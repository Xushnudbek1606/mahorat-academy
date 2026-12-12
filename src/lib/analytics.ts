/**
 * Minimal analytics wrapper. Events are pushed to window.dataLayer (works with
 * Google Tag Manager, and is easy to forward to any other tool later).
 * In development they are also logged to the console.
 *
 * Events used: profession_selected, language_selected, phrase_played,
 * telegram_cta_clicked, game_teaser_opened, script_changed.
 * Phase 2 adds: game_started, game_finished, form_submitted.
 */
type Props = Record<string, string | number | boolean | undefined>;

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>;
  }
}

export function track(event: string, props: Props = {}): void {
  try {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event, ...props });
    if (import.meta.env.DEV) console.debug('[track]', event, props);
  } catch {
    /* analytics must never break the page */
  }
}
