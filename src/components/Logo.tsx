/** Wordmark + simple mark (speech bubble with a check). Replace with the real logo later: [LOGO_SVG]. */
export default function Logo({ dark = false }: { dark?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <svg viewBox="0 0 40 40" className="size-9 shrink-0" aria-hidden="true">
        <rect width="40" height="40" rx="11" fill={dark ? '#F2B33D' : '#13203B'} />
        <path d="M10 13.5A3.5 3.5 0 0 1 13.5 10h13a3.5 3.5 0 0 1 3.5 3.5v9a3.5 3.5 0 0 1-3.5 3.5H19l-5.5 4.5V26h0A3.5 3.5 0 0 1 10 22.5z" fill={dark ? '#13203B' : '#F2B33D'} />
        <path d="m15.5 18 3 3 6-6" fill="none" stroke={dark ? '#F2B33D' : '#13203B'} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className={`font-display text-[19px] font-bold leading-none ${dark ? 'text-white' : 'text-navy'}`}>
        Mahorat<span className={`${dark ? 'text-gold' : 'text-blue'} ${dark ? '' : 'hidden min-[420px]:inline'}`}> Academy</span>
      </span>
    </span>
  );
}
