import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';

export interface AuthUser {
  id: string;
  email: string;
  mode: 'supabase';
}

type AuthResult = { user: AuthUser | null; error: string | null };

async function getAuthorizedUser(expectedUserId?: string): Promise<AuthResult> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      user: null,
      error: 'تسجيل الدخول غير متاح. يرجى إعداد اتصال Supabase أولاً.',
    };
  }

  try {
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();
    if (userError || !user || (expectedUserId && user.id !== expectedUserId)) {
      return {
        user: null,
        error: 'تعذّر التحقق من جلسة الدخول. يرجى تسجيل الدخول مجدداً.',
      };
    }

    const { data: isSuperAdmin, error: roleError } = await supabase.rpc(
      'is_super_admin'
    );
    if (roleError) {
      console.error('Failed to verify the Super Admin role:', roleError);
      return {
        user: null,
        error: 'تعذّر التحقق من صلاحيات المدير. تحقق من إعداد قاعدة البيانات والاتصال.',
      };
    }
    if (isSuperAdmin !== true) {
      return {
        user: null,
        error: 'هذا الحساب غير مخوّل للوصول إلى لوحة الإدارة.',
      };
    }

    return {
      user: {
        id: user.id,
        email: user.email ?? '',
        mode: 'supabase',
      },
      error: null,
    };
  } catch (error) {
    console.error('Unexpected error while verifying the Super Admin:', error);
    return {
      user: null,
      error: 'تعذّر الاتصال بخدمة المصادقة. تحقق من الاتصال ثم حاول مجدداً.',
    };
  }
}

export const authService = {
  isConfigured(): boolean {
    return isSupabaseConfigured;
  },

  async signIn(email: string, password: string): Promise<AuthResult> {
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password) {
      return { user: null, error: 'يرجى إدخال البريد الإلكتروني وكلمة المرور.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return {
        user: null,
        error: 'تسجيل الدخول غير متاح. يرجى إعداد اتصال Supabase أولاً.',
      };
    }

    let error: { message: string } | null;
    try {
      ({ error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      }));
    } catch (signInError) {
      console.error('Unexpected Supabase sign-in error:', signInError);
      return {
        user: null,
        error: 'تعذّر الاتصال بخدمة تسجيل الدخول. تحقق من الاتصال ثم حاول مجدداً.',
      };
    }
    if (error) {
      console.error('Supabase sign-in failed:', error);
      return {
        user: null,
        error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة، أو تعذّر الاتصال بالخادم.',
      };
    }

    const result = await getAuthorizedUser();
    if (!result.user) {
      try {
        const { error: signOutError } = await supabase.auth.signOut();
        if (signOutError) {
          console.error('Failed to clear unauthorized Supabase session:', signOutError);
        }
      } catch (signOutError) {
        console.error('Failed to clear unauthorized Supabase session:', signOutError);
      }
      return result;
    }

    return result;
  },

  async signOut(): Promise<string | null> {
    if (!supabase) return null;

    try {
      const { error } = await supabase.auth.signOut();
      if (!error) return null;
      console.error('Supabase sign-out failed:', error);
    } catch (error) {
      console.error('Unexpected Supabase sign-out error:', error);
    }

    try {
      const { error } = await supabase.auth.signOut({ scope: 'local' });
      if (error) {
        console.error('Failed to clear the local Supabase session:', error);
        return 'تعذّر إنهاء الجلسة المحلية. أعد تحميل الصفحة وتحقق من الاتصال.';
      }
      return 'تم إنهاء الجلسة على هذا الجهاز، لكن تعذّر إنهاء الجلسات الأخرى.';
    } catch (error) {
      console.error('Unexpected error while clearing the local session:', error);
      return 'تعذّر إنهاء الجلسة المحلية. أعد تحميل الصفحة وتحقق من الاتصال.';
    }
  },

  async getSession(): Promise<AuthUser | null> {
    if (!isSupabaseConfigured || !supabase) return null;

    let sessionUserId: string | null;
    try {
      const result = await supabase.auth.getSession();
      if (result.error) {
        console.error('Failed to restore Supabase session:', result.error);
        return null;
      }
      sessionUserId = result.data.session?.user.id ?? null;
    } catch (error) {
      console.error('Unexpected error while restoring Supabase session:', error);
      return null;
    }
    if (!sessionUserId) return null;

    const result = await getAuthorizedUser(sessionUserId);
    if (!result.user) {
      try {
        const { error: signOutError } = await supabase.auth.signOut();
        if (signOutError) {
          console.error('Failed to clear unauthorized Supabase session:', signOutError);
        }
      } catch (signOutError) {
        console.error('Failed to clear unauthorized Supabase session:', signOutError);
      }
    }
    return result.user;
  },

  onAuthChange(callback: (user: AuthUser | null) => void): () => void {
    if (!supabase) return () => undefined;

    let revision = 0;
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      const currentRevision = ++revision;
      if (!session) {
        callback(null);
        return;
      }

      window.setTimeout(() => {
        void getAuthorizedUser(session.user.id).then(({ user }) => {
          if (currentRevision === revision) callback(user);
        });
      }, 0);
    });

    return () => {
      revision += 1;
      data.subscription.unsubscribe();
    };
  },
};
