import { useEffect, useState } from 'react';

const QUOTES = [
  'كل رشفة قهوة بداية لحكاية جميلة.',
  'في ستاي، خذ وقتك... فبعض اللحظات تستحق أن تطول.',
  'القهوة أجمل حين تشاركها لحظة هادئة.',
  'ابدأ يومك على مهل، وبفنجان تحبه.',
  'تفاصيل صغيرة، ومذاق يبقى.',
];

export function QuoteRotator() {
  const [quoteIndex, setQuoteIndex] = useState(0);

  useEffect(() => {
    let intervalId: number | null = null;
    const startRotation = () => {
      if (document.hidden || intervalId !== null) return;
      intervalId = window.setInterval(() => {
        setQuoteIndex((current) => (current + 1) % QUOTES.length);
      }, 10_000);
    };
    const stopRotation = () => {
      if (intervalId !== null) {
        window.clearInterval(intervalId);
        intervalId = null;
      }
    };
    const handleVisibilityChange = () => {
      if (document.hidden) stopRotation();
      else startRotation();
    };

    startRotation();
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      stopRotation();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  return (
    <blockquote
      className="min-h-7 border-r-2 border-[#C69763]/60 pr-3 text-sm sm:text-base text-[#E9DFCE]/75"
      aria-live="polite"
      aria-atomic="true"
    >
      <span key={quoteIndex} className="animate-stay-quote inline-block">
        «{QUOTES[quoteIndex]}»
      </span>
    </blockquote>
  );
}
