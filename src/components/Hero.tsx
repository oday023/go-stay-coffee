import { ArrowDownLeft, Calendar, Clock } from 'lucide-react';
import type { CafeSettings } from '../types';
import { QuoteRotator } from './QuoteRotator';
import { StayLogo } from './StayLogo';

interface HeroProps {
  settings: CafeSettings;
  categoriesCount: number;
  itemsCount: number;
}

export function Hero({ settings, categoriesCount, itemsCount }: HeroProps) {
  const currentHour = new Date().getHours();
  const isOpen =
    settings.statusMode === 'open'
      ? true
      : settings.statusMode === 'closed'
      ? false
      : currentHour >= settings.openHour && currentHour < settings.closeHour;

  return (
    <section
      id="hero"
      className="relative overflow-hidden bg-[#2E1B12] text-[#F5EFE6] border-b border-[#C69763]/20"
    >
      {/* Subtle warm radial atmosphere & fine architectural linework */}
      <div
        className="absolute inset-0 pointer-events-none"
        aria-hidden="true"
        style={{
          background:
            'radial-gradient(ellipse 65% 75% at 18% 50%, rgba(198,151,99,0.16) 0%, rgba(59,35,24,0.35) 48%, rgba(46,27,18,0) 80%)',
        }}
      />
      <svg
        className="absolute -left-24 -bottom-24 w-[420px] h-[420px] text-[#C69763]/[0.08] pointer-events-none"
        viewBox="0 0 400 400"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="200" cy="200" r="190" stroke="currentColor" strokeWidth="1" />
        <circle cx="200" cy="200" r="145" stroke="currentColor" strokeWidth="1" />
        <circle cx="200" cy="200" r="100" stroke="currentColor" strokeWidth="1" />
      </svg>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Content column (Start / Right in RTL) */}
          <div className="lg:col-span-7 flex flex-col items-start gap-6">
            {/* Opening status badge (requested explicitly; restrained hairline style, no pulsing dots) */}
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full border border-[#C69763]/40 bg-[#3B2318]/90 text-xs sm:text-sm text-[#E9DFCE]">
              <Clock className="w-3.5 h-3.5 text-[#C69763] shrink-0" strokeWidth={2} />
              <span className="font-semibold text-[#C69763]">
                {isOpen ? 'مفتوح الآن' : 'مغلق حالياً'}
              </span>
              <span aria-hidden="true" className="text-[#C69763]/50">
                ·
              </span>
              <span className="tabular-nums">{settings.hoursShort}</span>
            </div>

            <div className="space-y-4">
              <h1
                className="font-display font-extrabold text-[#F5EFE6] leading-[1.2] tracking-normal"
                style={{
                  fontSize: 'clamp(2.15rem, 4.2vw, 3.6rem)',
                  textWrap: 'balance',
                }}
              >
                قهوتك الهادئة، ووقتك الذي يستحق البقاء
              </h1>
              <p className="text-base sm:text-lg text-[#E9DFCE]/85 leading-relaxed max-w-xl">
                في كافيه <span className="text-[#C69763] font-semibold">Stay</span> نجمع
                بين القهوة المختصة المحمصة بعناية، والمشروبات الباردة المنعشة،
                والحلويات التي تُحضّر طازجة لتكتمل لحظتك.
              </p>
              <QuoteRotator />
            </div>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#menu"
                className="inline-flex items-center gap-2 px-6 py-3 min-h-[46px] rounded-xl bg-[#C69763] text-[#2E1B12] font-bold text-sm sm:text-base hover:bg-[#D4A773] active:scale-[0.98] transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5EFE6]"
              >
                <span>تصفح المنيو</span>
                <ArrowDownLeft className="w-4 h-4 shrink-0" strokeWidth={2.3} />
              </a>
              <a
                href="#reservation"
                className="inline-flex items-center gap-2 px-6 py-3 min-h-[46px] rounded-xl border border-[#E9DFCE]/35 text-[#F5EFE6] font-semibold text-sm sm:text-base hover:bg-[#3B2318] hover:border-[#C69763]/70 transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C69763]"
              >
                <Calendar className="w-4 h-4 shrink-0 text-[#C69763]" strokeWidth={2} />
                <span>احجز طاولة</span>
              </a>
            </div>

            {/* Clean unboxed metadata strip */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-4 border-t border-[#C69763]/20 text-xs sm:text-sm text-[#E9DFCE]/75 w-full max-w-xl">
              <span className="tabular-nums">
                <strong className="text-[#F5EFE6] font-bold">
                  {categoriesCount}
                </strong>{' '}
                أقسام رئيسية
              </span>
              <span aria-hidden="true" className="text-[#C69763]/50">
                ·
              </span>
              <span className="tabular-nums">
                <strong className="text-[#F5EFE6] font-bold">
                  {itemsCount}
                </strong>{' '}
                صنفاً مختاراً
              </span>
              <span aria-hidden="true" className="text-[#C69763]/50">
                ·
              </span>
              <span>داخل الكافيه · استلام سريع · توصيل</span>
            </div>
          </div>

          {/* Logo Showcase column (End / Left in RTL) */}
          <div className="lg:col-span-5 flex items-center justify-center lg:justify-end">
            <div className="relative w-full max-w-[380px] aspect-square">
              {/* Decorative offset hairline frame */}
              <div
                className="absolute -inset-3 rounded-[2.4rem] border border-[#C69763]/25 pointer-events-none"
                aria-hidden="true"
              />
              <div className="relative w-full h-full rounded-[2rem] border border-[#C69763]/35 bg-[#462E23] shadow-2xl shadow-black/40 overflow-hidden">
                <StayLogo variant="hero" className="w-full h-full" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
