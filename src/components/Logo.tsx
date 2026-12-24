import { BRAND } from '../lib/brand';

export default function Logo() {
  return (
    <span className="figure flex items-center gap-2.5 text-lg">
      <svg viewBox="4 4 24 24" className="size-7 fill-accent" aria-hidden><rect x="13" y="5" width="6" height="6" rx="1.6" /><rect x="13" y="12.5" width="6" height="6" rx="1.6" /><g opacity=".55"><rect x="5.5" y="12.5" width="6" height="6" rx="1.6" /><rect x="20.5" y="12.5" width="6" height="6" rx="1.6" /></g><rect x="13" y="20" width="6" height="6" rx="1.6" opacity=".3" /></svg>
      {BRAND}
    </span>
  );
}
