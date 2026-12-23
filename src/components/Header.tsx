import { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { StayLogo } from './StayLogo';

interface HeaderProps {
  cartCount: number;
  onOpenCart: () => void;
}

const NAV_LINKS = [
  { href: '#hero', label: 'الرئيسية' },
  { href: '#menu', label: 'المنيو' },
  { href: '#about', label: 'عن الكافيه' },
  { href: '#reservation', label: 'الحجز والتواصل' },
];

export function Header({ cartCount, onOpenCart }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full bg-[#2E1B12]/95 backdrop-blur-md border-b border-[#C69763]/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Brand mark */}
        <a
          href="#hero"
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C69763] rounded-xl shrink-0"
          aria-label="العودة إلى الرئيسية — Stay Café"
        >
          <StayLogo variant="header" />
        </a>

        {/* Zone 2: 4 single-line navigation links */}
        <nav
          className="hidden md:flex items-center gap-7 lg:gap-9 text-sm font-medium text-[#E9DFCE]/85"
          aria-label="التنقل الرئيسي"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="relative py-1 whitespace-nowrap shrink-0 hover:text-[#F5EFE6] transition-colors after:content-[''] after:absolute after:bottom-0 after:right-0 after:w-0 after:h-[1.5px] after:bg-[#C69763] after:transition-all after:duration-200 hover:after:w-full focus-visible:outline-none focus-visible:text-[#C69763]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Primary cart action (+ compact mobile drawer toggle) */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-xl bg-[#C69763] text-[#2E1B12] text-sm font-bold hover:bg-[#D4A773] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5EFE6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#2E1B12]"
            aria-label={`فتح السلة والطلب (${cartCount} أصناف)`}
          >
            <ShoppingBag className="w-4 h-4 shrink-0" strokeWidth={2.2} />
            <span>السلة / الطلب</span>
            <span
              className="inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 rounded-lg bg-[#2E1B12] text-[#F5EFE6] text-xs font-bold tabular-nums"
              aria-live="polite"
            >
              {cartCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl border border-[#C69763]/30 text-[#F5EFE6] hover:bg-[#3B2318] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C69763]"
            aria-label={mobileMenuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Compact mobile navigation drawer */}
      {mobileMenuOpen && (
        <nav
          className="md:hidden border-t border-[#C69763]/15 bg-[#2E1B12] px-4 py-3 animate-stay-fade"
          aria-label="قائمة الجوال"
        >
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2.5 rounded-lg text-sm font-medium text-[#E9DFCE] hover:bg-[#3B2318] hover:text-[#C69763] transition-colors"
              >
                {link.label}
              </a>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
