import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';

export interface AuthUser {
  id: string;
  email: string;
  mode: 'supabase' | 'local-demo';
}

interface StoredLocalCredential {
  email: string;
  saltHex: string;
  hashHex: string;
  createdAt: string;
}

const LOCAL_CRED_KEY = 'stay_cafe_admin_cred_v1';

// Active local-demo session lives strictly in JS memory (never written to localStorage/sessionStorage).
let memorySessionUser: AuthUser | null = null;
const authListeners = new Set<(user: AuthUser | null) => void>();

function notifyListeners(user: AuthUser | null) {
  for (const listener of authListeners) {
    listener(user);
  }
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function hashPassword(password: string, saltHex: string): Promise<string> {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const saltBytes = new Uint8Array(
    saltHex.match(/.{1,2}/g)?.map((byte) => parseInt(byte, 16)) ?? []
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return bytesToHex(new Uint8Array(derived));
}

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function readLocalCredential(): StoredLocalCredential | null {
  try {
    const raw = localStorage.getItem(LOCAL_CRED_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredLocalCredential;
    if (!parsed.email || !parsed.saltHex || !parsed.hashHex) return null;
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Clean authentication service abstraction.
 * - Uses real Supabase Auth when VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are configured.
 * - Falls back to a first-run local preview account (PBKDF2-SHA256 salted hash, in-memory session)
 *   so there are no hardcoded passwords in the codebase.
 */
export const authService = {
  getMode(): 'supabase' | 'local-demo' {
    return isSupabaseConfigured ? 'supabase' : 'local-demo';
  },

  hasLocalAdminSetup(): boolean {
    if (isSupabaseConfigured) return true;
    return readLocalCredential() !== null;
  },

  async setupLocalAdmin(
    email: string,
    password: string
  ): Promise<{ user: AuthUser | null; error: string | null }> {
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return { user: null, error: 'يرجى إدخال بريد إلكتروني صحيح.' };
    }
    if (password.length < 8) {
      return { user: null, error: 'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.' };
    }

    const salt = new Uint8Array(16);
    crypto.getRandomValues(salt);
    const saltHex = bytesToHex(salt);
    const hashHex = await hashPassword(password, saltHex);

    const record: StoredLocalCredential = {
      email: normalizedEmail,
      saltHex,
      hashHex,
      createdAt: new Date().toISOString(),
    };

    localStorage.setItem(LOCAL_CRED_KEY, JSON.stringify(record));
    const user: AuthUser = {
      id: 'local-admin',
      email: normalizedEmail,
      mode: 'local-demo',
    };
    memorySessionUser = user;
    notifyListeners(user);
    return { user, error: null };
  },

  async signIn(
    email: string,
    password: string
  ): Promise<{ user: AuthUser | null; error: string | null }> {
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password) {
      return { user: null, error: 'يرجى إدخال البريد الإلكتروني وكلمة المرور.' };
    }

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });
      if (error || !data.user) {
        return {
          user: null,
          error: 'بيانات الدخول غير صحيحة أو تعذّر الاتصال بالخادم.',
        };
      }
      const user: AuthUser = {
        id: data.user.id,
        email: data.user.email ?? normalizedEmail,
        mode: 'supabase',
      };
      notifyListeners(user);
      return { user, error: null };
    }

    // Local preview demo mode
    const stored = readLocalCredential();
    if (!stored) {
      return {
        user: null,
        error: 'لم يتم إعداد حساب المدير التجريبي بعد.',
      };
    }

    const candidateHash = await hashPassword(password, stored.saltHex);
    if (
      normalizedEmail !== stored.email ||
      !timingSafeEqualHex(candidateHash, stored.hashHex)
    ) {
      return { user: null, error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.' };
    }

    const user: AuthUser = {
      id: 'local-admin',
      email: stored.email,
      mode: 'local-demo',
    };
    memorySessionUser = user;
    notifyListeners(user);
    return { user, error: null };
  },

  async signOut(): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    memorySessionUser = null;
    notifyListeners(null);
  },

  async getSession(): Promise<AuthUser | null> {
    if (isSupabaseConfigured && supabase) {
      const { data } = await supabase.auth.getSession();
      if (!data.session?.user) return null;
      return {
        id: data.session.user.id,
        email: data.session.user.email ?? '',
        mode: 'supabase',
      };
    }
    return memorySessionUser;
  },

  resetLocalAdmin(): void {
    if (isSupabaseConfigured) return;
    localStorage.removeItem(LOCAL_CRED_KEY);
    memorySessionUser = null;
    notifyListeners(null);
  },

  onAuthChange(callback: (user: AuthUser | null) => void): () => void {
    authListeners.add(callback);

    let supabaseUnsub: (() => void) | null = null;
    if (isSupabaseConfigured && supabase) {
      const { data } = supabase.auth.onAuthStateChange((_event, session) => {
        if (!session?.user) {
          callback(null);
          return;
        }
        callback({
          id: session.user.id,
          email: session.user.email ?? '',
          mode: 'supabase',
        });
      });
      supabaseUnsub = () => data.subscription.unsubscribe();
    }

    return () => {
      authListeners.delete(callback);
      supabaseUnsub?.();
    };
  },
};
