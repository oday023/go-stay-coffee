import { useMemo, useState } from 'react';
import { Minus, Plus, Search, X } from 'lucide-react';
import { CURRENCY_LABEL } from '../data/menu';
import type { CartItem, MenuCategory, MenuCategoryId, MenuItem } from '../types';
import { MenuItemVisual } from './MenuItemVisual';

interface MenuSectionProps {
  menuItems: MenuItem[];
  categories: MenuCategory[];
  cart: CartItem[];
  onAddToCart: (item: MenuItem) => void;
  onUpdateQuantity: (itemId: string, delta: number) => void;
}

function MenuCard({
  item,
  categoryLabel,
  quantity,
  onAdd,
  onUpdateQuantity,
}: {
  item: MenuItem;
  categoryLabel: string;
  quantity: number;
  onAdd: () => void;
  onUpdateQuantity: (delta: number) => void;
}) {
  return (
    <article className="group flex flex-col bg-[#FAF6F0] border border-[#3B2318]/10 rounded-2xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-[#2E1B12]/[0.07] hover:border-[#C69763]/45">
      {/* Uniform 4:3 bespoke SVG visual */}
      <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-[#3B2318]/[0.06]">
        <div className="w-full h-full transition-transform duration-300 group-hover:scale-[1.03]">
          <MenuItemVisual
            variant={item.visual}
            name={item.name}
            imageUrl={item.imageUrl}
          />
        </div>
        {!item.available && (
          <div className="absolute inset-0 bg-[#2E1B12]/60 flex items-center justify-center">
            <span className="px-3 py-1 rounded-lg bg-[#2E1B12] text-[#F5EFE6] text-xs font-bold">
              غير متوفر حالياً
            </span>
          </div>
        )}
      </div>

      {/* Card body */}
      <div className="flex flex-col flex-1 p-5 gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-[#7D5838]">
            <span>{categoryLabel}</span>
            {item.signature && (
              <>
                <span aria-hidden="true" className="text-[#C69763]">
                  ·
                </span>
                <span className="font-semibold text-[#9C6F3E]">توقيع Stay</span>
              </>
            )}
          </div>
          <h3 className="font-display text-lg font-bold text-[#2E1B12] leading-snug">
            {item.name}
          </h3>
          {item.englishName && (
            <p
              className="text-xs text-[#7D5838]/80 font-medium tracking-wide"
              dir="ltr"
              style={{ textAlign: 'right' }}
            >
              {item.englishName}
            </p>
          )}
        </div>

        <p className="text-sm text-[#3B2318]/78 leading-relaxed line-clamp-2 flex-1">
          {item.description}
        </p>

        {/* Bottom baseline: price + add/stepper control */}
        <div className="pt-3 mt-1 border-t border-[#3B2318]/[0.08] flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-1 text-[#2E1B12]">
            <span className="font-display text-xl font-extrabold tabular-nums">
              {item.price}
            </span>
            <span className="text-xs font-semibold text-[#7D5838]">
              {CURRENCY_LABEL}
            </span>
          </div>

          {!item.available ? (
            <button
              type="button"
              disabled
              className="px-4 py-2 min-h-[40px] rounded-xl bg-[#E9DFCE] text-[#3B2318]/45 text-xs font-bold cursor-not-allowed whitespace-nowrap"
            >
              غير متوفر
            </button>
          ) : quantity > 0 ? (
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#2E1B12] text-[#F5EFE6]">
              <button
                type="button"
                onClick={() => onUpdateQuantity(-1)}
                className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[#3B2318] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C69763]"
                aria-label={`تقليل كمية ${item.name}`}
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span
                className="min-w-[24px] text-center text-sm font-bold tabular-nums"
                aria-live="polite"
              >
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => onUpdateQuantity(1)}
                className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#C69763] text-[#2E1B12] hover:bg-[#D4A773] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5EFE6]"
                aria-label={`زيادة كمية ${item.name}`}
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onAdd}
              className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl bg-[#3B2318] text-[#F5EFE6] text-xs sm:text-sm font-bold hover:bg-[#2E1B12] active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C69763]"
            >
              <Plus className="w-3.5 h-3.5 text-[#C69763]" strokeWidth={2.5} />
              <span>أضف للطلب</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export function MenuSection({
  menuItems,
  categories,
  cart,
  onAddToCart,
  onUpdateQuantity,
}: MenuSectionProps) {
  const [activeCategory, setActiveCategory] = useState<'all' | MenuCategoryId>(
    'all'
  );
  const [searchQuery, setSearchQuery] = useState('');

  const quantityMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const entry of cart) {
      map.set(entry.item.id, entry.quantity);
    }
    return map;
  }, [cart]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: menuItems.length };
    for (const cat of categories) {
      counts[cat.id] = menuItems.filter((i) => i.category === cat.id).length;
    }
    return counts;
  }, [menuItems, categories]);

  const categoryLabelMap = useMemo(() => {
    const map = new Map<MenuCategoryId, string>();
    for (const cat of categories) {
      map.set(cat.id, cat.label);
    }
    return map;
  }, [categories]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredItems = useMemo(() => {
    return menuItems.filter((item) => {
      const matchesCat =
        activeCategory === 'all' || item.category === activeCategory;
      if (!matchesCat) return false;
      if (!normalizedQuery) return true;
      return (
        item.name.toLowerCase().includes(normalizedQuery) ||
        (item.englishName?.toLowerCase().includes(normalizedQuery) ?? false) ||
        item.description.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [menuItems, activeCategory, normalizedQuery]);

  const showGrouped = activeCategory === 'all' && !normalizedQuery;

  return (
    <section id="menu" className="py-16 sm:py-20 bg-[#F5EFE6]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Section Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#3B2318]/12 pb-6">
          <div className="space-y-2">
            <p className="text-sm font-semibold text-[#9C6F3E]">قائمة Stay الرقمية</p>
            <h2
              className="font-display text-3xl sm:text-4xl font-extrabold text-[#2E1B12]"
              style={{ textWrap: 'balance' }}
            >
              اختر قهوتك أو حلوك المفضل
            </h2>
          </div>
          <p className="text-sm text-[#3B2318]/75 max-w-md leading-relaxed">
            جميع المشروبات والحلويات تُحضّر طازجة عند الطلب. يمكنك التصفية حسب
            القسم أو البحث السريع عن صنفك.
          </p>
        </div>

        {/* Filter Tabs & Search Toolbar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Interactive segmented category tabs */}
          <div
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar p-1.5 rounded-2xl bg-[#E9DFCE] border border-[#3B2318]/10"
            role="tablist"
            aria-label="أقسام المنيو"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeCategory === 'all'}
              onClick={() => setActiveCategory('all')}
              className={`px-4 py-2 min-h-[40px] rounded-xl text-sm font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C69763] ${
                activeCategory === 'all'
                  ? 'bg-[#2E1B12] text-[#F5EFE6] shadow-sm'
                  : 'text-[#3B2318] hover:text-[#2E1B12] hover:bg-[#F5EFE6]/60'
              }`}
            >
              الكل{' '}
              <span
                className={`tabular-nums mr-1 text-xs ${
                  activeCategory === 'all' ? 'text-[#C69763]' : 'text-[#7D5838]'
                }`}
              >
                ({categoryCounts.all})
              </span>
            </button>

            {categories.map((category) => {
              const isActive = activeCategory === category.id;
              return (
                <button
                  key={category.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveCategory(category.id)}
                  className={`px-4 py-2 min-h-[40px] rounded-xl text-sm font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C69763] ${
                    isActive
                      ? 'bg-[#2E1B12] text-[#F5EFE6] shadow-sm'
                      : 'text-[#3B2318] hover:text-[#2E1B12] hover:bg-[#F5EFE6]/60'
                  }`}
                >
                  {category.label}{' '}
                  <span
                    className={`tabular-nums mr-1 text-xs ${
                      isActive ? 'text-[#C69763]' : 'text-[#7D5838]'
                    }`}
                  >
                    ({categoryCounts[category.id]})
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search input */}
          <div className="relative w-full lg:w-80 shrink-0">
            <Search
              className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#7D5838] pointer-events-none"
              strokeWidth={2}
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث عن كريب، لاتيه، موكا..."
              aria-label="ابحث في المنيو"
              className="w-full min-h-[46px] pr-10 pl-10 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#3B2318]/15 text-sm text-[#2E1B12] placeholder:text-[#7D5838]/70 focus:outline-none focus:border-[#C69763] focus:ring-2 focus:ring-[#C69763]/25 transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg flex items-center justify-center text-[#7D5838] hover:bg-[#E9DFCE] hover:text-[#2E1B12] transition-colors cursor-pointer"
                aria-label="مسح البحث"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Active filter result summary when searching */}
        {normalizedQuery && (
          <div className="flex items-center justify-between gap-4 text-sm text-[#3B2318]/80">
            <p>
              نتائج البحث عن{' '}
              <span className="font-bold text-[#2E1B12]">«{searchQuery}»</span>:{' '}
              <span className="tabular-nums font-bold text-[#9C6F3E]">
                {filteredItems.length}
              </span>{' '}
              صنف
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setActiveCategory('all');
              }}
              className="text-xs font-bold text-[#9C6F3E] hover:text-[#2E1B12] underline underline-offset-4 cursor-pointer"
            >
              إظهار كل الأصناف
            </button>
          </div>
        )}

        {/* Menu Display */}
        {filteredItems.length === 0 ? (
          <div className="py-16 px-6 rounded-2xl bg-[#E9DFCE]/60 border border-[#3B2318]/10 text-center space-y-4">
            <p className="font-display text-xl font-bold text-[#2E1B12]">
              لم نجد صنفاً مطابقاً لبحثك
            </p>
            <p className="text-sm text-[#3B2318]/75">
              جرّب البحث بكلمة أخرى مثل «لوتس» أو «لاتيه» أو «وافل».
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setActiveCategory('all');
              }}
              className="inline-flex items-center px-5 py-2.5 rounded-xl bg-[#2E1B12] text-[#F5EFE6] text-sm font-bold hover:bg-[#3B2318] transition-colors cursor-pointer"
            >
              إعادة عرض كل المنيو
            </button>
          </div>
        ) : showGrouped ? (
          <div className="space-y-14">
            {categories.map((category) => {
              const items = menuItems.filter((i) => i.category === category.id);
              if (items.length === 0) return null;
              return (
                <div key={category.id} className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-3 border-b border-[#3B2318]/12">
                    <div className="flex items-baseline gap-3">
                      <h3 className="font-display text-2xl font-bold text-[#2E1B12]">
                        {category.label}
                      </h3>
                      <span className="text-xs font-semibold text-[#9C6F3E] tabular-nums">
                        {items.length} أصناف
                      </span>
                    </div>
                    <p className="text-sm text-[#3B2318]/70">
                      {category.description}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {items.map((item) => (
                      <MenuCard
                        key={item.id}
                        item={item}
                        categoryLabel={category.label}
                        quantity={quantityMap.get(item.id) ?? 0}
                        onAdd={() => onAddToCart(item)}
                        onUpdateQuantity={(delta) =>
                          onUpdateQuantity(item.id, delta)
                        }
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 animate-stay-fade">
            {filteredItems.map((item) => (
              <MenuCard
                key={item.id}
                item={item}
                categoryLabel={categoryLabelMap.get(item.category) ?? ''}
                quantity={quantityMap.get(item.id) ?? 0}
                onAdd={() => onAddToCart(item)}
                onUpdateQuantity={(delta) => onUpdateQuantity(item.id, delta)}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
