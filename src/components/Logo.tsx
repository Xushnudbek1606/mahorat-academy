/**
 * Brand logo: the emblem image (public/brand/logo-mark.*) + the name as real text
 * (crisp at any size, and readable by screen readers / search engines).
 * The full logo with text is in public/brand/logo-full.png.
 */
export default function Logo({ dark = false }: { dark?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className={dark ? 'grid shrink-0 place-items-center rounded-xl bg-white p-1' : 'shrink-0'}>
        <picture>
          <source srcSet={`${import.meta.env.BASE_URL}brand/logo-mark.webp`} type="image/webp" />
          <img src={`${import.meta.env.BASE_URL}brand/logo-mark.png`} alt="" width={40} height={44} className="block h-11 w-10" decoding="async" />
        </picture>
      </span>
      <span className={`font-display text-[19px] font-bold uppercase leading-none tracking-wide ${dark ? 'text-white' : 'text-navy'}`}>
        Mahorat
        {/* brand orange from the logo; darkened on white so it passes contrast (large bold text) */}
        <span className={`${dark ? 'text-gold' : 'hidden text-[#a8690f] sm:inline'}`}> Academy</span>
      </span>
    </span>
  );
}
