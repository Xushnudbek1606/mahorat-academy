import { Send } from 'lucide-react';
import { botLink } from '../config';
import { track } from '../lib/analytics';
import { useScript } from '../lib/script';

interface Props {
  label: string;           // Uzbek Latin text; transliterated automatically
  source: string;          // where on the page (for analytics)
  start?: string;          // bot deep-link parameter
  variant?: 'gold' | 'blue' | 'ghost';
  className?: string;
  iconOnlyOnMobile?: boolean;
}

/** The main call-to-action: opens the Telegram bot. */
export default function TelegramButton({ label, source, start, variant = 'gold', className = '', iconOnlyOnMobile }: Props) {
  const { t } = useScript();
  const cls = variant === 'gold' ? 'btn-gold' : variant === 'blue' ? 'btn-blue' : 'btn-ghost';
  return (
    <a
      href={botLink(start ?? `site_${source}`)}
      target="_blank"
      rel="noopener"
      className={`${cls} ${className}`}
      onClick={() => track('telegram_cta_clicked', { source, start })}
      aria-label={iconOnlyOnMobile ? t(label) : undefined}
    >
      <Send aria-hidden="true" className="size-5 shrink-0" />
      <span className={iconOnlyOnMobile ? 'hidden sm:inline' : ''}>{t(label)}</span>
    </a>
  );
}
