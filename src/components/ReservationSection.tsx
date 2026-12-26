import { useState, type FormEvent } from 'react';
import {
  CalendarCheck,
  Clock,
  Mail,
  MapPin,
  Minus,
  Phone,
  Plus,
} from 'lucide-react';
import { createReservation } from '../api/menuService';
import type { CafeSettings, ReservationDetails } from '../types';
import { buildTelHref, buildWhatsAppHref } from '../utils/safeUrl';

interface ReservationSectionProps {
  settings: CafeSettings;
}

const TIME_SLOTS = [
  '10:00 ص',
  '12:30 م',
  '03:00 م',
  '05:30 م',
  '07:30 م',
  '09:00 م',
  '10:30 م',
];

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Stylized inline architectural map card showing Stay Café pin without external links. */
function StayLocationMapSvg() {
  return (
    <div className="relative w-full h-48 rounded-2xl overflow-hidden bg-[#2E1B12] border border-[#C69763]/25">
      <svg
        viewBox="0 0 420 190"
        className="w-full h-full object-cover"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="خريطة تقريبية لموقع كافيه Stay"
      >
        {/* Subtle grid blocks */}
        <rect width="420" height="190" fill="#352016" />
        <g fill="#3E261A">
          <rect x="18" y="18" width="90" height="54" rx="6" />
          <rect x="132" y="18" width="118" height="44" rx="6" />
          <rect x="276" y="18" width="124" height="56" rx="6" />
          <rect x="18" y="96" width="84" height="72" rx="6" />
          <rect x="128" y="96" width="126" height="74" rx="6" />
          <rect x="282" y="102" width="118" height="66" rx="6" />
        </g>

        {/* Quiet park accent */}
        <rect
          x="292"
          y="112"
          width="64"
          height="46"
          rx="8"
          fill="#4E5B3A"
          opacity="0.38"
        />

        {/* Roads */}
        <path
          d="M0 84 Q140 72 260 88 T420 84"
          stroke="#C69763"
          strokeWidth="12"
          fill="none"
          opacity="0.22"
        />
        <path
          d="M0 84 Q140 72 260 88 T420 84"
          stroke="#E9DFCE"
          strokeWidth="1.2"
          strokeDasharray="6 6"
          fill="none"
          opacity="0.35"
        />
        <path
          d="M118 0 L118 190"
          stroke="#C69763"
          strokeWidth="9"
          opacity="0.18"
        />
        <path
          d="M264 0 L264 190"
          stroke="#C69763"
          strokeWidth="10"
          opacity="0.2"
        />

        {/* Location pin */}
        <g transform="translate(210, 82)">
          <circle cx="0" cy="0" r="24" fill="#C69763" opacity="0.18" />
          <circle cx="0" cy="0" r="14" fill="#C69763" opacity="0.32" />
          <path
            d="M0 -24 C-11 -24 -18 -16 -18 -6 C-18 8 0 22 0 22 C0 22 18 8 18 -6 C18 -16 11 -24 0 -24 Z"
            fill="#C69763"
            stroke="#F5EFE6"
            strokeWidth="2"
          />
          <circle cx="0" cy="-7" r="5" fill="#2E1B12" />
        </g>

        {/* Minimal label tag */}
        <g transform="translate(210, 32)">
          <rect
            x="-44"
            y="-12"
            width="88"
            height="24"
            rx="12"
            fill="#2E1B12"
            stroke="#C69763"
            strokeWidth="1"
          />
          <text
            x="0"
            y="4"
            textAnchor="middle"
            fill="#F5EFE6"
            fontSize="11"
            fontWeight="700"
            fontFamily="Cairo, sans-serif"
          >
            Stay Café
          </text>
        </g>
      </svg>
    </div>
  );
}

export function ReservationSection({ settings }: ReservationSectionProps) {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [guests, setGuests] = useState(2);
  const [date, setDate] = useState(getTodayIso());
  const [time, setTime] = useState(TIME_SLOTS[4]);
  const [seating, setSeating] = useState<'indoor' | 'outdoor'>('indoor');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<ReservationDetails | null>(
    null
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setError('يرجى إدخال اسمك الكامل لتأكيد الحجز.');
      return;
    }
    if (phone.trim().length < 8) {
      setError('يرجى إدخال رقم جوال صحيح.');
      return;
    }

    setError('');
    const code = `STY-${2100 + Math.floor(Math.random() * 7800)}`;
    const details: ReservationDetails = {
      code,
      fullName: fullName.trim(),
      phone: phone.trim(),
      guests,
      date,
      time,
      seating,
      notes: notes.trim(),
    };

    setSubmitting(true);
    try {
      await createReservation(details);
      setConfirmation(details);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'تعذّر حفظ الحجز. يرجى المحاولة مجدداً.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappHref = buildWhatsAppHref(settings.whatsapp);

  return (
    <section
      id="reservation"
      className="py-16 sm:py-20 bg-[#E9DFCE]/70 border-t border-[#3B2318]/10"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="space-y-2 max-w-2xl">
          <p className="text-sm font-semibold text-[#9C6F3E]">الحجز والتواصل</p>
          <h2
            className="font-display text-3xl sm:text-4xl font-extrabold text-[#2E1B12]"
            style={{ textWrap: 'balance' }}
          >
            احجز طاولتك مسبقاً واستمتع بوقتك
          </h2>
          <p className="text-sm sm:text-base text-[#3B2318]/80 leading-relaxed">
            سواءً كنت تخطط لجلسة عمل هادئة أو لقاء مع الأصدقاء، احجز طاولتك
            وسنجهزها لك قبل وصولك.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Reservation Form / Confirmation (Start / Right in RTL) */}
          <div className="lg:col-span-7 bg-[#FAF6F0] border border-[#3B2318]/12 rounded-3xl p-6 sm:p-8 flex flex-col justify-between">
            {confirmation ? (
              <div className="flex flex-col items-center text-center justify-center flex-1 gap-5 py-6 animate-stay-fade">
                <div className="w-16 h-16 rounded-2xl bg-[#657D39]/15 text-[#52682B] flex items-center justify-center">
                  <CalendarCheck className="w-8 h-8" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="font-display text-2xl font-extrabold text-[#2E1B12]">
                    تم تأكيد حجزك بنجاح
                  </h3>
                  <p className="text-sm text-[#3B2318]/80">
                    بانتظار زيارتك في كافيه Stay، {confirmation.fullName}.
                  </p>
                </div>

                <div className="w-full max-w-md rounded-2xl bg-[#E9DFCE]/75 border border-[#3B2318]/10 p-4 text-sm divide-y divide-[#3B2318]/10 text-right">
                  <div className="flex justify-between py-2">
                    <span className="text-[#3B2318]/75">رقم الحجز</span>
                    <span
                      className="font-display font-bold text-[#2E1B12] tabular-nums"
                      dir="ltr"
                    >
                      {confirmation.code}
                    </span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-[#3B2318]/75">التاريخ والوقت</span>
                    <span className="font-bold tabular-nums">
                      {confirmation.date} · {confirmation.time}
                    </span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-[#3B2318]/75">عدد الأشخاص</span>
                    <span className="font-bold tabular-nums">
                      {confirmation.guests} أشخاص
                    </span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-[#3B2318]/75">نوع الجلسة</span>
                    <span className="font-bold">
                      {confirmation.seating === 'indoor'
                        ? 'داخلية هادئة'
                        : 'خارجية'}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setConfirmation(null);
                    setNotes('');
                  }}
                  className="px-6 py-2.5 rounded-xl bg-[#2E1B12] text-[#F5EFE6] text-sm font-bold hover:bg-[#3B2318] transition-colors cursor-pointer"
                >
                  حجز طاولة أخرى
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="space-y-1.5 text-sm">
                    <span className="font-bold text-[#3B2318]">الاسم الكامل</span>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="اكتب اسمك"
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#F5EFE6] border border-[#3B2318]/15 text-[#2E1B12] placeholder:text-[#7D5838]/65 focus:outline-none focus:border-[#C69763] focus:ring-2 focus:ring-[#C69763]/20"
                    />
                  </label>

                  <label className="space-y-1.5 text-sm">
                    <span className="font-bold text-[#3B2318]">رقم الجوال</span>
                    <input
                      type="tel"
                      dir="ltr"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="05XXXXXXXX"
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#F5EFE6] border border-[#3B2318]/15 text-[#2E1B12] text-right placeholder:text-[#7D5838]/65 focus:outline-none focus:border-[#C69763] focus:ring-2 focus:ring-[#C69763]/20"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="space-y-1.5 text-sm">
                    <span className="font-bold text-[#3B2318]">التاريخ</span>
                    <input
                      type="date"
                      value={date}
                      min={getTodayIso()}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#F5EFE6] border border-[#3B2318]/15 text-[#2E1B12] focus:outline-none focus:border-[#C69763] focus:ring-2 focus:ring-[#C69763]/20"
                    />
                  </label>

                  <div className="space-y-1.5 text-sm">
                    <span className="block font-bold text-[#3B2318]">
                      عدد الأشخاص
                    </span>
                    <div className="flex items-center justify-between min-h-[44px] px-2 rounded-xl bg-[#F5EFE6] border border-[#3B2318]/15">
                      <button
                        type="button"
                        onClick={() => setGuests((g) => Math.max(1, g - 1))}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-[#2E1B12] hover:bg-[#E9DFCE] transition-colors cursor-pointer"
                        aria-label="تقليل عدد الأشخاص"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="font-display font-bold text-base tabular-nums">
                        {guests} {guests === 1 ? 'شخص' : 'أشخاص'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setGuests((g) => Math.min(12, g + 1))}
                        className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#2E1B12] text-[#F5EFE6] hover:bg-[#3B2318] transition-colors cursor-pointer"
                        aria-label="زيادة عدد الأشخاص"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Time Slots */}
                <div className="space-y-2 text-sm">
                  <span className="block font-bold text-[#3B2318]">
                    الوقت المناسب
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {TIME_SLOTS.map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setTime(slot)}
                        className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold tabular-nums transition-all cursor-pointer border ${
                          time === slot
                            ? 'bg-[#2E1B12] text-[#F5EFE6] border-[#2E1B12]'
                            : 'bg-[#F5EFE6] text-[#3B2318] border-[#3B2318]/15 hover:border-[#C69763]'
                        }`}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Seating Type */}
                <div className="space-y-2 text-sm">
                  <span className="block font-bold text-[#3B2318]">نوع الجلسة</span>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setSeating('indoor')}
                      className={`py-2.5 px-3 rounded-xl text-sm font-bold border transition-all cursor-pointer ${
                        seating === 'indoor'
                          ? 'bg-[#2E1B12] text-[#F5EFE6] border-[#2E1B12]'
                          : 'bg-[#F5EFE6] text-[#3B2318] border-[#3B2318]/15 hover:border-[#C69763]'
                      }`}
                    >
                      جلسة داخلية هادئة
                    </button>
                    <button
                      type="button"
                      onClick={() => setSeating('outdoor')}
                      className={`py-2.5 px-3 rounded-xl text-sm font-bold border transition-all cursor-pointer ${
                        seating === 'outdoor'
                          ? 'bg-[#2E1B12] text-[#F5EFE6] border-[#2E1B12]'
                          : 'bg-[#F5EFE6] text-[#3B2318] border-[#3B2318]/15 hover:border-[#C69763]'
                      }`}
                    >
                      جلسة خارجية
                    </button>
                  </div>
                </div>

                <label className="block space-y-1.5 text-sm">
                  <span className="font-bold text-[#3B2318]">
                    ملاحظات إضافية (اختياري)
                  </span>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="مثال: طاولة قريبة من المقبس أو مناسبة خاصة"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#F5EFE6] border border-[#3B2318]/15 text-[#2E1B12] placeholder:text-[#7D5838]/65 focus:outline-none focus:border-[#C69763] focus:ring-2 focus:ring-[#C69763]/20"
                  />
                </label>

                {error && (
                  <p
                    className="text-xs font-bold text-[#8A3B3B] bg-[#8A3B3B]/10 px-3.5 py-2.5 rounded-xl"
                    role="alert"
                  >
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 rounded-xl bg-[#C69763] text-[#2E1B12] font-display font-extrabold text-base hover:bg-[#D4A773] active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E1B12]"
                >
                  {submitting ? 'جاري تسجيل الحجز...' : 'تأكيد حجز الطاولة'}
                </button>
              </form>
            )}
          </div>

          {/* Location & Hours Info (End / Left in RTL) */}
          <div className="lg:col-span-5 bg-[#2E1B12] text-[#F5EFE6] rounded-3xl p-6 sm:p-8 flex flex-col justify-between gap-6 border border-[#C69763]/25">
            <div className="space-y-5">
              <h3 className="font-display text-2xl font-bold text-[#F5EFE6]">
                الموقع وأوقات العمل
              </h3>

              <StayLocationMapSvg />

              <ul className="space-y-4 text-sm text-[#E9DFCE]/90">
                <li className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[#C69763] mt-1 shrink-0" />
                  <div className="space-y-0.5">
                    <p className="font-bold text-[#F5EFE6]">{settings.address}</p>
                    <p className="text-xs text-[#E9DFCE]/70">{settings.city}</p>
                  </div>
                </li>

                <li className="flex items-start gap-3">
                  <Clock className="w-4 h-4 text-[#C69763] mt-1 shrink-0" />
                  <div className="space-y-0.5">
                    <p className="font-bold text-[#F5EFE6]">أوقات الدوام</p>
                    <p className="text-xs text-[#E9DFCE]/75 tabular-nums">
                      {settings.hoursDisplay}
                    </p>
                  </div>
                </li>

                <li className="flex items-start gap-3">
                  <Phone className="w-4 h-4 text-[#C69763] mt-1 shrink-0" />
                  <div className="space-y-0.5">
                    <p className="font-bold text-[#F5EFE6]">الهاتف / واتساب</p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <a
                        href={buildTelHref(settings.phone)}
                        dir="ltr"
                        className="text-xs text-[#C69763] hover:underline tabular-nums inline-block"
                      >
                        {settings.phone}
                      </a>
                      {whatsappHref && (
                        <a
                          href={whatsappHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-[#E9DFCE]/80 hover:text-[#C69763] underline underline-offset-4"
                        >
                          محادثة واتساب
                        </a>
                      )}
                    </div>
                  </div>
                </li>

                <li className="flex items-start gap-3">
                  <Mail className="w-4 h-4 text-[#C69763] mt-1 shrink-0" />
                  <div className="space-y-0.5">
                    <p className="font-bold text-[#F5EFE6]">التواصل</p>
                    <p className="text-xs text-[#E9DFCE]/75" dir="ltr" style={{ textAlign: 'right' }}>
                      {settings.email} · {settings.instagram}
                    </p>
                  </div>
                </li>
              </ul>
            </div>

            <div className="pt-4 border-t border-[#C69763]/20 flex items-center justify-between text-xs text-[#E9DFCE]/70">
              <span>مواقف سيارات متوفرة أمام الكافيه</span>
              <span className="text-[#C69763] font-semibold">Wi-Fi مجاني</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
