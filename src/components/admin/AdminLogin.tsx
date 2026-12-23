import { useState, type FormEvent } from 'react';
import { ArrowRight, Lock, RotateCcw, ShieldCheck } from 'lucide-react';
import { authService, type AuthUser } from '../../api/authService';
import { StayLogo } from '../StayLogo';

interface AdminLoginProps {
  onAuthenticated: (user: AuthUser) => void;
  onBackToStore: () => void;
}

export function AdminLogin({
  onAuthenticated,
  onBackToStore,
}: AdminLoginProps) {
  const mode = authService.getMode();
  const [needsLocalSetup, setNeedsLocalSetup] = useState(
    () => !authService.hasLocalAdminSetup()
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (mode === 'local-demo' && needsLocalSetup) {
      if (password !== confirmPassword) {
        setError('كلمتا المرور غير متطابقتين.');
        return;
      }
      setSubmitting(true);
      const { user, error: setupError } = await authService.setupLocalAdmin(
        email,
        password
      );
      setSubmitting(false);
      if (setupError || !user) {
        setError(setupError ?? 'تعذّر إنشاء حساب المدير التجريبي.');
        return;
      }
      onAuthenticated(user);
      return;
    }

    setSubmitting(true);
    const { user, error: signInError } = await authService.signIn(
      email,
      password
    );
    setSubmitting(false);
    if (signInError || !user) {
      setError(signInError ?? 'فشل تسجيل الدخول.');
      return;
    }
    onAuthenticated(user);
  };

  const handleResetLocalCreds = () => {
    authService.resetLocalAdmin();
    setNeedsLocalSetup(true);
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setError('');
  };

  return (
    <div
      className="min-h-screen bg-[#2E1B12] text-[#F5EFE6] flex flex-col items-center justify-center px-4 py-10 relative overflow-hidden"
      dir="rtl"
    >
      {/* Subtle ambient glow */}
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
              {needsLocalSetup
                ? 'إعداد دخول لوحة الإدارة'
                : 'تسجيل دخول لوحة الإدارة'}
            </h1>
            <p className="text-sm text-[#E9DFCE]/75">
              {mode === 'supabase'
                ? 'متصل بخدمة المصادقة Supabase Auth'
                : needsLocalSetup
                ? 'وضع المعاينة المحلي: أنشئ بريد وكلمة مرور مؤقتة لإدارة الكافيه.'
                : 'أدخل بيانات المدير للوصول إلى إدارة المنيو والإعدادات.'}
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-[#FAF6F0] text-[#2E1B12] rounded-3xl border border-[#C69763]/35 shadow-2xl p-6 sm:p-8 space-y-4"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-[#7D5838] bg-[#E9DFCE]/75 px-3.5 py-2.5 rounded-xl border border-[#3B2318]/10">
            <ShieldCheck className="w-4 h-4 text-[#9C6F3E] shrink-0" />
            <span>
              {mode === 'supabase'
                ? 'حماية كاملة عبر جلسة Supabase المشفرة.'
                : 'وضع تجريبي محلي — يتم حفظ كلمة المرور مشفرة محلياً والجلسة في الذاكرة فقط.'}
            </span>
          </div>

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
              minLength={needsLocalSetup ? 8 : 1}
              autoComplete={needsLocalSetup ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={needsLocalSetup ? '8 أحرف على الأقل' : '••••••••'}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#F5EFE6] border border-[#3B2318]/15 text-[#2E1B12] text-right placeholder:text-[#7D5838]/60 focus:outline-none focus:border-[#C69763] focus:ring-2 focus:ring-[#C69763]/20"
            />
          </label>

          {mode === 'local-demo' && needsLocalSetup && (
            <label className="block space-y-1.5 text-sm">
              <span className="font-bold text-[#3B2318]">تأكيد كلمة المرور</span>
              <input
                type="password"
                dir="ltr"
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="أعد إدخال كلمة المرور"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#F5EFE6] border border-[#3B2318]/15 text-[#2E1B12] text-right placeholder:text-[#7D5838]/60 focus:outline-none focus:border-[#C69763] focus:ring-2 focus:ring-[#C69763]/20"
              />
            </label>
          )}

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
            className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-xl bg-[#2E1B12] text-[#F5EFE6] font-display font-bold text-base hover:bg-[#3B2318] disabled:opacity-60 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C69763]"
          >
            <Lock className="w-4 h-4 text-[#C69763]" />
            <span>
              {submitting
                ? 'جاري التحقق...'
                : needsLocalSetup
                ? 'حفظ الدخول وفتح اللوحة'
                : 'دخول إلى لوحة التحكم'}
            </span>
          </button>

          {mode === 'local-demo' && !needsLocalSetup && (
            <button
              type="button"
              onClick={handleResetLocalCreds}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold text-[#7D5838] hover:text-[#2E1B12] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>إعادة تعيين بيانات المعاينة المحلية</span>
            </button>
          )}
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
