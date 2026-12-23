import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { authService, type AuthUser } from './api/authService';
import {
  DATA_UPDATED_EVENT,
  DEFAULT_CAFE_SETTINGS,
  getCafeSettings,
  getCategories,
  getMenuItems,
} from './api/menuService';
import { AboutSection } from './components/AboutSection';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { AdminLogin } from './components/admin/AdminLogin';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { MenuSection } from './components/MenuSection';
import { ReservationSection } from './components/ReservationSection';
import { MENU_CATEGORIES, MENU_ITEMS } from './data/menu';
import type {
  CafeSettings,
  CartItem,
  MenuCategory,
  MenuItem,
  OrderType,
} from './types';

const CART_STORAGE_KEY = 'stay_cafe_cart_v1';
const ORDER_TYPE_KEY = 'stay_cafe_order_type_v1';

function isAdminRouteActive(): boolean {
  if (typeof window === 'undefined') return false;
  const hash = window.location.hash.replace(/\/+$/, '');
  const path = window.location.pathname.replace(/\/+$/, '');
  return hash === '#/admin' || hash.startsWith('#/admin/') || path === '/admin';
}

function loadInitialCart(itemsSource: MenuItem[]): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as { id: string; quantity: number }[];
    const itemMap = new Map(itemsSource.map((item) => [item.id, item]));
    return parsed
      .map((entry) => {
        const item = itemMap.get(entry.id);
        if (!item || !item.available || entry.quantity <= 0) return null;
        return { item, quantity: entry.quantity };
      })
      .filter((entry): entry is CartItem => entry !== null);
  } catch {
    return [];
  }
}

function loadInitialOrderType(): OrderType {
  try {
    const raw = localStorage.getItem(ORDER_TYPE_KEY);
    if (raw === 'dine-in' || raw === 'pickup' || raw === 'delivery') {
      return raw;
    }
  } catch {
    // ignore storage errors
  }
  return 'dine-in';
}

export default function App() {
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(isAdminRouteActive);
  const [adminUser, setAdminUser] = useState<AuthUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [authNotice, setAuthNotice] = useState('');

  const [menuItems, setMenuItems] = useState<MenuItem[]>(MENU_ITEMS);
  const [categories, setCategories] = useState<MenuCategory[]>(MENU_CATEGORIES);
  const [settings, setSettings] = useState<CafeSettings>(DEFAULT_CAFE_SETTINGS);

  const [cart, setCart] = useState<CartItem[]>(() => loadInitialCart(MENU_ITEMS));
  const [orderType, setOrderType] = useState<OrderType>(loadInitialOrderType);
  const [tableNumber, setTableNumber] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [toastText, setToastText] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const refreshCatalog = useCallback(async () => {
    try {
      const [loadedItems, loadedCats, loadedSettings] = await Promise.all([
        getMenuItems(),
        getCategories(),
        getCafeSettings(),
      ]);
      setMenuItems(loadedItems);
      setCategories(loadedCats);
      setSettings(loadedSettings);

      // Reconcile cart prices/availability whenever admin edits items
      const itemMap = new Map(loadedItems.map((i) => [i.id, i]));
      setCart((prev) =>
        prev
          .map((entry) => {
            const latest = itemMap.get(entry.item.id);
            if (!latest || !latest.available) return null;
            return { item: latest, quantity: entry.quantity };
          })
          .filter((entry): entry is CartItem => entry !== null)
      );
    } catch {
      // preserve current rendered catalog if fetch fails
    }
  }, []);

  // Load initial catalog & subscribe to live updates from #/admin (same tab & cross-tab)
  useEffect(() => {
    void refreshCatalog();

    const handleLocalUpdate = () => {
      void refreshCatalog();
    };
    window.addEventListener(DATA_UPDATED_EVENT, handleLocalUpdate);
    window.addEventListener('storage', handleLocalUpdate);
    return () => {
      window.removeEventListener(DATA_UPDATED_EVENT, handleLocalUpdate);
      window.removeEventListener('storage', handleLocalUpdate);
    };
  }, [refreshCatalog]);

  // Listen to hidden #/admin hash or path navigation
  useEffect(() => {
    const syncRoute = () => setIsAdminRoute(isAdminRouteActive());
    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);
    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
    };
  }, []);

  // Resolve current auth session cleanly via authService
  useEffect(() => {
    let active = true;
    void authService.getSession().then((sessionUser) => {
      if (active) {
        setAdminUser(sessionUser);
        setAuthChecked(true);
      }
    });
    const unsub = authService.onAuthChange((nextUser) => {
      setAdminUser(nextUser);
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  useEffect(() => {
    try {
      const compact = cart.map((c) => ({ id: c.item.id, quantity: c.quantity }));
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(compact));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(ORDER_TYPE_KEY, orderType);
    } catch {
      // ignore storage errors
    }
  }, [orderType]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const navigateBackToStore = useCallback(() => {
    if (window.location.hash) {
      window.location.hash = '';
    }
    if (window.location.pathname.replace(/\/+$/, '') === '/admin') {
      window.history.pushState({}, '', '/');
    }
    setIsAdminRoute(false);
    void refreshCatalog();
  }, [refreshCatalog]);

  const showToast = (message: string) => {
    setToastText(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastText(null);
    }, 2200);
  };

  const handleAddToCart = (item: MenuItem) => {
    setCart((prev) => {
      const existing = prev.find((entry) => entry.item.id === item.id);
      if (existing) {
        return prev.map((entry) =>
          entry.item.id === item.id
            ? { ...entry, quantity: entry.quantity + 1 }
            : entry
        );
      }
      return [...prev, { item, quantity: 1 }];
    });
    showToast(`تمت إضافة «${item.name}» إلى السلة`);
  };

  const handleUpdateQuantity = (itemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((entry) =>
          entry.item.id === itemId
            ? { ...entry, quantity: entry.quantity + delta }
            : entry
        )
        .filter((entry) => entry.quantity > 0)
    );
  };

  const handleRemoveItem = (itemId: string) => {
    setCart((prev) => prev.filter((entry) => entry.item.id !== itemId));
  };

  const handleClearCart = () => {
    setCart([]);
  };

  const handleProceedToCheckout = () => {
    setIsCartOpen(false);
    setIsCheckoutOpen(true);
  };

  const cartCount = useMemo(
    () => cart.reduce((sum, entry) => sum + entry.quantity, 0),
    [cart]
  );

  // Hidden Admin Route (#/admin or /admin)
  if (isAdminRoute) {
    if (!authChecked) {
      return (
        <div
          className="min-h-screen bg-[#2E1B12] text-[#E9DFCE] flex items-center justify-center text-sm"
          dir="rtl"
        >
          جاري التحقق من الجلسة...
        </div>
      );
    }

    if (!adminUser) {
      return (
        <AdminLogin
          initialError={authNotice}
          onAuthenticated={(user) => {
            setAuthNotice('');
            setAdminUser(user);
          }}
          onBackToStore={navigateBackToStore}
        />
      );
    }

    return (
      <AdminDashboard
        user={adminUser}
        onSignOut={(error) => {
          setAuthNotice(error ?? '');
          setAdminUser(null);
        }}
        onBackToStore={navigateBackToStore}
      />
    );
  }

  // Public Storefront (completely clean — zero visible admin buttons/links)
  return (
    <div className="min-h-screen flex flex-col bg-[#F5EFE6] text-[#2E1B12]" dir="rtl">
      <Header cartCount={cartCount} onOpenCart={() => setIsCartOpen(true)} />

      <main className="flex-1">
        <Hero
          settings={settings}
          categoriesCount={categories.length}
          itemsCount={menuItems.length}
        />
        <MenuSection
          menuItems={menuItems}
          categories={categories}
          cart={cart}
          onAddToCart={handleAddToCart}
          onUpdateQuantity={handleUpdateQuantity}
        />
        <AboutSection />
        <ReservationSection settings={settings} />
      </main>

      <Footer settings={settings} />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={cart}
        orderType={orderType}
        onChangeOrderType={setOrderType}
        tableNumber={tableNumber}
        onChangeTableNumber={setTableNumber}
        deliveryAddress={deliveryAddress}
        onChangeDeliveryAddress={setDeliveryAddress}
        deliveryFee={settings.deliveryFee}
        freeDeliveryThreshold={settings.freeDeliveryThreshold}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
        onProceedToCheckout={handleProceedToCheckout}
      />

      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        cart={cart}
        orderType={orderType}
        tableNumber={tableNumber}
        deliveryAddress={deliveryAddress}
        deliveryFee={settings.deliveryFee}
        freeDeliveryThreshold={settings.freeDeliveryThreshold}
        onOrderConfirmed={handleClearCart}
      />

      {/* Subtle add-to-cart feedback toast */}
      {toastText && (
        <div
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-[#2E1B12] text-[#F5EFE6] border border-[#C69763]/40 shadow-xl text-sm font-medium animate-stay-fade"
          role="status"
          aria-live="polite"
        >
          <span className="w-5 h-5 rounded-full bg-[#C69763] text-[#2E1B12] flex items-center justify-center shrink-0">
            <Check className="w-3.5 h-3.5" strokeWidth={2.8} />
          </span>
          <span>{toastText}</span>
        </div>
      )}
    </div>
  );
}
