import { useState, type FormEvent } from 'react';
import { ArrowRight, Lock, ShieldCheck } from 'lucide-react';
import { authService, type AuthUser } from '../../api/authService';
import { StayLogo } from '../StayLogo';

interface AdminLoginProps {
  onAuthenticated: (user: AuthUser) => void;
  onBackToStore: () => void;
  initialError?: string;
}

export function AdminLogin({
  onAuthenticated,
  onBackToStore,
  initialError,
}: AdminLoginProps) {
  const isConfigured = authService.isConfigured();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(initialError ?? '');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { user, error: signInError } = await authService.signIn(
        email,
        password
      );
      if (signInError || !user) {
        setError(signInError ?? 'فشل تسجيل الدخول.');
        return;
      }
      onAuthenticated(user);
    } catch (signInError) {
      console.error('Unexpected admin sign-in error:', signInError);
      setError('حدث خطأ أثناء تسجيل الدخول. يرجى المحاولة مجدداً.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="min-h-screen bg-[#2E1B12] text-[#F5EFE6] flex flex-col items-center justify-center px-4 py-10 relative overflow-hidden"
      dir="rtl"
    >
      <div
        className="absolute inset-0 pointer-events-none"
        aria-hidden="true"
        style={{
          background:
            'radial-gradient(circle at 50% 25%, rgba(198,151,99,0.16) 0%, rgba(46,27,18,0) 60%)',
        }}
      />

      <div className="relative z-10 w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center gap-3">
          <StayLogo variant="footer" />
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-extrabold text-[#F5EFE6]">
              تسجيل دخول لوحة الإدارة
            </h1>
            <p className="text-sm text-[#E9DFCE]/75">
              الدخول متاح لحساب المدير الرئيسي المعتمد فقط عبر Supabase Auth.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-[#FAF6F0] text-[#2E1B12] rounded-3xl border border-[#C69763]/35 shadow-2xl p-6 sm:p-8 space-y-4"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-[#7D5838] bg-[#E9DFCE]/75 px-3.5 py-2.5 rounded-xl border border-[#3B2318]/10">
            <ShieldCheck className="w-4 h-4 text-[#9C6F3E] shrink-0" />
            <span>تُتحقق صلاحية المدير من قاعدة البيانات وسياسات RLS.</span>
          </div>

          {!isConfigured && (
            <p
              className="text-xs font-bold text-[#8A3B3B] bg-[#8A3B3B]/10 px-3.5 py-2.5 rounded-xl"
              role="alert"
            >
              Supabase غير مهيأ. أضف رابط المشروع ومفتاح anon العام إلى إعدادات
              البيئة ثم أعد تشغيل التطبيق.
            </p>
          )}

          <label className="block space-y-1.5 text-sm">
            <span className="font-bold text-[#3B2318]">البريد الإلكتروني</span>
            <input
              type="email"
              dir="ltr"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@staycafe.sa"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#F5EFE6] border border-[#3B2318]/15 text-[#2E1B12] text-right placeholder:text-[#7D5838]/60 focus:outline-none focus:border-[#C69763] focus:ring-2 focus:ring-[#C69763]/20"
            />
          </label>

          <label className="block space-y-1.5 text-sm">
            <span className="font-bold text-[#3B2318]">كلمة المرور</span>
            <input
              type="password"
              dir="ltr"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#F5EFE6] border border-[#3B2318]/15 text-[#2E1B12] text-right placeholder:text-[#7D5838]/60 focus:outline-none focus:border-[#C69763] focus:ring-2 focus:ring-[#C69763]/20"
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
            disabled={submitting || !isConfigured}
            className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-xl bg-[#2E1B12] text-[#F5EFE6] font-display font-bold text-base hover:bg-[#3B2318] disabled:opacity-60 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C69763]"
          >
            <Lock className="w-4 h-4 text-[#C69763]" />
            <span>{submitting ? 'جاري التحقق...' : 'دخول إلى لوحة التحكم'}</span>
          </button>
        </form>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#E9DFCE]/80 hover:text-[#C69763] transition-colors cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            <span>العودة إلى واجهة الكافيه</span>
          </button>
        </div>
      </div>
    </div>
  );
}
