import type { CafeSettings } from '../types';
import { StayLogo } from './StayLogo';

interface FooterProps {
  settings: CafeSettings;
}

export function Footer({ settings }: FooterProps) {
  return (
    <footer className="bg-[#2E1B12] text-[#E9DFCE] border-t border-[#C69763]/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-8 border-b border-[#C69763]/15">
          <div className="space-y-2">
            <StayLogo variant="footer" />
            <p className="text-xs sm:text-sm text-[#E9DFCE]/70 max-w-sm">
              قهوة مختصة وحلويات طازجة تُقدّم في أجواء هادئة تدعوك للبقاء.
            </p>
          </div>

          <nav
            className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[#E9DFCE]/80"
            aria-label="روابط سريعة"
          >
            <a href="#hero" className="hover:text-[#C69763] transition-colors">
              الرئيسية
            </a>
            <a href="#menu" className="hover:text-[#C69763] transition-colors">
              المنيو
            </a>
            <a href="#about" className="hover:text-[#C69763] transition-colors">
              عن الكافيه
            </a>
            <a
              href="#reservation"
              className="hover:text-[#C69763] transition-colors"
            >
              الحجز والتواصل
            </a>
          </nav>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#E9DFCE]/60">
          <p>© {new Date().getFullYear()} Stay Café. جميع الحقوق محفوظة.</p>
          <p className="tabular-nums">{settings.hoursDisplay}</p>
        </div>
      </div>
    </footer>
  );
}
