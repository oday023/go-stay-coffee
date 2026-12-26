import {
  CAFE_INFO,
  DELIVERY_FEE,
  FREE_DELIVERY_THRESHOLD,
  MENU_CATEGORIES,
  MENU_ITEMS,
} from '../data/menu';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import type {
  CafeSettings,
  FulfillmentStatus,
  MenuCategory,
  MenuItem,
  OrderRecord,
  ReservationRecord,
} from '../types';
import { sanitizeImageUrl } from '../utils/safeUrl';

// =============================================================================
// LocalStorage Keys & Real-Time Sync Event
// =============================================================================
const STORAGE_KEYS = {
  items: 'stay_cafe_menu_items_v1',
  categories: 'stay_cafe_categories_v1',
  settings: 'stay_cafe_settings_v1',
  orders: 'stay_cafe_orders_v1',
  reservations: 'stay_cafe_reservations_v1',
};

export const DATA_UPDATED_EVENT = 'stay:data-updated';

function emitDataUpdate() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(DATA_UPDATED_EVENT));
  }
}

export const DEFAULT_CAFE_SETTINGS: CafeSettings = {
  brandName: CAFE_INFO.brandName,
  arabicName: CAFE_INFO.arabicName,
  statusMode: 'auto',
  hoursDisplay: CAFE_INFO.hoursDisplay,
  hoursShort: CAFE_INFO.hoursShort,
  openHour: CAFE_INFO.openHour,
  closeHour: CAFE_INFO.closeHour,
  phone: CAFE_INFO.phone,
  whatsapp: '966504821930',
  address: CAFE_INFO.address,
  city: CAFE_INFO.city,
  instagram: CAFE_INFO.instagram,
  email: CAFE_INFO.email,
  deliveryFee: DELIVERY_FEE,
  freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD,
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
}

function mapDbItem(row: Record<string, unknown>): MenuItem {
  return {
    id: String(row.id),
    name: String(row.name),
    englishName: row.english_name ? String(row.english_name) : undefined,
    category: String(row.category_id),
    price: Number(row.price),
    description: String(row.description ?? ''),
    available: Boolean(row.available),
    signature: Boolean(row.signature),
    visual: (row.visual as MenuItem['visual']) || 'hot-latte',
    imageUrl: sanitizeImageUrl(row.image_url as string | null) ?? undefined,
  };
}

function mapDbSettings(row: Record<string, unknown>): CafeSettings {
  return {
    brandName: String(row.brand_name ?? DEFAULT_CAFE_SETTINGS.brandName),
    arabicName: String(row.arabic_name ?? DEFAULT_CAFE_SETTINGS.arabicName),
    statusMode:
      row.status_mode === 'open' || row.status_mode === 'closed'
        ? row.status_mode
        : 'auto',
    hoursDisplay: String(row.hours_display ?? DEFAULT_CAFE_SETTINGS.hoursDisplay),
    hoursShort: String(row.hours_short ?? DEFAULT_CAFE_SETTINGS.hoursShort),
    openHour: Number(row.open_hour ?? DEFAULT_CAFE_SETTINGS.openHour),
    closeHour: Number(row.close_hour ?? DEFAULT_CAFE_SETTINGS.closeHour),
    phone: String(row.phone ?? DEFAULT_CAFE_SETTINGS.phone),
    whatsapp: String(row.whatsapp ?? DEFAULT_CAFE_SETTINGS.whatsapp),
    address: String(row.address ?? DEFAULT_CAFE_SETTINGS.address),
    city: String(row.city ?? DEFAULT_CAFE_SETTINGS.city),
    instagram: String(row.instagram ?? DEFAULT_CAFE_SETTINGS.instagram),
    email: String(row.email ?? DEFAULT_CAFE_SETTINGS.email),
    deliveryFee: Number(row.delivery_fee ?? DEFAULT_CAFE_SETTINGS.deliveryFee),
    freeDeliveryThreshold: Number(
      row.free_delivery_threshold ?? DEFAULT_CAFE_SETTINGS.freeDeliveryThreshold
    ),
  };
}

function createSlugId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

// =============================================================================
// Categories API
// =============================================================================
export async function getCategories(): Promise<MenuCategory[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('cafe_categories')
      .select('*')
      .order('sort_order', { ascending: true });
    if (!error && data && data.length > 0) {
      return data.map((row) => ({
        id: String(row.id),
        label: String(row.label),
        description: String(row.description ?? ''),
        sortOrder: Number(row.sort_order ?? 0),
      }));
    }
  }

  return readJson<MenuCategory[]>(STORAGE_KEYS.categories, MENU_CATEGORIES);
}

export async function createCategory(
  input: Pick<MenuCategory, 'label' | 'description'>
): Promise<MenuCategory> {
  const label = input.label.trim();
  if (!label) throw new Error('يرجى إدخال اسم القسم.');
  const description = input.description.trim();

  const existing = await getCategories();
  const newCat: MenuCategory = {
    id: createSlugId('cat'),
    label,
    description,
    sortOrder: existing.length,
  };

  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('cafe_categories').insert({
      id: newCat.id,
      label: newCat.label,
      description: newCat.description,
      sort_order: newCat.sortOrder,
    });
    if (error) throw new Error('تعذّر إضافة القسم إلى قاعدة البيانات.');
    emitDataUpdate();
    return newCat;
  }

  const next = [...existing, newCat];
  writeJson(STORAGE_KEYS.categories, next);
  emitDataUpdate();
  return newCat;
}

export async function updateCategory(
  id: string,
  patch: Partial<Pick<MenuCategory, 'label' | 'description'>>
): Promise<MenuCategory> {
  const existing = await getCategories();
  const target = existing.find((c) => c.id === id);
  if (!target) throw new Error('القسم غير موجود.');

  const updated: MenuCategory = {
    ...target,
    label: patch.label !== undefined ? patch.label.trim() : target.label,
    description:
      patch.description !== undefined
        ? patch.description.trim()
        : target.description,
  };
  if (!updated.label) throw new Error('اسم القسم لا يمكن أن يكون فارغاً.');

  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from('cafe_categories')
      .update({ label: updated.label, description: updated.description })
      .eq('id', id);
    if (error) throw new Error('تعذّر تحديث القسم.');
    emitDataUpdate();
    return updated;
  }

  const next = existing.map((c) => (c.id === id ? updated : c));
  writeJson(STORAGE_KEYS.categories, next);
  emitDataUpdate();
  return updated;
}

export async function reorderCategories(orderedIds: string[]): Promise<MenuCategory[]> {
  const existing = await getCategories();
  const map = new Map(existing.map((c) => [c.id, c]));
  const next: MenuCategory[] = [];

  for (const id of orderedIds) {
    const cat = map.get(id);
    if (cat) {
      next.push({ ...cat, sortOrder: next.length });
    }
  }

  // Include any leftover categories safely
  for (const cat of existing) {
    if (!orderedIds.includes(cat.id)) {
      next.push({ ...cat, sortOrder: next.length });
    }
  }

  if (isSupabaseConfigured && supabase) {
    await Promise.all(
      next.map((c, idx) =>
        supabase!
          .from('cafe_categories')
          .update({ sort_order: idx })
          .eq('id', c.id)
      )
    );
    emitDataUpdate();
    return next;
  }

  writeJson(STORAGE_KEYS.categories, next);
  emitDataUpdate();
  return next;
}

export async function deleteCategory(id: string): Promise<void> {
  const items = await getMenuItems();
  const hasItems = items.some((i) => i.category === id);
  if (hasItems) {
    throw new Error('لا يمكن حذف قسم يحتوي على أصناف. انقل الأصناف أو احذفها أولاً.');
  }

  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('cafe_categories').delete().eq('id', id);
    if (error) throw new Error('تعذّر حذف القسم.');
    emitDataUpdate();
    return;
  }

  const existing = await getCategories();
  const next = existing.filter((c) => c.id !== id);
  writeJson(STORAGE_KEYS.categories, next);
  emitDataUpdate();
}

// =============================================================================
// Menu Items CRUD API
// =============================================================================
export async function getMenuItems(): Promise<MenuItem[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('menu_items')
      .select('*')
      .order('sort_order', { ascending: true });
    if (!error && data && data.length > 0) {
      return data.map((row) => mapDbItem(row as Record<string, unknown>));
    }
  }

  return readJson<MenuItem[]>(STORAGE_KEYS.items, MENU_ITEMS);
}

export async function createMenuItem(
  input: Omit<MenuItem, 'id'>
): Promise<MenuItem> {
  const name = input.name.trim();
  if (!name) throw new Error('يرجى إدخال اسم الصنف.');
  const price = Number(input.price);
  if (!Number.isFinite(price) || price < 0) {
    throw new Error('يرجى إدخال سعر صحيح.');
  }

  const safeImg = sanitizeImageUrl(input.imageUrl) ?? undefined;
  const newItem: MenuItem = {
    ...input,
    id: createSlugId('item'),
    name,
    englishName: input.englishName?.trim() || undefined,
    description: input.description.trim(),
    price,
    imageUrl: safeImg,
  };

  if (isSupabaseConfigured && supabase) {
    const existing = await getMenuItems();
    const { data, error } = await supabase
      .from('menu_items')
      .insert({
        id: newItem.id,
        name: newItem.name,
        english_name: newItem.englishName ?? null,
        category_id: newItem.category,
        price: newItem.price,
        description: newItem.description,
        available: newItem.available,
        signature: Boolean(newItem.signature),
        visual: newItem.visual,
        image_url: newItem.imageUrl ?? null,
        sort_order: existing.length,
      })
      .select('*')
      .single();
    if (error || !data) throw new Error('تعذّر إضافة الصنف إلى قاعدة البيانات.');
    emitDataUpdate();
    return mapDbItem(data as Record<string, unknown>);
  }

  const existing = await getMenuItems();
  const next = [newItem, ...existing];
  writeJson(STORAGE_KEYS.items, next);
  emitDataUpdate();
  return newItem;
}

export async function updateMenuItem(
  id: string,
  patch: Partial<Omit<MenuItem, 'id'>>
): Promise<MenuItem> {
  const existing = await getMenuItems();
  const current = existing.find((i) => i.id === id);
  if (!current) throw new Error('الصنف غير موجود.');

  const price =
    patch.price !== undefined ? Number(patch.price) : current.price;
  if (!Number.isFinite(price) || price < 0) {
    throw new Error('يرجى إدخال سعر صحيح.');
  }

  const nextImageUrl =
    patch.imageUrl !== undefined
      ? sanitizeImageUrl(patch.imageUrl) ?? undefined
      : current.imageUrl;

  const updated: MenuItem = {
    ...current,
    ...patch,
    name: patch.name !== undefined ? patch.name.trim() : current.name,
    englishName:
      patch.englishName !== undefined
        ? patch.englishName.trim() || undefined
        : current.englishName,
    description:
      patch.description !== undefined
        ? patch.description.trim()
        : current.description,
    price,
    imageUrl: nextImageUrl,
  };

  if (!updated.name) throw new Error('اسم الصنف لا يمكن أن يكون فارغاً.');

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('menu_items')
      .update({
        name: updated.name,
        english_name: updated.englishName ?? null,
        category_id: updated.category,
        price: updated.price,
        description: updated.description,
        available: updated.available,
        signature: Boolean(updated.signature),
        visual: updated.visual,
        image_url: updated.imageUrl ?? null,
      })
      .eq('id', id)
      .select('*')
      .single();
    if (error || !data) throw new Error('تعذّر تحديث الصنف.');
    emitDataUpdate();
    return mapDbItem(data as Record<string, unknown>);
  }

  const next = existing.map((i) => (i.id === id ? updated : i));
  writeJson(STORAGE_KEYS.items, next);
  emitDataUpdate();
  return updated;
}

export async function deleteMenuItem(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('menu_items').delete().eq('id', id);
    if (error) throw new Error('تعذّر حذف الصنف.');
    emitDataUpdate();
    return;
  }

  const existing = await getMenuItems();
  const next = existing.filter((i) => i.id !== id);
  writeJson(STORAGE_KEYS.items, next);
  emitDataUpdate();
}

// =============================================================================
// Image Upload API (Supabase Storage ready + local preview Data URL fallback)
// =============================================================================
const ALLOWED_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
const MAX_UPLOAD_BYTES = 3 * 1024 * 1024; // 3 MB

export async function uploadMenuImage(file: File): Promise<string> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('صيغة الصورة غير مدعومة. استخدم PNG أو JPG أو WebP.');
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('حجم الصورة يجب ألا يتجاوز 3 ميجابايت.');
  }

  if (isSupabaseConfigured && supabase) {
    const ext = file.name.split('.').pop()?.replace(/[^a-zA-Z0-9]/g, '') || 'jpg';
    const filePath = `items/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await supabase.storage
      .from('menu-images')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: file.type,
      });
    if (error) {
      throw new Error('تعذّر رفع الصورة إلى Supabase Storage.');
    }
    const { data } = supabase.storage.from('menu-images').getPublicUrl(filePath);
    return data.publicUrl;
  }

  // Local preview mode: convert raster image to base64 Data URL for instant preview
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const validated = sanitizeImageUrl(result);
      if (!validated) {
        reject(new Error('تعذّر قراءة الصورة المختارة.'));
        return;
      }
      resolve(validated);
    };
    reader.onerror = () => reject(new Error('حدث خطأ أثناء تحميل الصورة.'));
    reader.readAsDataURL(file);
  });
}

// =============================================================================
// Café Settings API
// =============================================================================
export async function getCafeSettings(): Promise<CafeSettings> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('cafe_settings')
      .select('*')
      .eq('id', 'default')
      .single();
    if (!error && data) {
      return mapDbSettings(data as Record<string, unknown>);
    }
  }

  const stored = readJson<Partial<CafeSettings>>(STORAGE_KEYS.settings, {});
  return { ...DEFAULT_CAFE_SETTINGS, ...stored };
}

export async function updateCafeSettings(
  patch: Partial<CafeSettings>
): Promise<CafeSettings> {
  const current = await getCafeSettings();
  const updated: CafeSettings = {
    ...current,
    ...patch,
    deliveryFee:
      patch.deliveryFee !== undefined
        ? Math.max(0, Number(patch.deliveryFee) || 0)
        : current.deliveryFee,
    freeDeliveryThreshold:
      patch.freeDeliveryThreshold !== undefined
        ? Math.max(0, Number(patch.freeDeliveryThreshold) || 0)
        : current.freeDeliveryThreshold,
  };

  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from('cafe_settings')
      .upsert({
        id: 'default',
        brand_name: updated.brandName,
        arabic_name: updated.arabicName,
        status_mode: updated.statusMode,
        hours_display: updated.hoursDisplay,
        hours_short: updated.hoursShort,
        open_hour: updated.openHour,
        close_hour: updated.closeHour,
        phone: updated.phone,
        whatsapp: updated.whatsapp,
        address: updated.address,
        city: updated.city,
        instagram: updated.instagram,
        email: updated.email,
        delivery_fee: updated.deliveryFee,
        free_delivery_threshold: updated.freeDeliveryThreshold,
      });
    if (error) throw new Error('تعذّر حفظ إعدادات الكافيه.');
    emitDataUpdate();
    return updated;
  }

  writeJson(STORAGE_KEYS.settings, updated);
  emitDataUpdate();
  return updated;
}

// =============================================================================
// Orders & Reservations API (Feeds live into Admin Dashboard)
// =============================================================================
export async function getOrders(): Promise<OrderRecord[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && data) {
      return data.map((row) => ({
        id: String(row.id),
        orderNumber: String(row.order_number),
        customerName: String(row.customer_name),
        customerPhone: String(row.customer_phone),
        orderType: row.order_type as OrderRecord['orderType'],
        tableNumber: row.table_number ? String(row.table_number) : undefined,
        deliveryAddress: row.delivery_address
          ? String(row.delivery_address)
          : undefined,
        paymentMethod: row.payment_method as OrderRecord['paymentMethod'],
        items: (row.items as OrderRecord['items']) ?? [],
        subtotal: Number(row.subtotal),
        deliveryFee: Number(row.delivery_fee),
        total: Number(row.total),
        status: (row.status as FulfillmentStatus) || 'new',
        createdAt: String(row.created_at),
      }));
    }
  }

  return readJson<OrderRecord[]>(STORAGE_KEYS.orders, []);
}

export async function createOrder(
  input: Omit<OrderRecord, 'id' | 'status' | 'createdAt'>
): Promise<OrderRecord> {
  const newOrder: OrderRecord = {
    ...input,
    id: createSlugId('ord'),
    status: 'new',
    createdAt: new Date().toISOString(),
  };

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('orders')
      .insert({
        order_number: newOrder.orderNumber,
        customer_name: newOrder.customerName,
        customer_phone: newOrder.customerPhone,
        order_type: newOrder.orderType,
        table_number: newOrder.tableNumber ?? null,
        delivery_address: newOrder.deliveryAddress ?? null,
        payment_method: newOrder.paymentMethod,
        items: newOrder.items,
        subtotal: newOrder.subtotal,
        delivery_fee: newOrder.deliveryFee,
        total: newOrder.total,
        status: newOrder.status,
      });
    if (error) {
      console.error('Failed to save order and its accounting entry:', error);
      throw new Error('تعذّر حفظ الطلب. يرجى المحاولة مجدداً.');
    }
    emitDataUpdate();
    return newOrder;
  }

  const existing = readJson<OrderRecord[]>(STORAGE_KEYS.orders, []);
  writeJson(STORAGE_KEYS.orders, [newOrder, ...existing]);
  emitDataUpdate();
  return newOrder;
}

export async function updateOrderStatus(
  id: string,
  status: FulfillmentStatus
): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from('orders')
      .update({ status })
      .eq('id', id);
    if (error) throw new Error('تعذّر تحديث حالة الطلب.');
    emitDataUpdate();
    return;
  }

  const existing = readJson<OrderRecord[]>(STORAGE_KEYS.orders, []);
  const next = existing.map((o) => (o.id === id ? { ...o, status } : o));
  writeJson(STORAGE_KEYS.orders, next);
  emitDataUpdate();
}

export async function deleteOrder(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('orders').delete().eq('id', id);
    if (error) {
      console.error('Failed to delete order and void accounting entry:', error);
      throw new Error('تعذّر حذف الطلب أو إلغاء قيده المحاسبي.');
    }
    emitDataUpdate();
    return;
  }
  const existing = readJson<OrderRecord[]>(STORAGE_KEYS.orders, []);
  writeJson(
    STORAGE_KEYS.orders,
    existing.filter((o) => o.id !== id)
  );
  emitDataUpdate();
}

export async function getReservations(): Promise<ReservationRecord[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('reservations')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && data) {
      return data.map((row) => ({
        id: String(row.id),
        code: String(row.code),
        fullName: String(row.full_name),
        phone: String(row.phone),
        guests: Number(row.guests),
        date: String(row.reservation_date),
        time: String(row.reservation_time),
        seating: row.seating as ReservationRecord['seating'],
        notes: String(row.notes ?? ''),
        status: (row.status as FulfillmentStatus) || 'new',
        createdAt: String(row.created_at),
      }));
    }
  }

  return readJson<ReservationRecord[]>(STORAGE_KEYS.reservations, []);
}

export async function createReservation(
  input: Omit<ReservationRecord, 'id' | 'status' | 'createdAt'>
): Promise<ReservationRecord> {
  const newRes: ReservationRecord = {
    ...input,
    id: createSlugId('res'),
    status: 'new',
    createdAt: new Date().toISOString(),
  };

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('reservations')
      .insert({
        code: newRes.code,
        full_name: newRes.fullName,
        phone: newRes.phone,
        guests: newRes.guests,
        reservation_date: newRes.date,
        reservation_time: newRes.time,
        seating: newRes.seating,
        notes: newRes.notes,
        status: newRes.status,
      });
    if (error) {
      console.error('Failed to save reservation:', error);
      throw new Error('تعذّر حفظ الحجز. يرجى المحاولة مجدداً.');
    }
    emitDataUpdate();
    return newRes;
  }

  const existing = readJson<ReservationRecord[]>(STORAGE_KEYS.reservations, []);
  writeJson(STORAGE_KEYS.reservations, [newRes, ...existing]);
  emitDataUpdate();
  return newRes;
}

export async function updateReservationStatus(
  id: string,
  status: FulfillmentStatus
): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from('reservations')
      .update({ status })
      .eq('id', id);
    if (error) throw new Error('تعذّر تحديث حالة الحجز.');
    emitDataUpdate();
    return;
  }

  const existing = readJson<ReservationRecord[]>(STORAGE_KEYS.reservations, []);
  const next = existing.map((r) => (r.id === id ? { ...r, status } : r));
  writeJson(STORAGE_KEYS.reservations, next);
  emitDataUpdate();
}

export async function deleteReservation(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('reservations').delete().eq('id', id);
    if (error) {
      console.error('Failed to delete reservation:', error);
      throw new Error('تعذّر حذف الحجز.');
    }
    emitDataUpdate();
    return;
  }
  const existing = readJson<ReservationRecord[]>(STORAGE_KEYS.reservations, []);
  writeJson(
    STORAGE_KEYS.reservations,
    existing.filter((r) => r.id !== id)
  );
  emitDataUpdate();
}

export function resetLocalCatalogToDefaults(): void {
  if (isSupabaseConfigured) return;
  localStorage.removeItem(STORAGE_KEYS.items);
  localStorage.removeItem(STORAGE_KEYS.categories);
  localStorage.removeItem(STORAGE_KEYS.settings);
  emitDataUpdate();
}
