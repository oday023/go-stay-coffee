import { useEffect, useState, type FormEvent } from 'react';
import { Banknote, CheckCircle2, CreditCard, X } from 'lucide-react';
import { createOrder } from '../api/menuService';
import { CURRENCY_LABEL } from '../data/menu';
import type { CartItem, OrderType, PaymentMethod } from '../types';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  cart: CartItem[];
  orderType: OrderType;
  tableNumber: string;
  deliveryAddress: string;
  deliveryFee: number;
  freeDeliveryThreshold: number;
  onOrderConfirmed: () => void;
}

const ORDER_TYPE_LABELS: Record<OrderType, string> = {
  'dine-in': 'داخل الكافيه',
  pickup: 'استلام سريع',
  delivery: 'توصيل',
};

export function CheckoutModal({
  isOpen,
  onClose,
  cart,
  orderType,
  tableNumber,
  deliveryAddress,
  deliveryFee,
  freeDeliveryThreshold,
  onOrderConfirmed,
}: CheckoutModalProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [address, setAddress] = useState(deliveryAddress);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');

  useEffect(() => {
    if (isOpen) {
      setAddress(deliveryAddress);
    }
  }, [isOpen, deliveryAddress]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<{
    orderNumber: string;
    total: number;
    eta: string;
    typeLabel: string;
    name: string;
  } | null>(null);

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

  const handleCloseAll = () => {
    setConfirmedOrder(null);
    setError('');
    onClose();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) {
      setError('يرجى إدخال الاسم لإتمام الطلب.');
      return;
    }
    if (customerPhone.trim().length < 8) {
      setError('يرجى إدخال رقم جوال صحيح.');
      return;
    }
    if (orderType === 'delivery' && !address.trim()) {
      setError('يرجى إدخال عنوان التوصيل.');
      return;
    }

    setError('');
    const randomNum = 1040 + Math.floor(Math.random() * 890);
    const orderNumber = `STAY-${randomNum}`;

    setSubmitting(true);
    try {
      await createOrder({
        orderNumber,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        orderType,
        tableNumber: orderType === 'dine-in' ? tableNumber.trim() || undefined : undefined,
        deliveryAddress: orderType === 'delivery' ? address.trim() : undefined,
        paymentMethod,
        items: cart.map(({ item, quantity }) => ({
          id: item.id,
          name: item.name,
          price: item.price,
          quantity,
        })),
        subtotal,
        deliveryFee: deliveryCharge,
        total,
      });
      setConfirmedOrder({
        orderNumber,
        total,
        eta:
          orderType === 'delivery'
            ? '30 – 40 دقيقة'
            : orderType === 'pickup'
            ? '10 – 15 دقيقة'
            : '8 – 12 دقيقة',
        typeLabel: ORDER_TYPE_LABELS[orderType],
        name: customerName.trim(),
      });
      onOrderConfirmed();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'تعذّر حفظ الطلب. يرجى المحاولة مجدداً.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="تأكيد الطلب"
    >
      <div
        className="absolute inset-0 bg-[#1B0F0A]/70 backdrop-blur-[2px]"
        onClick={handleCloseAll}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-lg rounded-3xl bg-[#F5EFE6] text-[#2E1B12] border border-[#C69763]/40 shadow-2xl overflow-hidden animate-stay-fade max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-[#2E1B12] text-[#F5EFE6]">
          <h2 className="font-display text-lg font-bold">
            {confirmedOrder ? 'تم استلام طلبك بنجاح' : 'إتمام الطلب والدفع'}
          </h2>
          <button
            type="button"
            onClick={handleCloseAll}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[#E9DFCE] hover:bg-[#3B2318] transition-colors cursor-pointer"
            aria-label="إغلاق نافذة إتمام الطلب"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-6">
          {confirmedOrder ? (
            <div className="text-center space-y-5 py-2">
              <div className="w-16 h-16 mx-auto rounded-full bg-[#657D39]/15 text-[#52682B] flex items-center justify-center">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <div className="space-y-1.5">
                <p className="text-sm text-[#7D5838]">
                  شكراً لك، {confirmedOrder.name}
                </p>
                <h3 className="font-display text-2xl font-extrabold text-[#2E1B12]">
                  طلبك قيد التحضير الآن
                </h3>
                <p className="text-sm text-[#3B2318]/75">
                  هذا تأكيد تجريبي للطلب — لم يتم خصم أي مبلغ فعلي.
                </p>
              </div>

              <div className="rounded-2xl bg-[#E9DFCE] border border-[#3B2318]/10 p-4 text-sm divide-y divide-[#3B2318]/10">
                <div className="flex justify-between py-2">
                  <span className="text-[#3B2318]/75">رقم الطلب</span>
                  <span className="font-display font-bold tabular-nums" dir="ltr">
                    #{confirmedOrder.orderNumber}
                  </span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-[#3B2318]/75">نوع الطلب</span>
                  <span className="font-bold">{confirmedOrder.typeLabel}</span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-[#3B2318]/75">الوقت المتوقع</span>
                  <span className="font-bold">{confirmedOrder.eta}</span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-[#3B2318]/75">الإجمالي</span>
                  <span className="font-display font-extrabold text-base tabular-nums">
                    {confirmedOrder.total} {CURRENCY_LABEL}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCloseAll}
                className="w-full py-3 rounded-xl bg-[#2E1B12] text-[#F5EFE6] font-display font-bold hover:bg-[#3B2318] transition-colors cursor-pointer"
              >
                العودة إلى القائمة
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Order Summary Box */}
              <div className="rounded-2xl bg-[#E9DFCE]/75 border border-[#3B2318]/10 p-4 space-y-2 text-sm">
                <div className="flex items-center justify-between font-bold text-[#2E1B12]">
                  <span>ملخص الطلب ({ORDER_TYPE_LABELS[orderType]})</span>
                  {orderType === 'dine-in' && tableNumber && (
                    <span className="text-xs text-[#9C6F3E]">
                      طاولة {tableNumber}
                    </span>
                  )}
                </div>
                <ul className="space-y-1 text-xs sm:text-sm text-[#3B2318]/85 max-h-28 overflow-y-auto pl-1">
                  {cart.map(({ item, quantity }) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-2"
                    >
                      <span className="truncate">
                        {quantity} × {item.name}
                      </span>
                      <span className="tabular-nums shrink-0 font-semibold">
                        {item.price * quantity} {CURRENCY_LABEL}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="pt-2 border-t border-[#3B2318]/12 flex items-center justify-between font-display font-extrabold text-base">
                  <span>الإجمالي المستحق</span>
                  <span className="tabular-nums">
                    {total} {CURRENCY_LABEL}
                  </span>
                </div>
              </div>

              {/* Customer Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <label className="space-y-1.5 text-sm">
                  <span className="font-bold text-[#3B2318]">الاسم الكامل</span>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="مثال: أحمد العتيبي"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#3B2318]/15 text-[#2E1B12] placeholder:text-[#7D5838]/65 focus:outline-none focus:border-[#C69763] focus:ring-2 focus:ring-[#C69763]/20"
                  />
                </label>

                <label className="space-y-1.5 text-sm">
                  <span className="font-bold text-[#3B2318]">رقم الجوال</span>
                  <input
                    type="tel"
                    dir="ltr"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="05XXXXXXXX"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#3B2318]/15 text-[#2E1B12] text-right placeholder:text-[#7D5838]/65 focus:outline-none focus:border-[#C69763] focus:ring-2 focus:ring-[#C69763]/20"
                  />
                </label>
              </div>

              {orderType === 'delivery' && (
                <label className="block space-y-1.5 text-sm">
                  <span className="font-bold text-[#3B2318]">عنوان التوصيل</span>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="الحي، الشارع، رقم المبنى"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#3B2318]/15 text-[#2E1B12] placeholder:text-[#7D5838]/65 focus:outline-none focus:border-[#C69763] focus:ring-2 focus:ring-[#C69763]/20"
                  />
                </label>
              )}

              {/* Payment Method */}
              <div className="space-y-2">
                <span className="block text-sm font-bold text-[#3B2318]">
                  طريقة الدفع (محاكاة تجريبية)
                </span>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cash')}
                    className={`flex items-center justify-center gap-2 py-3 px-3 rounded-xl border text-sm font-bold transition-all cursor-pointer ${
                      paymentMethod === 'cash'
                        ? 'bg-[#2E1B12] text-[#F5EFE6] border-[#2E1B12]'
                        : 'bg-[#FAF6F0] text-[#3B2318] border-[#3B2318]/15 hover:border-[#C69763]'
                    }`}
                  >
                    <Banknote className="w-4 h-4 text-[#C69763]" />
                    <span>عند الاستلام / الكاشير</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card')}
                    className={`flex items-center justify-center gap-2 py-3 px-3 rounded-xl border text-sm font-bold transition-all cursor-pointer ${
                      paymentMethod === 'card'
                        ? 'bg-[#2E1B12] text-[#F5EFE6] border-[#2E1B12]'
                        : 'bg-[#FAF6F0] text-[#3B2318] border-[#3B2318]/15 hover:border-[#C69763]'
                    }`}
                  >
                    <CreditCard className="w-4 h-4 text-[#C69763]" />
                    <span>بطاقة بنكية</span>
                  </button>
                </div>
              </div>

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
                {submitting ? 'جاري تسجيل الطلب...' : `تأكيد الطلب (${total} ${CURRENCY_LABEL})`}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
