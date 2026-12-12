import Logo from './Logo';
import ScriptToggle from './ScriptToggle';
import TelegramButton from './TelegramButton';
import { useScript } from '../lib/script';

const NAV = [
  { href: '#demo', label: 'Iboralar' },
  { href: '#izohchi', label: 'Izohchi' },
  { href: '#program', label: 'Dastur' },
  { href: '#daraja', label: 'Test' },
  { href: '#pricing', label: 'Narxlar' },
  { href: '#faq', label: 'Savollar' },
];

export default function Header() {
  const { t } = useScript();
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
      <div className="container-x flex h-16 items-center justify-between gap-2">
        <a href="#top" aria-label="Mahorat Academy — bosh sahifa" className="shrink-0">
          <Logo />
        </a>
        <nav aria-label={t('Asosiy menyu')} className="hidden xl:block">
          <ul className="flex gap-1">
            {NAV.map((n) => (
              <li key={n.href}>
                <a href={n.href} className="rounded-xl px-3 py-2 font-semibold text-navy hover:bg-bg">{t(n.label)}</a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-2">
          <ScriptToggle />
          <TelegramButton label="Telegram bot" source="header" variant="blue" className="!px-3 sm:!px-4" iconOnlyOnMobile />
        </div>
      </div>
    </header>
  );
}
