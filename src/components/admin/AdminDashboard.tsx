import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Calculator,
  Check,
  ClipboardList,
  Coffee,
  Database,
  Edit3,
  FolderKanban,
  LogOut,
  Plus,
  Search,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import { authService, type AuthUser } from '../../api/authService';
import {
  createCategory,
  createMenuItem,
  createOrder,
  deleteCategory,
  deleteMenuItem,
  deleteOrder,
  deleteReservation,
  getCafeSettings,
  getCategories,
  getMenuItems,
  getOrders,
  getReservations,
  reorderCategories,
  updateCafeSettings,
  updateCategory,
  updateMenuItem,
  updateOrderStatus,
  updateReservationStatus,
} from '../../api/menuService';
import { CURRENCY_LABEL } from '../../data/menu';
import { AccountingDashboard } from './AccountingDashboard';
import type {
  CafeSettings,
  CafeStatusMode,
  FulfillmentStatus,
  MenuCategory,
  MenuItem,
  OrderRecord,
  ReservationRecord,
} from '../../types';
import { MenuItemVisual } from '../MenuItemVisual';
import { StayLogo } from '../StayLogo';
import { MenuItemModal } from './MenuItemModal';

type AdminTab = 'menu' | 'categories' | 'orders' | 'accounting' | 'settings';

const STATUS_OPTIONS: { id: FulfillmentStatus; label: string; tone: string }[] = [
  { id: 'new', label: 'جديد', tone: 'bg-[#C69763]/20 text-[#8B5E2D] border-[#C69763]/50' },
  { id: 'preparing', label: 'قيد التحضير', tone: 'bg-[#3B2318]/12 text-[#3B2318] border-[#3B2318]/30' },
  { id: 'completed', label: 'مكتمل', tone: 'bg-[#657D39]/15 text-[#495F26] border-[#657D39]/40' },
];

const ORDER_TYPE_AR: Record<OrderRecord['orderType'], string> = {
  'dine-in': 'داخل الكافيه',
  pickup: 'استلام سريع',
  delivery: 'توصيل',
};

interface AdminDashboardProps {
  user: AuthUser;
  onSignOut: (error: string | null) => void;
  onBackToStore: () => void;
}

export function AdminDashboard({
  user,
  onSignOut,
  onBackToStore,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('menu');
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [settings, setSettings] = useState<CafeSettings | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [reservations, setReservations] = useState<ReservationRecord[]>([]);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Menu tab state
  const [menuSearch, setMenuSearch] = useState('');
  const [menuCategoryFilter, setMenuCategoryFilter] = useState('all');
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [inlinePriceId, setInlinePriceId] = useState<string | null>(null);
  const [inlinePriceVal, setInlinePriceVal] = useState('');
  const [confirmDeleteItem, setConfirmDeleteItem] = useState<MenuItem | null>(null);

  // Categories tab state
  const [newCatLabel, setNewCatLabel] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editCatLabel, setEditCatLabel] = useState('');
  const [editCatDesc, setEditCatDesc] = useState('');

  // Orders & Reservations tab state
  const [ordersSubTab, setOrdersSubTab] = useState<'orders' | 'reservations'>('orders');

  // Settings tab state
  const [settingsDraft, setSettingsDraft] = useState<CafeSettings | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);

  const notify = (text: string, type: 'ok' | 'err' = 'ok') => {
    setFeedback({ type, text });
    window.setTimeout(() => {
      setFeedback((curr) => (curr?.text === text ? null : curr));
    }, 3000);
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const [loadedItems, loadedCats, loadedSettings, loadedOrders, loadedRes] =
        await Promise.all([
          getMenuItems(),
          getCategories(),
          getCafeSettings(),
          getOrders(),
          getReservations(),
        ]);
      setItems(loadedItems);
      setCategories(loadedCats);
      setSettings(loadedSettings);
      setSettingsDraft(loadedSettings);
      setOrders(loadedOrders);
      setReservations(loadedRes);
    } catch {
      notify('تعذّر تحميل بيانات لوحة التحكم.', 'err');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const categoryLabelMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of categories) map.set(c.id, c.label);
    return map;
  }, [categories]);

  const filteredItems = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    return items.filter((item) => {
      const catMatch =
        menuCategoryFilter === 'all' || item.category === menuCategoryFilter;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        (item.englishName?.toLowerCase().includes(q) ?? false) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [items, menuCategoryFilter, menuSearch]);

  const availableCount = useMemo(
    () => items.filter((i) => i.available).length,
    [items]
  );

  // Handlers: Menu CRUD
  const handleSaveItem = async (
    payload: Omit<MenuItem, 'id'>,
    existingId?: string
  ) => {
    if (existingId) {
      const updated = await updateMenuItem(existingId, payload);
      setItems((prev) => prev.map((i) => (i.id === existingId ? updated : i)));
      notify(`تم تحديث «${updated.name}» بنجاح.`);
    } else {
      const created = await createMenuItem(payload);
      setItems((prev) => [created, ...prev]);
      notify(`تمت إضافة «${created.name}» إلى المنيو.`);
    }
  };

  const handleToggleAvailable = async (item: MenuItem) => {
    try {
      const updated = await updateMenuItem(item.id, {
        available: !item.available,
      });
      setItems((prev) => prev.map((i) => (i.id === item.id ? updated : i)));
      notify(
        updated.available
          ? `أصبح «${item.name}» متوفراً.`
          : `تم إيقاف توفر «${item.name}».`
      );
    } catch {
      notify('تعذّر تحديث التوفر.', 'err');
    }
  };

  const handleInlinePriceSave = async (item: MenuItem) => {
    const parsed = Number(inlinePriceVal);
    if (!Number.isFinite(parsed) || parsed < 0) {
      notify('يرجى إدخال سعر صحيح.', 'err');
      return;
    }
    try {
      const updated = await updateMenuItem(item.id, { price: parsed });
      setItems((prev) => prev.map((i) => (i.id === item.id ? updated : i)));
      setInlinePriceId(null);
      notify(`تم تحديث سعر «${item.name}».`);
    } catch {
      notify('تعذّر تحديث السعر.', 'err');
    }
  };

  const handleConfirmDeleteItem = async () => {
    if (!confirmDeleteItem) return;
    try {
      await deleteMenuItem(confirmDeleteItem.id);
      setItems((prev) => prev.filter((i) => i.id !== confirmDeleteItem.id));
      notify(`تم حذف «${confirmDeleteItem.name}».`);
      setConfirmDeleteItem(null);
    } catch {
      notify('تعذّر حذف الصنف.', 'err');
    }
  };

  // Handlers: Categories CRUD & Reorder
  const handleAddCategory = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const created = await createCategory({
        label: newCatLabel,
        description: newCatDesc,
      });
      setCategories((prev) => [...prev, created]);
      setNewCatLabel('');
      setNewCatDesc('');
      notify(`تمت إضافة قسم «${created.label}».`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'تعذّر إضافة القسم.', 'err');
    }
  };

  const handleSaveCategoryEdit = async (id: string) => {
    try {
      const updated = await updateCategory(id, {
        label: editCatLabel,
        description: editCatDesc,
      });
      setCategories((prev) => prev.map((c) => (c.id === id ? updated : c)));
      setEditingCatId(null);
      notify('تم تحديث القسم بنجاح.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'تعذّر تحديث القسم.', 'err');
    }
  };

  const handleMoveCategory = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= categories.length) return;
    const copy = [...categories];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIdx, 0, moved);
    setCategories(copy);
    try {
      await reorderCategories(copy.map((c) => c.id));
      notify('تم حفظ ترتيب الأقسام.');
    } catch {
      notify('تعذّر إعادة الترتيب.', 'err');
    }
  };

  const handleDeleteCategory = async (cat: MenuCategory) => {
    try {
      await deleteCategory(cat.id);
      setCategories((prev) => prev.filter((c) => c.id !== cat.id));
      notify(`تم حذف قسم «${cat.label}».`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'تعذّر حذف القسم.', 'err');
    }
  };

  // Handlers: Orders & Reservations
  const handleOrderStatusChange = async (
    id: string,
    status: FulfillmentStatus
  ) => {
    try {
      await updateOrderStatus(id, status);
      setOrders((prev) =>
        prev.map((o) => (o.id === id ? { ...o, status } : o))
      );
      notify('تم تحديث حالة الطلب.');
    } catch {
      notify('تعذّر تحديث الحالة.', 'err');
    }
  };

  const handleReservationStatusChange = async (
    id: string,
    status: FulfillmentStatus
  ) => {
    try {
      await updateReservationStatus(id, status);
      setReservations((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status } : r))
      );
      notify('تم تحديث حالة الحجز.');
    } catch {
      notify('تعذّر تحديث الحالة.', 'err');
    }
  };

  const handleCreateSampleOrder = async () => {
    const sampleItem = items[0];
    if (!sampleItem) return;
    try {
      await createOrder({
        orderNumber: `STAY-${1100 + Math.floor(Math.random() * 800)}`,
        customerName: 'عميل تجريبي',
        customerPhone: '0500000000',
        orderType: 'dine-in',
        tableNumber: '4',
        paymentMethod: 'cash',
        items: [
          {
            id: sampleItem.id,
            name: sampleItem.name,
            price: sampleItem.price,
            quantity: 1,
          },
        ],
        subtotal: sampleItem.price,
        deliveryFee: 0,
        total: sampleItem.price,
      });
      setOrders(await getOrders());
      notify('تمت إضافة طلب تجريبي للمعاينة.');
    } catch (error) {
      notify(
        error instanceof Error ? error.message : 'تعذّر إنشاء الطلب التجريبي.',
        'err'
      );
    }
  };

  // Handlers: Settings
  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!settingsDraft) return;
    setSavingSettings(true);
    try {
      const updated = await updateCafeSettings(settingsDraft);
      setSettings(updated);
      setSettingsDraft(updated);
      notify('تم حفظ إعدادات الكافيه وتحديث الموقع فوراً.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'تعذّر حفظ الإعدادات.', 'err');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSignOutClick = async () => {
    const error = await authService.signOut();
    onSignOut(error);
  };

  const navTabs: { id: AdminTab; label: string; icon: typeof Coffee; count?: number }[] = [
    { id: 'menu', label: 'إدارة المنيو', icon: Coffee, count: items.length },
    { id: 'categories', label: 'الأقسام', icon: FolderKanban, count: categories.length },
    {
      id: 'orders',
      label: 'الطلبات والحجوزات',
      icon: ClipboardList,
      count: orders.filter((o) => o.status === 'new').length +
        reservations.filter((r) => r.status === 'new').length,
    },
    { id: 'accounting', label: 'النظام المحاسبي', icon: Calculator },
    { id: 'settings', label: 'إعدادات الكافيه', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#F5EFE6] text-[#2E1B12] flex flex-col" dir="rtl">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-30 bg-[#2E1B12] text-[#F5EFE6] border-b border-[#C69763]/25">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <StayLogo variant="header" />
            <span className="hidden sm:inline text-[#C69763]/50">|</span>
            <span className="hidden sm:inline text-sm font-bold text-[#E9DFCE] whitespace-nowrap">
              لوحة الإدارة
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <span className="hidden md:inline-flex items-center gap-1.5 text-xs text-[#E9DFCE]/80">
              <Database className="w-3.5 h-3.5 text-[#C69763]" />
              <span>
                متصل بـ Supabase
              </span>
            </span>

            <button
              type="button"
              onClick={onBackToStore}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#C69763]/35 text-xs sm:text-sm font-semibold text-[#F5EFE6] hover:bg-[#3B2318] transition-colors cursor-pointer whitespace-nowrap"
            >
              <ArrowRight className="w-4 h-4 text-[#C69763]" />
              <span className="hidden sm:inline">واجهة الكافيه</span>
              <span className="sm:hidden">الموقع</span>
            </button>

            <button
              type="button"
              onClick={handleSignOutClick}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#3B2318] text-xs sm:text-sm font-semibold text-[#E9DFCE] hover:bg-[#543728] transition-colors cursor-pointer whitespace-nowrap"
              title={`تسجيل الخروج (${user.email})`}
            >
              <LogOut className="w-4 h-4 text-[#C69763]" />
              <span className="hidden sm:inline">خروج</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Layout */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Feedback Banner */}
        {feedback && (
          <div
            role="status"
            className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl text-sm font-bold border animate-stay-fade ${
              feedback.type === 'ok'
                ? 'bg-[#657D39]/15 text-[#495F26] border-[#657D39]/35'
                : 'bg-[#8A3B3B]/10 text-[#8A3B3B] border-[#8A3B3B]/30'
            }`}
          >
            <span>{feedback.text}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
              aria-label="إخفاء الرسالة"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Quick Stats Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#FAF6F0] border border-[#3B2318]/10 rounded-2xl p-4 space-y-1">
            <p className="text-xs text-[#7D5838] font-medium">إجمالي الأصناف</p>
            <p className="font-display text-2xl font-extrabold text-[#2E1B12] tabular-nums">
              {items.length}
            </p>
          </div>
          <div className="bg-[#FAF6F0] border border-[#3B2318]/10 rounded-2xl p-4 space-y-1">
            <p className="text-xs text-[#7D5838] font-medium">متوفر حالياً</p>
            <p className="font-display text-2xl font-extrabold text-[#495F26] tabular-nums">
              {availableCount}
            </p>
          </div>
          <div className="bg-[#FAF6F0] border border-[#3B2318]/10 rounded-2xl p-4 space-y-1">
            <p className="text-xs text-[#7D5838] font-medium">الأقسام</p>
            <p className="font-display text-2xl font-extrabold text-[#2E1B12] tabular-nums">
              {categories.length}
            </p>
          </div>
          <div className="bg-[#FAF6F0] border border-[#3B2318]/10 rounded-2xl p-4 space-y-1">
            <p className="text-xs text-[#7D5838] font-medium">الطلبات والحجوزات</p>
            <p className="font-display text-2xl font-extrabold text-[#9C6F3E] tabular-nums">
              {orders.length + reservations.length}
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar p-1.5 rounded-2xl bg-[#E9DFCE] border border-[#3B2318]/10"
          role="tablist"
          aria-label="أقسام لوحة الإدارة"
        >
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-xl text-sm font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  active
                    ? 'bg-[#2E1B12] text-[#F5EFE6] shadow-sm'
                    : 'text-[#3B2318] hover:bg-[#F5EFE6]/70'
                }`}
              >
                <Icon className="w-4 h-4 text-[#C69763]" />
                <span>{tab.label}</span>
                {tab.count !== undefined && tab.count > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[11px] font-bold tabular-nums ${
                      active
                        ? 'bg-[#C69763] text-[#2E1B12]'
                        : 'bg-[#3B2318]/10 text-[#3B2318]'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="py-16 text-center text-sm text-[#7D5838]">
            جاري تحميل البيانات...
          </div>
        ) : activeTab === 'menu' ? (
          /* ================= TAB 1: MENU MANAGEMENT ================= */
          <section className="space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-col sm:flex-row gap-3 flex-1">
                <div className="relative flex-1 max-w-sm">
                  <Search className="w-4 h-4 text-[#7D5838] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={menuSearch}
                    onChange={(e) => setMenuSearch(e.target.value)}
                    placeholder="ابحث عن صنف..."
                    className="w-full min-h-[42px] pr-10 pl-3.5 py-2 rounded-xl bg-[#FAF6F0] border border-[#3B2318]/15 text-sm focus:outline-none focus:border-[#C69763]"
                  />
                </div>
                <select
                  value={menuCategoryFilter}
                  onChange={(e) => setMenuCategoryFilter(e.target.value)}
                  className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#FAF6F0] border border-[#3B2318]/15 text-sm font-medium focus:outline-none focus:border-[#C69763]"
                >
                  <option value="all">كل الأقسام ({items.length})</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => {
                  setEditingItem(null);
                  setIsItemModalOpen(true);
                }}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] rounded-xl bg-[#C69763] text-[#2E1B12] text-sm font-extrabold hover:bg-[#D4A773] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" strokeWidth={2.5} />
                <span>إضافة صنف جديد</span>
              </button>
            </div>

            <div className="bg-[#FAF6F0] border border-[#3B2318]/12 rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[#E9DFCE]/80 text-[#3B2318] border-b border-[#3B2318]/10">
                    <tr>
                      <th className="py-3 px-4 text-right font-bold">الصنف</th>
                      <th className="py-3 px-4 text-right font-bold">القسم</th>
                      <th className="py-3 px-4 text-right font-bold">
                        السعر ({CURRENCY_LABEL})
                      </th>
                      <th className="py-3 px-4 text-right font-bold">التوفر</th>
                      <th className="py-3 px-4 text-left font-bold">إجراءات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#3B2318]/[0.08]">
                    {filteredItems.map((item) => (
                      <tr
                        key={item.id}
                        className="hover:bg-[#E9DFCE]/35 transition-colors"
                      >
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3 min-w-[200px]">
                            <div className="w-14 h-11 rounded-lg overflow-hidden border border-[#3B2318]/10 shrink-0">
                              <MenuItemVisual
                                variant={item.visual}
                                name={item.name}
                                imageUrl={item.imageUrl}
                                compact
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="font-display font-bold text-[#2E1B12] truncate">
                                {item.name}
                              </p>
                              <p className="text-xs text-[#7D5838] truncate max-w-[240px]">
                                {item.englishName || item.description}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-[#3B2318]/85">
                          {categoryLabelMap.get(item.category) ?? item.category}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          {inlinePriceId === item.id ? (
                            <div className="inline-flex items-center gap-1.5">
                              <input
                                type="number"
                                step="0.5"
                                min="0"
                                value={inlinePriceVal}
                                onChange={(e) =>
                                  setInlinePriceVal(e.target.value)
                                }
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    void handleInlinePriceSave(item);
                                  } else if (e.key === 'Escape') {
                                    setInlinePriceId(null);
                                  }
                                }}
                                autoFocus
                                className="w-20 px-2 py-1 rounded-lg bg-white border border-[#C69763] text-sm font-bold tabular-nums focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => void handleInlinePriceSave(item)}
                                className="w-7 h-7 rounded-lg bg-[#2E1B12] text-[#F5EFE6] flex items-center justify-center cursor-pointer"
                                aria-label="حفظ السعر"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setInlinePriceId(null)}
                                className="w-7 h-7 rounded-lg bg-[#E9DFCE] text-[#3B2318] flex items-center justify-center cursor-pointer"
                                aria-label="إلغاء"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setInlinePriceId(item.id);
                                setInlinePriceVal(String(item.price));
                              }}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg hover:bg-[#E9DFCE] font-display font-bold tabular-nums cursor-pointer transition-colors"
                              title="انقر لتعديل السعر مباشرة"
                            >
                              <span>{item.price}</span>
                              <Edit3 className="w-3 h-3 text-[#9C6F3E]" />
                            </button>
                          )}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => void handleToggleAvailable(item)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                              item.available
                                ? 'bg-[#657D39]/15 text-[#495F26] border-[#657D39]/35 hover:bg-[#657D39]/25'
                                : 'bg-[#8A3B3B]/10 text-[#8A3B3B] border-[#8A3B3B]/25 hover:bg-[#8A3B3B]/20'
                            }`}
                          >
                            {item.available ? 'متوفر' : 'غير متوفر'}
                          </button>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingItem(item);
                                setIsItemModalOpen(true);
                              }}
                              className="p-2 rounded-lg text-[#3B2318] hover:bg-[#E9DFCE] transition-colors cursor-pointer"
                              aria-label={`تعديل ${item.name}`}
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteItem(item)}
                              className="p-2 rounded-lg text-[#8A3B3B] hover:bg-[#8A3B3B]/10 transition-colors cursor-pointer"
                              aria-label={`حذف ${item.name}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {filteredItems.length === 0 && (
                <div className="py-12 text-center text-sm text-[#7D5838]">
                  لا توجد أصناف مطابقة للبحث الحالي.
                </div>
              )}
            </div>
          </section>
        ) : activeTab === 'categories' ? (
          /* ================= TAB 2: CATEGORIES MANAGEMENT ================= */
          <section className="space-y-6">
            <form
              onSubmit={handleAddCategory}
              className="bg-[#FAF6F0] border border-[#3B2318]/12 rounded-2xl p-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
            >
              <label className="md:col-span-4 space-y-1.5 text-sm">
                <span className="font-bold text-[#3B2318]">اسم القسم الجديد</span>
                <input
                  type="text"
                  required
                  value={newCatLabel}
                  onChange={(e) => setNewCatLabel(e.target.value)}
                  placeholder="مثال: مشروبات موسمية"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F5EFE6] border border-[#3B2318]/15 focus:outline-none focus:border-[#C69763]"
                />
              </label>
              <label className="md:col-span-6 space-y-1.5 text-sm">
                <span className="font-bold text-[#3B2318]">وصف مختصر</span>
                <input
                  type="text"
                  value={newCatDesc}
                  onChange={(e) => setNewCatDesc(e.target.value)}
                  placeholder="يظهر أعلى القسم في قائمة الزبائن"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F5EFE6] border border-[#3B2318]/15 focus:outline-none focus:border-[#C69763]"
                />
              </label>
              <button
                type="submit"
                className="md:col-span-2 min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#2E1B12] text-[#F5EFE6] text-sm font-bold hover:bg-[#3B2318] transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#C69763]" />
                <span>إضافة</span>
              </button>
            </form>

            <div className="bg-[#FAF6F0] border border-[#3B2318]/12 rounded-2xl divide-y divide-[#3B2318]/10">
              {categories.map((cat, idx) => {
                const count = items.filter((i) => i.category === cat.id).length;
                const isEditing = editingCatId === cat.id;
                return (
                  <div
                    key={cat.id}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    {isEditing ? (
                      <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          type="text"
                          value={editCatLabel}
                          onChange={(e) => setEditCatLabel(e.target.value)}
                          className="px-3.5 py-2 rounded-xl bg-[#F5EFE6] border border-[#C69763] text-sm font-bold focus:outline-none"
                        />
                        <input
                          type="text"
                          value={editCatDesc}
                          onChange={(e) => setEditCatDesc(e.target.value)}
                          placeholder="وصف القسم"
                          className="px-3.5 py-2 rounded-xl bg-[#F5EFE6] border border-[#3B2318]/20 text-sm focus:outline-none"
                        />
                      </div>
                    ) : (
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2.5">
                          <h3 className="font-display text-lg font-bold text-[#2E1B12]">
                            {cat.label}
                          </h3>
                          <span className="text-xs font-semibold text-[#9C6F3E] tabular-nums">
                            {count} أصناف
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-[#3B2318]/75">
                          {cat.description || 'بدون وصف'}
                        </p>
                      </div>
                    )}

                    <div className="flex items-center gap-1.5 shrink-0">
                      {isEditing ? (
                        <>
                          <button
                            type="button"
                            onClick={() => void handleSaveCategoryEdit(cat.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#2E1B12] text-[#F5EFE6] text-xs font-bold cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>حفظ</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingCatId(null)}
                            className="px-3 py-1.5 rounded-lg bg-[#E9DFCE] text-[#3B2318] text-xs font-bold cursor-pointer"
                          >
                            إلغاء
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => void handleMoveCategory(idx, -1)}
                            className="p-2 rounded-lg text-[#3B2318] hover:bg-[#E9DFCE] disabled:opacity-30 cursor-pointer"
                            aria-label="نقل للأعلى"
                          >
                            <ArrowUp className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === categories.length - 1}
                            onClick={() => void handleMoveCategory(idx, 1)}
                            className="p-2 rounded-lg text-[#3B2318] hover:bg-[#E9DFCE] disabled:opacity-30 cursor-pointer"
                            aria-label="نقل للأسفل"
                          >
                            <ArrowDown className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCatId(cat.id);
                              setEditCatLabel(cat.label);
                              setEditCatDesc(cat.description);
                            }}
                            className="p-2 rounded-lg text-[#3B2318] hover:bg-[#E9DFCE] cursor-pointer"
                            aria-label={`تعديل ${cat.label}`}
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteCategory(cat)}
                            className="p-2 rounded-lg text-[#8A3B3B] hover:bg-[#8A3B3B]/10 cursor-pointer"
                            aria-label={`حذف ${cat.label}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ) : activeTab === 'orders' ? (
          /* ================= TAB 3: ORDERS & RESERVATIONS ================= */
          <section className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#E9DFCE] border border-[#3B2318]/10">
                <button
                  type="button"
                  onClick={() => setOrdersSubTab('orders')}
                  className={`px-4 py-2 rounded-lg text-sm font-bold cursor-pointer transition-colors ${
                    ordersSubTab === 'orders'
                      ? 'bg-[#2E1B12] text-[#F5EFE6]'
                      : 'text-[#3B2318]'
                  }`}
                >
                  الطلبات الواردة ({orders.length})
                </button>
                <button
                  type="button"
                  onClick={() => setOrdersSubTab('reservations')}
                  className={`px-4 py-2 rounded-lg text-sm font-bold cursor-pointer transition-colors ${
                    ordersSubTab === 'reservations'
                      ? 'bg-[#2E1B12] text-[#F5EFE6]'
                      : 'text-[#3B2318]'
                  }`}
                >
                  حجوزات الطاولات ({reservations.length})
                </button>
              </div>

              {ordersSubTab === 'orders' && (
                <button
                  type="button"
                  onClick={() => void handleCreateSampleOrder()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#3B2318]/15 bg-[#FAF6F0] text-xs font-bold text-[#3B2318] hover:bg-[#E9DFCE] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-[#9C6F3E]" />
                  <span>إضافة طلب تجريبي</span>
                </button>
              )}
            </div>

            {ordersSubTab === 'orders' ? (
              orders.length === 0 ? (
                <div className="bg-[#FAF6F0] border border-[#3B2318]/10 rounded-2xl p-12 text-center space-y-2">
                  <p className="font-display text-lg font-bold text-[#2E1B12]">
                    لا توجد طلبات واردة حالياً
                  </p>
                  <p className="text-sm text-[#7D5838]">
                    أي طلب يقدّمه العميل من واجهة الكافيه سيظهر هنا مباشرة، أو
                    اضغط «إضافة طلب تجريبي» لاختبار تغيير الحالات.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4">
                  {orders.map((order) => (
                    <article
                      key={order.id}
                      className="bg-[#FAF6F0] border border-[#3B2318]/12 rounded-2xl p-5 space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#3B2318]/10">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2.5">
                            <span
                              className="font-display font-extrabold text-[#2E1B12] tabular-nums"
                              dir="ltr"
                            >
                              #{order.orderNumber}
                            </span>
                            <span className="text-xs text-[#7D5838]">
                              {ORDER_TYPE_AR[order.orderType]}
                              {order.tableNumber ? ` · طاولة ${order.tableNumber}` : ''}
                            </span>
                          </div>
                          <p className="text-sm text-[#3B2318]">
                            {order.customerName} ·{' '}
                            <span dir="ltr" className="tabular-nums">
                              {order.customerPhone}
                            </span>
                          </p>
                          {order.deliveryAddress && (
                            <p className="text-xs text-[#7D5838]">
                              العنوان: {order.deliveryAddress}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {STATUS_OPTIONS.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                void handleOrderStatusChange(order.id, opt.id)
                              }
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                                order.status === opt.id
                                  ? opt.tone
                                  : 'bg-[#F5EFE6] text-[#3B2318]/65 border-[#3B2318]/12 hover:border-[#C69763]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await deleteOrder(order.id);
                                setOrders((prev) =>
                                  prev.filter((o) => o.id !== order.id)
                                );
                                notify('تم حذف الطلب وإلغاء قيده المحاسبي.');
                              } catch (error) {
                                notify(
                                  error instanceof Error
                                    ? error.message
                                    : 'تعذّر حذف الطلب.',
                                  'err'
                                );
                              }
                            }}
                            className="p-1.5 rounded-lg text-[#8A3B3B] hover:bg-[#8A3B3B]/10 cursor-pointer"
                            aria-label="حذف الطلب"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 text-sm">
                        <ul className="space-y-1 text-[#3B2318]/85">
                          {order.items.map((line, i) => (
                            <li key={`${order.id}-${i}`}>
                              {line.quantity} × {line.name}{' '}
                              <span className="text-xs text-[#7D5838] tabular-nums">
                                ({line.price * line.quantity} {CURRENCY_LABEL})
                              </span>
                            </li>
                          ))}
                        </ul>
                        <p className="font-display text-lg font-extrabold text-[#2E1B12] tabular-nums">
                          الإجمالي: {order.total} {CURRENCY_LABEL}
                        </p>
                      </div>
                    </article>
                  ))}
                </div>
              )
            ) : reservations.length === 0 ? (
              <div className="bg-[#FAF6F0] border border-[#3B2318]/10 rounded-2xl p-12 text-center space-y-2">
                <p className="font-display text-lg font-bold text-[#2E1B12]">
                  لا توجد حجوزات حالياً
                </p>
                <p className="text-sm text-[#7D5838]">
                  الحجوزات المرسلة من قسم «الحجز والتواصل» ستظهر هنا فور إرسالها.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {reservations.map((res) => (
                  <article
                    key={res.id}
                    className="bg-[#FAF6F0] border border-[#3B2318]/12 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 text-sm">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="font-display font-extrabold text-[#2E1B12] tabular-nums"
                          dir="ltr"
                        >
                          {res.code}
                        </span>
                        <span className="text-xs text-[#9C6F3E] font-bold">
                          {res.seating === 'indoor' ? 'جلسة داخلية' : 'جلسة خارجية'}
                        </span>
                      </div>
                      <p className="font-bold text-[#2E1B12]">
                        {res.fullName} ·{' '}
                        <span className="font-normal text-[#7D5838]" dir="ltr">
                          {res.phone}
                        </span>
                      </p>
                      <p className="text-xs text-[#3B2318]/80 tabular-nums">
                        {res.date} · {res.time} · {res.guests} أشخاص
                      </p>
                      {res.notes && (
                        <p className="text-xs text-[#7D5838]">
                          ملاحظة: {res.notes}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {STATUS_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            void handleReservationStatusChange(res.id, opt.id)
                          }
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                            res.status === opt.id
                              ? opt.tone
                              : 'bg-[#F5EFE6] text-[#3B2318]/65 border-[#3B2318]/12 hover:border-[#C69763]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await deleteReservation(res.id);
                            setReservations((prev) =>
                              prev.filter((r) => r.id !== res.id)
                            );
                            notify('تم حذف الحجز.');
                          } catch (error) {
                            notify(
                              error instanceof Error
                                ? error.message
                                : 'تعذّر حذف الحجز.',
                              'err'
                            );
                          }
                        }}
                        className="p-1.5 rounded-lg text-[#8A3B3B] hover:bg-[#8A3B3B]/10 cursor-pointer"
                        aria-label="حذف الحجز"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        ) : activeTab === 'accounting' ? (
          <AccountingDashboard reservations={reservations} />
        ) : (
          /* ================= TAB 4: CAFÉ SETTINGS ================= */
          settingsDraft && (
            <form
              onSubmit={handleSaveSettings}
              className="bg-[#FAF6F0] border border-[#3B2318]/12 rounded-3xl p-6 sm:p-8 space-y-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#3B2318]/10">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#2E1B12]">
                    إعدادات الكافيه والحالة
                  </h2>
                  <p className="text-xs sm:text-sm text-[#7D5838]">
                    تُحدّث هذه البيانات مباشرة في الهيرو وقسم الحجز والتذييل.
                  </p>
                </div>

              </div>

              {/* Status Override */}
              <div className="space-y-2">
                <span className="block text-sm font-bold text-[#3B2318]">
                  حالة الكافيه الظاهرة للزوار
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(
                    [
                      { id: 'auto', label: 'تلقائي حسب ساعات الدوام' },
                      { id: 'open', label: 'مفتوح الآن' },
                      { id: 'closed', label: 'مغلق حالياً' },
                    ] as { id: CafeStatusMode; label: string }[]
                  ).map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() =>
                        setSettingsDraft({
                          ...settingsDraft,
                          statusMode: mode.id,
                        })
                      }
                      className={`py-3 px-4 rounded-xl text-sm font-bold border transition-all cursor-pointer ${
                        settingsDraft.statusMode === mode.id
                          ? 'bg-[#2E1B12] text-[#F5EFE6] border-[#2E1B12]'
                          : 'bg-[#F5EFE6] text-[#3B2318] border-[#3B2318]/15 hover:border-[#C69763]'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1.5 text-sm">
                  <span className="font-bold text-[#3B2318]">
                    ساعات العمل (النص المختصر للهيرو)
                  </span>
                  <input
                    type="text"
                    value={settingsDraft.hoursShort}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        hoursShort: e.target.value,
                      })
                    }
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F5EFE6] border border-[#3B2318]/15 focus:outline-none focus:border-[#C69763]"
                  />
                </label>

                <label className="space-y-1.5 text-sm">
                  <span className="font-bold text-[#3B2318]">
                    ساعات العمل (النص الكامل)
                  </span>
                  <input
                    type="text"
                    value={settingsDraft.hoursDisplay}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        hoursDisplay: e.target.value,
                      })
                    }
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F5EFE6] border border-[#3B2318]/15 focus:outline-none focus:border-[#C69763]"
                  />
                </label>

                <label className="space-y-1.5 text-sm">
                  <span className="font-bold text-[#3B2318]">رقم الهاتف</span>
                  <input
                    type="text"
                    dir="ltr"
                    value={settingsDraft.phone}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        phone: e.target.value,
                      })
                    }
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F5EFE6] border border-[#3B2318]/15 text-right focus:outline-none focus:border-[#C69763]"
                  />
                </label>

                <label className="space-y-1.5 text-sm">
                  <span className="font-bold text-[#3B2318]">
                    رقم واتساب (بالرمز الدولي دون +)
                  </span>
                  <input
                    type="text"
                    dir="ltr"
                    value={settingsDraft.whatsapp}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        whatsapp: e.target.value,
                      })
                    }
                    placeholder="966504821930"
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F5EFE6] border border-[#3B2318]/15 text-right focus:outline-none focus:border-[#C69763]"
                  />
                </label>

                <label className="space-y-1.5 text-sm">
                  <span className="font-bold text-[#3B2318]">العنوان</span>
                  <input
                    type="text"
                    value={settingsDraft.address}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        address: e.target.value,
                      })
                    }
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F5EFE6] border border-[#3B2318]/15 focus:outline-none focus:border-[#C69763]"
                  />
                </label>

                <label className="space-y-1.5 text-sm">
                  <span className="font-bold text-[#3B2318]">المدينة</span>
                  <input
                    type="text"
                    value={settingsDraft.city}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        city: e.target.value,
                      })
                    }
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F5EFE6] border border-[#3B2318]/15 focus:outline-none focus:border-[#C69763]"
                  />
                </label>

                <label className="space-y-1.5 text-sm">
                  <span className="font-bold text-[#3B2318]">
                    رسوم التوصيل ({CURRENCY_LABEL})
                  </span>
                  <input
                    type="number"
                    min="0"
                    value={settingsDraft.deliveryFee}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        deliveryFee: Number(e.target.value),
                      })
                    }
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F5EFE6] border border-[#3B2318]/15 tabular-nums focus:outline-none focus:border-[#C69763]"
                  />
                </label>

                <label className="space-y-1.5 text-sm">
                  <span className="font-bold text-[#3B2318]">
                    الحد الأدنى للتوصيل المجاني ({CURRENCY_LABEL})
                  </span>
                  <input
                    type="number"
                    min="0"
                    value={settingsDraft.freeDeliveryThreshold}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        freeDeliveryThreshold: Number(e.target.value),
                      })
                    }
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F5EFE6] border border-[#3B2318]/15 tabular-nums focus:outline-none focus:border-[#C69763]"
                  />
                </label>
              </div>

              <div className="pt-4 border-t border-[#3B2318]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-[#7D5838]">
                  تم تسجيل الدخول بـ: <span dir="ltr">{user.email}</span>
                  {settings && (
                    <span className="mr-2">
                      · الحالة المحفوظة:{' '}
                      {settings.statusMode === 'open'
                        ? 'مفتوح'
                        : settings.statusMode === 'closed'
                        ? 'مغلق'
                        : 'تلقائي'}
                    </span>
                  )}
                </p>
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="px-7 py-3 rounded-xl bg-[#C69763] text-[#2E1B12] font-display font-extrabold text-sm hover:bg-[#D4A773] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {savingSettings ? 'جاري الحفظ...' : 'حفظ الإعدادات'}
                </button>
              </div>
            </form>
          )
        )}
      </main>

      {/* Add / Edit Menu Item Modal */}
      <MenuItemModal
        isOpen={isItemModalOpen}
        item={editingItem}
        categories={categories}
        onClose={() => {
          setIsItemModalOpen(false);
          setEditingItem(null);
        }}
        onSave={handleSaveItem}
      />

      {/* Delete Confirmation Modal */}
      {confirmDeleteItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="تأكيد حذف الصنف"
        >
          <div
            className="absolute inset-0 bg-[#1B0F0A]/70 backdrop-blur-[2px]"
            onClick={() => setConfirmDeleteItem(null)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-sm rounded-3xl bg-[#F5EFE6] border border-[#C69763]/40 p-6 text-center space-y-4 shadow-2xl animate-stay-fade">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-[#8A3B3B]/12 text-[#8A3B3B] flex items-center justify-center">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="font-display text-lg font-extrabold text-[#2E1B12]">
                تأكيد حذف الصنف
              </h3>
              <p className="text-sm text-[#3B2318]/80">
                هل أنت متأكد من حذف «{confirmDeleteItem.name}» من المنيو؟
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setConfirmDeleteItem(null)}
                className="py-2.5 rounded-xl border border-[#3B2318]/15 text-sm font-bold text-[#3B2318] hover:bg-[#E9DFCE] cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDeleteItem()}
                className="py-2.5 rounded-xl bg-[#8A3B3B] text-white text-sm font-bold hover:bg-[#722F2F] cursor-pointer"
              >
                حذف نهائي
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
