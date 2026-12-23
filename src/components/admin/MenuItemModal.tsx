import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { ImagePlus, Trash2, X } from 'lucide-react';
import { uploadMenuImage } from '../../api/menuService';
import { CURRENCY_LABEL } from '../../data/menu';
import type { MenuCategory, MenuItem, VisualVariant } from '../../types';
import { sanitizeImageUrl } from '../../utils/safeUrl';
import { MenuItemVisual } from '../MenuItemVisual';

interface MenuItemModalProps {
  isOpen: boolean;
  item: MenuItem | null;
  categories: MenuCategory[];
  onClose: () => void;
  onSave: (payload: Omit<MenuItem, 'id'>, existingId?: string) => Promise<void>;
}

const VISUAL_PRESETS: { value: VisualVariant; label: string }[] = [
  { value: 'crepe-chocolate', label: 'كريب شوكولا' },
  { value: 'crepe-lotus', label: 'كريب لوتس' },
  { value: 'waffle-chocolate', label: 'وافل شوكولا' },
  { value: 'waffle-pistachio', label: 'وافل بستاشيو' },
  { value: 'pancake-signature', label: 'بان كيك مميز' },
  { value: 'hot-espresso', label: 'اسبريسو' },
  { value: 'hot-latte', label: 'لاتيه ساخن' },
  { value: 'hot-mocha', label: 'موكا ساخنة' },
  { value: 'iced-latte', label: 'ايس لاتيه' },
  { value: 'iced-mocha-caramel', label: 'ايس موكا كراميل' },
  { value: 'pineapple-latte', label: 'اناناس لاتيه' },
  { value: 'frappuccino', label: 'فرابتشينو' },
  { value: 'shake-strawberry', label: 'ميلك شيك فراولة' },
  { value: 'shake-lotus', label: 'ميلك شيك لوتس' },
  { value: 'shake-oreo', label: 'ميلك شيك اوريو' },
  { value: 'freeze', label: 'فريز مثلج' },
];

export function MenuItemModal({
  isOpen,
  item,
  categories,
  onClose,
  onSave,
}: MenuItemModalProps) {
  const [name, setName] = useState('');
  const [englishName, setEnglishName] = useState('');
  const [category, setCategory] = useState(categories[0]?.id ?? 'desserts');
  const [price, setPrice] = useState('20');
  const [description, setDescription] = useState('');
  const [available, setAvailable] = useState(true);
  const [signature, setSignature] = useState(false);
  const [visual, setVisual] = useState<VisualVariant>('hot-latte');
  const [imageUrl, setImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (item) {
      setName(item.name);
      setEnglishName(item.englishName ?? '');
      setCategory(item.category);
      setPrice(String(item.price));
      setDescription(item.description);
      setAvailable(item.available);
      setSignature(Boolean(item.signature));
      setVisual(item.visual);
      setImageUrl(item.imageUrl ?? '');
    } else {
      setName('');
      setEnglishName('');
      setCategory(categories[0]?.id ?? 'desserts');
      setPrice('20');
      setDescription('');
      setAvailable(true);
      setSignature(false);
      setVisual('hot-latte');
      setImageUrl('');
    }
    setError('');
  }, [isOpen, item, categories]);

  if (!isOpen) return null;

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setUploading(true);
    try {
      const uploadedUrl = await uploadMenuImage(file);
      setImageUrl(uploadedUrl);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'تعذّر رفع الصورة المختارة.'
      );
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('يرجى إدخال اسم الصنف.');
      return;
    }
    const parsedPrice = Number(price);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setError('يرجى إدخال سعر رقمي صحيح.');
      return;
    }
    if (imageUrl.trim() && !sanitizeImageUrl(imageUrl)) {
      setError('رابط الصورة غير صالح. استخدم رابط http/https أو ارفع صورة من جهازك.');
      return;
    }

    setSaving(true);
    try {
      await onSave(
        {
          name: trimmedName,
          englishName: englishName.trim() || undefined,
          category,
          price: parsedPrice,
          description: description.trim(),
          available,
          signature,
          visual,
          imageUrl: imageUrl.trim() || undefined,
        },
        item?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذّر حفظ الصنف.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={item ? 'تعديل صنف' : 'إضافة صنف جديد'}
    >
      <div
        className="absolute inset-0 bg-[#1B0F0A]/70 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-2xl rounded-3xl bg-[#F5EFE6] text-[#2E1B12] border border-[#C69763]/40 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col animate-stay-fade">
        <div className="flex items-center justify-between px-6 py-4 bg-[#2E1B12] text-[#F5EFE6]">
          <h2 className="font-display text-lg font-bold">
            {item ? `تعديل: ${item.name}` : 'إضافة صنف جديد إلى المنيو'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[#E9DFCE] hover:bg-[#3B2318] transition-colors cursor-pointer"
            aria-label="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-5">
          {/* Image Preview & Upload */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center p-4 rounded-2xl bg-[#E9DFCE]/65 border border-[#3B2318]/10">
            <div className="sm:col-span-4 aspect-[4/3] rounded-xl overflow-hidden border border-[#3B2318]/12 bg-[#FAF6F0]">
              <MenuItemVisual
                variant={visual}
                name={name || 'معاينة الصنف'}
                imageUrl={imageUrl}
                compact
              />
            </div>
            <div className="sm:col-span-8 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#2E1B12] text-[#F5EFE6] text-xs font-bold hover:bg-[#3B2318] transition-colors cursor-pointer">
                  <ImagePlus className="w-4 h-4 text-[#C69763]" />
                  <span>{uploading ? 'جاري الرفع...' : 'رفع صورة من جهازك'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleFileChange}
                    className="hidden"
                    disabled={uploading}
                  />
                </label>
                {imageUrl && (
                  <button
                    type="button"
                    onClick={() => setImageUrl('')}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#FAF6F0] border border-[#3B2318]/15 text-xs font-semibold text-[#8A3B3B] hover:bg-[#8A3B3B]/10 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>إزالة الصورة</span>
                  </button>
                )}
              </div>

              <input
                type="url"
                dir="ltr"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="أو الصق رابط صورة مباشر (https://...)"
                className="w-full px-3.5 py-2 rounded-xl bg-[#FAF6F0] border border-[#3B2318]/15 text-xs text-right text-[#2E1B12] placeholder:text-[#7D5838]/65 focus:outline-none focus:border-[#C69763]"
              />

              <div className="flex items-center gap-2 text-xs">
                <span className="text-[#7D5838] shrink-0">الرسم البديل:</span>
                <select
                  value={visual}
                  onChange={(e) => setVisual(e.target.value as VisualVariant)}
                  className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#FAF6F0] border border-[#3B2318]/15 text-xs text-[#2E1B12] focus:outline-none focus:border-[#C69763]"
                >
                  {VISUAL_PRESETS.map((preset) => (
                    <option key={preset.value} value={preset.value}>
                      {preset.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5 text-sm">
              <span className="font-bold text-[#3B2318]">اسم الصنف (عربي)</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثال: لاتيه فستق"
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#FAF6F0] border border-[#3B2318]/15 focus:outline-none focus:border-[#C69763]"
              />
            </label>

            <label className="space-y-1.5 text-sm">
              <span className="font-bold text-[#3B2318]">
                الاسم الإنجليزي (اختياري)
              </span>
              <input
                type="text"
                dir="ltr"
                value={englishName}
                onChange={(e) => setEnglishName(e.target.value)}
                placeholder="Pistachio Latte"
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#FAF6F0] border border-[#3B2318]/15 text-right focus:outline-none focus:border-[#C69763]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5 text-sm">
              <span className="font-bold text-[#3B2318]">القسم</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#FAF6F0] border border-[#3B2318]/15 focus:outline-none focus:border-[#C69763]"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5 text-sm">
              <span className="font-bold text-[#3B2318]">
                السعر ({CURRENCY_LABEL})
              </span>
              <input
                type="number"
                step="0.5"
                min="0"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#FAF6F0] border border-[#3B2318]/15 tabular-nums focus:outline-none focus:border-[#C69763]"
              />
            </label>
          </div>

          <label className="block space-y-1.5 text-sm">
            <span className="font-bold text-[#3B2318]">وصف مختصر</span>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="مكونات الصنف ونكهته..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#3B2318]/15 focus:outline-none focus:border-[#C69763] resize-none"
            />
          </label>

          {/* Availability & Signature Toggles */}
          <div className="flex flex-wrap items-center gap-6 pt-1">
            <label className="inline-flex items-center gap-2.5 text-sm font-bold text-[#3B2318] cursor-pointer">
              <input
                type="checkbox"
                checked={available}
                onChange={(e) => setAvailable(e.target.checked)}
                className="w-4 h-4 accent-[#2E1B12]"
              />
              <span>متوفر للطلب حالياً</span>
            </label>

            <label className="inline-flex items-center gap-2.5 text-sm font-bold text-[#3B2318] cursor-pointer">
              <input
                type="checkbox"
                checked={signature}
                onChange={(e) => setSignature(e.target.checked)}
                className="w-4 h-4 accent-[#C69763]"
              />
              <span>صنف مميز (توقيع Stay)</span>
            </label>
          </div>

          {error && (
            <p
              className="text-xs font-bold text-[#8A3B3B] bg-[#8A3B3B]/10 px-3.5 py-2.5 rounded-xl"
              role="alert"
            >
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#3B2318]/12">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl border border-[#3B2318]/15 text-sm font-bold text-[#3B2318] hover:bg-[#E9DFCE] transition-colors cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="px-6 py-2.5 rounded-xl bg-[#C69763] text-[#2E1B12] text-sm font-extrabold hover:bg-[#D4A773] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {saving ? 'جاري الحفظ...' : item ? 'حفظ التعديلات' : 'إضافة الصنف'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
