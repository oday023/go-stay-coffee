import { useState } from 'react';

interface StayLogoProps {
  /** Visual size preset or custom class */
  variant?: 'header' | 'hero' | 'footer';
  className?: string;
}

function AnimatedStayWord({ className = '' }: { className?: string }) {
  return (
    <span
      role="img"
      aria-label="Stay"
      dir="ltr"
      className={className}
    >
      {'Stay'.split('').map((letter, index) => (
        <span
          key={`${letter}-${index}`}
          className="stay-logo-letter"
          style={{ animationDelay: `${850 + index * 130}ms` }}
        >
          <span
            className="stay-logo-glyph"
            style={{ animationDelay: `${index * 95}ms` }}
          >
            {letter}
          </span>
        </span>
      ))}
    </span>
  );
}

const LOGO_SRC = '/assets/aistudio/IMG-20261219-WA0247_fff2beb4.jpg';

/**
 * Hand-drawn organic inline SVG matching the attached Stay brand mark.
 * Used automatically if the local logo image fails to load.
 */
function StayLogoFallbackSvg({
  color = '#E9DFCE',
  className = 'w-full h-full',
}: {
  color?: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 220 220"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Top rounded smiling 'e' */}
      <path
        d="M84 42c-18 0-30 14-30 33 0 18 11 31 28 31 12 0 22-4 27-11 2-3 1-7-3-8-4-1-8 1-11 2-4 1-7-1-6-4 3-3 11-5 17-3 5 1 7-3 6-9-2-19-12-31-28-31z"
        fill={color}
      />
      {/* Closed smiling eye curve inside top 'e' */}
      <path
        d="M72 67c2 7 10 9 15 3"
        stroke="#462E23"
        strokeWidth="4.2"
        strokeLinecap="round"
        fill="none"
      />
      {/* Top right organic 'o' */}
      <path
        d="M137 51c-12 0-20 9-20 22s8 22 20 22 21-9 21-22-8-22-21-22zm0 14c4 0 7 4 7 8s-3 8-7 8-7-4-7-8 3-8 7-8z"
        fill={color}
      />
      {/* Sweeping organic 't' crossbar */}
      <path
        d="M52 118c25-8 73-14 114-14 5 0 6 5 1 7-28 9-67 12-113 13-5 0-6-5-2-6z"
        fill={color}
      />
      {/* Organic 's' */}
      <path
        d="M46 135c-8 1-13 6-12 13 1 6 6 9 13 11 4 1 6 3 5 6-1 2-4 3-8 2-3-1-6-3-8-2-3 1-4 5-2 8 3 5 11 7 18 6 9-1 15-7 14-15-1-6-6-10-13-12-4-1-6-3-5-5 1-2 4-3 7-2 3 1 6 2 8 0 3-2 2-6-1-8-4-2-10-3-16-2z"
        fill={color}
      />
      {/* Organic 't' stem */}
      <path
        d="M90 116c-5 0-8 4-8 10-1 12-1 26 0 38 1 11 9 16 19 15 6-1 9-5 8-9-1-4-5-5-9-4-4 1-6-2-6-7 0-11 1-24 2-34 1-6-2-9-6-9z"
        fill={color}
      />
      {/* Organic 'a' */}
      <path
        d="M126 132c-12 1-20 11-19 24 1 12 9 20 20 20 7 0 13-3 17-8 1 4 4 7 9 6 4-1 6-5 5-10-1-9-3-18-7-24-5-6-14-9-25-8zm3 14c5 0 8 4 8 9s-3 9-8 9-8-4-8-9 3-9 8-9z"
        fill={color}
      />
      {/* Organic 'y' */}
      <path
        d="M167 132c-5 1-7 5-6 11 2 9 7 16 16 17 2 0 4 0 5-1-1 5-4 8-10 8-3 0-6-1-8 1-3 2-3 7 0 9 5 4 14 4 21 0 9-5 13-16 11-31-1-8-4-14-9-14-5 0-7 4-7 10 0 5 1 9 1 12-1 0-2 0-3-1-4-2-6-6-6-12 0-5-2-9-5-9z"
        fill={color}
      />
    </svg>
  );
}

/**
 * Stay Café brand logo embedding the attached asset cleanly,
 * with a seamless inline SVG fallback matching the exact hand-drawn mark.
 */
export function StayLogo({ variant = 'header', className = '' }: StayLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (variant === 'hero') {
    return (
      <div
        className={`stay-logo-feature relative flex items-center justify-center rounded-[2rem] bg-[#462E23] overflow-hidden select-none ${className}`}
      >
        {!imgFailed ? (
          <img
            src={LOGO_SRC}
            alt="شعار كافيه Stay"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover scale-[1.04]"
          />
        ) : (
          <div className="w-[74%] h-[74%] flex items-center justify-center">
            <StayLogoFallbackSvg color="#E9DFCE" />
          </div>
        )}
      </div>
    );
  }

  if (variant === 'footer') {
    return (
      <div className={`flex items-center gap-3 select-none ${className}`}>
        <div className="stay-logo-mark relative w-12 h-12 rounded-xl bg-[#462E23] border border-[#C69763]/30 overflow-hidden shrink-0 flex items-center justify-center">
          {!imgFailed ? (
            <img
              src={LOGO_SRC}
              alt="Stay Café"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover scale-[1.75]"
            />
          ) : (
            <StayLogoFallbackSvg color="#E9DFCE" className="w-10 h-10" />
          )}
        </div>
        <div className="flex flex-col leading-tight">
          <AnimatedStayWord className="font-display text-xl font-bold text-[#F5EFE6] tracking-wide" />
          <span className="text-xs text-[#C69763]">كافيه وحلويات</span>
        </div>
      </div>
    );
  }

  // Header compact single-zone brand mark
  return (
    <div className={`flex items-center gap-2.5 shrink-0 select-none ${className}`}>
      <div className="stay-logo-mark relative w-10 h-10 rounded-xl bg-[#462E23] border border-[#C69763]/35 overflow-hidden shrink-0 flex items-center justify-center">
        {!imgFailed ? (
          <img
            src={LOGO_SRC}
            alt="شعار Stay"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover scale-[1.82]"
          />
        ) : (
          <StayLogoFallbackSvg color="#E9DFCE" className="w-8 h-8" />
        )}
      </div>
      <AnimatedStayWord className="font-display text-xl font-extrabold text-[#F5EFE6] tracking-wide whitespace-nowrap" />
    </div>
  );
}
