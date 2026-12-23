import { useEffect } from 'react';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { CURRENCY_LABEL } from '../data/menu';
import type { CartItem, OrderType } from '../types';
import { MenuItemVisual } from './MenuItemVisual';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cart: CartItem[];
  orderType: OrderType;
  onChangeOrderType: (type: OrderType) => void;
  tableNumber: string;
  onChangeTableNumber: (val: string) => void;
  deliveryAddress: string;
  onChangeDeliveryAddress: (val: string) => void;
  deliveryFee: number;
  freeDeliveryThreshold: number;
  onUpdateQuantity: (itemId: string, delta: number) => void;
  onRemoveItem: (itemId: string) => void;
  onClearCart: () => void;
  onProceedToCheckout: () => void;
}

const ORDER_TYPES: { id: OrderType; label: string }[] = [
  { id: 'dine-in', label: 'داخل الكافيه' },
  { id: 'pickup', label: 'استلام سريع' },
  { id: 'delivery', label: 'توصيل' },
];

export function CartDrawer({
  isOpen,
  onClose,
  cart,
  orderType,
  onChangeOrderType,
  tableNumber,
  onChangeTableNumber,
  deliveryAddress,
  onChangeDeliveryAddress,
  deliveryFee,
  freeDeliveryThreshold,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onProceedToCheckout,
}: CartDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const subtotal = cart.reduce(
    (sum, entry) => sum + entry.item.price * entry.quantity,
    0
  );
  const deliveryCharge =
    orderType === 'delivery' && subtotal > 0 && subtotal < freeDeliveryThreshold
      ? deliveryFee
      : 0;
  const total = subtotal + deliveryCharge;
  const totalCount = cart.reduce((sum, entry) => sum + entry.quantity, 0);
  const remainingForFreeDelivery = Math.max(
    0,
    freeDeliveryThreshold - subtotal
  );

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="سلة الطلبات"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-[#1B0F0A]/65 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-over panel (Left edge in RTL via justify-end) */}
      <aside className="relative z-10 w-full max-w-md bg-[#F5EFE6] text-[#2E1B12] h-full shadow-2xl flex flex-col border-r border-[#C69763]/30 animate-stay-drawer">
        {/* Drawer Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 bg-[#2E1B12] text-[#F5EFE6] border-b border-[#C69763]/25">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#C69763]" />
            <h2 className="font-display text-lg font-bold">سلة الطلبات</h2>
            <span className="text-xs text-[#E9DFCE]/80 tabular-nums">
              ({totalCount} {totalCount === 1 ? 'صنف' : 'أصناف'})
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[#E9DFCE] hover:bg-[#3B2318] hover:text-[#C69763] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C69763]"
            aria-label="إغلاق السلة"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Order Type Selector */}
        <div className="px-5 py-4 bg-[#E9DFCE]/80 border-b border-[#3B2318]/10 space-y-3">
          <p className="text-xs font-bold text-[#3B2318]">نوع الطلب</p>
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#F5EFE6] border border-[#3B2318]/10">
            {ORDER_TYPES.map((type) => {
              const active = orderType === type.id;
              return (
                <button
                  key={type.id}
                  type="button"
                  onClick={() => onChangeOrderType(type.id)}
                  className={`py-2 px-2 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C69763] ${
                    active
                      ? 'bg-[#2E1B12] text-[#F5EFE6]'
                      : 'text-[#3B2318] hover:bg-[#E9DFCE]'
                  }`}
                >
                  {type.label}
                </button>
              );
            })}
          </div>

          {orderType === 'dine-in' && (
            <input
              type="text"
              value={tableNumber}
              onChange={(e) => onChangeTableNumber(e.target.value)}
              placeholder="رقم الطاولة (اختياري)"
              className="w-full px-3.5 py-2 rounded-xl bg-[#FAF6F0] border border-[#3B2318]/15 text-xs sm:text-sm text-[#2E1B12] placeholder:text-[#7D5838]/70 focus:outline-none focus:border-[#C69763]"
            />
          )}

          {orderType === 'delivery' && (
            <div className="space-y-2">
              <input
                type="text"
                value={deliveryAddress}
                onChange={(e) => onChangeDeliveryAddress(e.target.value)}
                placeholder="الحي والشارع للتوصيل"
                className="w-full px-3.5 py-2 rounded-xl bg-[#FAF6F0] border border-[#3B2318]/15 text-xs sm:text-sm text-[#2E1B12] placeholder:text-[#7D5838]/70 focus:outline-none focus:border-[#C69763]"
              />
              {subtotal > 0 && remainingForFreeDelivery > 0 && (
                <p className="text-xs text-[#7D5838] tabular-nums">
                  أضف بقيمة{' '}
                  <strong className="text-[#2E1B12]">
                    {remainingForFreeDelivery} {CURRENCY_LABEL}
                  </strong>{' '}
                  للحصول على توصيل مجاني.
                </p>
              )}
              {subtotal >= freeDeliveryThreshold && (
                <p className="text-xs font-semibold text-[#657D39]">
                  تهانينا، طلبك مؤهل للتوصيل المجاني.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Cart Items List */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center gap-3 py-12">
              <div className="w-16 h-16 rounded-2xl bg-[#E9DFCE] flex items-center justify-center text-[#9C6F3E]">
                <ShoppingBag className="w-7 h-7" strokeWidth={1.8} />
              </div>
              <p className="font-display text-lg font-bold text-[#2E1B12]">
                سلتك فارغة حالياً
              </p>
              <p className="text-sm text-[#3B2318]/70 max-w-[240px]">
                اختر مشروبك أو طبق الحلو المفضل من القائمة للبدء في طلبك.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-2 px-5 py-2.5 rounded-xl bg-[#2E1B12] text-[#F5EFE6] text-sm font-bold hover:bg-[#3B2318] transition-colors cursor-pointer"
              >
                تصفح المنيو
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#7D5838]">
                  الأصناف المضافة
                </span>
                <button
                  type="button"
                  onClick={onClearCart}
                  className="text-xs font-semibold text-[#8A3B3B] hover:underline cursor-pointer"
                >
                  تفريغ السلة
                </button>
              </div>

              <ul className="divide-y divide-[#3B2318]/10">
                {cart.map(({ item, quantity }) => (
                  <li key={item.id} className="py-3.5 first:pt-0 flex gap-3.5">
                    <div className="w-20 h-16 rounded-xl overflow-hidden shrink-0 border border-[#3B2318]/10">
                      <MenuItemVisual
                        variant={item.visual}
                        name={item.name}
                        imageUrl={item.imageUrl}
                        compact
                      />
                    </div>

                    <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="font-display text-sm font-bold text-[#2E1B12] truncate">
                            {item.name}
                          </h3>
                          <p className="text-xs text-[#7D5838] tabular-nums">
                            {item.price} {CURRENCY_LABEL} للقطعة
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.id)}
                          className="p-1.5 rounded-lg text-[#7D5838] hover:text-[#8A3B3B] hover:bg-[#E9DFCE] transition-colors cursor-pointer"
                          aria-label={`إزالة ${item.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-[#E9DFCE] border border-[#3B2318]/10">
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.id, -1)}
                            className="w-7 h-7 rounded-md flex items-center justify-center text-[#2E1B12] hover:bg-[#F5EFE6] transition-colors cursor-pointer"
                            aria-label={`تقليل كمية ${item.name}`}
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="min-w-[22px] text-center text-xs font-bold tabular-nums">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.id, 1)}
                            className="w-7 h-7 rounded-md flex items-center justify-center bg-[#2E1B12] text-[#F5EFE6] hover:bg-[#3B2318] transition-colors cursor-pointer"
                            aria-label={`زيادة كمية ${item.name}`}
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <span className="font-display text-sm font-extrabold text-[#2E1B12] tabular-nums">
                          {item.price * quantity} {CURRENCY_LABEL}
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Summary Footer */}
        {cart.length > 0 && (
          <div className="px-5 py-4 bg-[#E9DFCE]/80 border-t border-[#3B2318]/12 space-y-3">
            <div className="space-y-1.5 text-sm">
              <div className="flex items-center justify-between text-[#3B2318]/80">
                <span>المجموع الفرعي</span>
                <span className="tabular-nums font-semibold">
                  {subtotal} {CURRENCY_LABEL}
                </span>
              </div>
              {orderType === 'delivery' && (
                <div className="flex items-center justify-between text-[#3B2318]/80">
                  <span>رسوم التوصيل</span>
                  <span className="tabular-nums font-semibold">
                    {deliveryCharge === 0
                      ? 'مجاني'
                      : `${deliveryCharge} ${CURRENCY_LABEL}`}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between pt-2 border-t border-[#3B2318]/12 text-[#2E1B12]">
                <span className="font-display font-bold text-base">الإجمالي</span>
                <span className="font-display font-extrabold text-xl tabular-nums">
                  {total} {CURRENCY_LABEL}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onProceedToCheckout}
              className="w-full py-3.5 rounded-xl bg-[#2E1B12] text-[#F5EFE6] font-display font-bold text-base hover:bg-[#3B2318] active:scale-[0.99] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C69763]"
            >
              إتمام الطلب
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
