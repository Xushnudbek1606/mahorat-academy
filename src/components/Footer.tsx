import { Phone, Send } from 'lucide-react';
import { CONTACT, botLink } from '../config';
import { track } from '../lib/analytics';
import { useScript } from '../lib/script';
import Logo from './Logo';

export default function Footer() {
  const { t } = useScript();
  const links = [
    { href: '#demo', label: 'Iboralar' },
    { href: '#simulator', label: 'Simulyator' },
    { href: '#izohchi', label: 'Izohchi AI' },
    { href: '#program', label: 'Dastur' },
    { href: '#daraja', label: 'Darajani aniqlash' },
    { href: '#pricing', label: 'Narxlar' },
    { href: '#faq', label: 'Savollar' },
  ];
  return (
    <footer className="on-dark bg-navy pb-8 pt-12 text-white">
      <div className="container-x grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
        <div className="lg:col-span-2">
          <Logo dark />
          <p className="mt-3 max-w-sm text-white/75">{t("Xorijda ishlash uchun kasbiy til — 3 oyda. Ishda kerak bo'ladigan tayyor iboralar.")}</p>
        </div>
        <nav aria-label={t('Sahifa bo\'limlari')}>
          <h2 className="font-display text-lg font-bold">{t("Bo'limlar")}</h2>
          <ul className="mt-3 flex flex-col">
            {links.map((l) => (
              <li key={l.href}>
                <a href={l.href} className="inline-block py-1.5 text-white/80 hover:text-gold">{t(l.label)}</a>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <h2 className="font-display text-lg font-bold">{t('Aloqa')}</h2>
          <ul className="mt-3 flex flex-col gap-1">
            <li>
              <a href={CONTACT.phoneHref} className="inline-flex min-h-11 items-center gap-2 text-white/90 hover:text-gold">
                <Phone aria-hidden="true" className="size-5 text-gold" /> {CONTACT.phoneDisplay}
              </a>
            </li>
            <li>
              <a href={CONTACT.telegramHref} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center gap-2 text-white/90 hover:text-gold" onClick={() => track('telegram_cta_clicked', { source: 'footer_contact' })}>
                <Send aria-hidden="true" className="size-5 text-gold" /> {CONTACT.telegramHandle}
              </a>
            </li>
            <li>
              <a href={botLink('site_footer')} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center gap-2 text-white/90 hover:text-gold" onClick={() => track('telegram_cta_clicked', { source: 'footer_bot' })}>
                <Send aria-hidden="true" className="size-5 text-gold" /> Telegram bot
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="container-x mt-10 flex flex-col gap-2 border-t border-white/15 pt-6 text-[15px] text-white/65 sm:flex-row sm:justify-between">
        <p>© {new Date().getFullYear()} Mahorat Academy</p>
        <a href={CONTACT.privacyUrl} className="hover:text-gold">{t('Maxfiylik siyosati')}</a>
      </div>
    </footer>
  );
}
