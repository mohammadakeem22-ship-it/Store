import React, { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpDown,
  ArrowUpRight,
  Calculator,
  Clock,
  LayoutGrid,
  Moon,
  PackageX,
  Search,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useStore } from '../context/StoreContext';
import { SortOption, type StoreProduct } from '../types/store';
import { formatINR } from '../utils/formatters';
import { CategoryIcon } from './CategoryIcon';
import { ProductCalculatorModal } from './ProductCalculatorModal';
import { ProductImage } from './ProductImage';
import { PWAInstallButton } from './PWAInstallButton';

export const CatalogPage: React.FC = () => {
  const {
    categories,
    products,
    dataLoading,
    seeding,
    isAdmin,
    theme,
    toggleTheme,
    triggerSeedStore,
  } = useStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortOption>(SortOption.RECENT);
  const [selectedProduct, setSelectedProduct] = useState<StoreProduct | null>(null);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((product) => {
      if (selectedCategoryId !== 'all' && product.categoryId !== selectedCategoryId) {
        return false;
      }
      if (q && !product.nameLower.includes(q) && !product.categoryName.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    const sorted = [...list];
    switch (sortBy) {
      case SortOption.NAME_ASC:
        sorted.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case SortOption.NAME_DESC:
        sorted.sort((a, b) => b.name.localeCompare(a.name));
        break;
      case SortOption.PRICE_LOW:
        sorted.sort((a, b) => a.currentPrice - b.currentPrice);
        break;
      case SortOption.PRICE_HIGH:
        sorted.sort((a, b) => b.currentPrice - a.currentPrice);
        break;
      case SortOption.RECENT:
      default: {
        const getUpdatedTimeMs = (item: StoreProduct): number => {
          const withMs = item as StoreProduct & { updatedAtMs?: number };
          if (typeof withMs.updatedAtMs === 'number' && withMs.updatedAtMs > 0) {
            return withMs.updatedAtMs;
          }
          if (typeof item.updatedAt?.toMillis === 'function') {
            return item.updatedAt.toMillis();
          }
          const raw = item.updatedAt as unknown as { seconds?: number } | undefined;
          if (raw && typeof raw.seconds === 'number') {
            return raw.seconds * 1000;
          }
          return 0;
        };
        sorted.sort((a, b) => getUpdatedTimeMs(b) - getUpdatedTimeMs(a));
        break;
      }
    }
    return sorted;
  }, [products, selectedCategoryId, searchQuery, sortBy]);

  const activeCategoryName = useMemo(() => {
    if (selectedCategoryId === 'all') return 'All Store Products';
    return categories.find((c) => c.id === selectedCategoryId)?.name ?? 'Products';
  }, [categories, selectedCategoryId]);

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5">
      {/* Search & Store Toolbar */}
      <section className="clay-card rounded-3xl p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          {/* Sculpted 3D Inset Search Input */}
          <div className="clay-inset rounded-full p-1.5 pr-3 flex items-center gap-2.5 flex-1">
            <div className="w-9 h-9 rounded-full clay-puck-blue flex items-center justify-center shrink-0">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products by name (e.g. Basmati, Oil, Biscuit)..."
              className="w-full min-h-[38px] bg-transparent text-sm sm:text-base text-slate-900 dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="min-h-[36px] min-w-[36px] rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 flex items-center justify-center cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Sort + Install App + Theme */}
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <div className="relative flex-1 sm:flex-none">
              <ArrowUpDown className="w-4 h-4 text-[#2563EB] dark:text-sky-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort products"
                className="clay-inset w-full sm:w-auto min-h-[48px] pl-9 pr-8 rounded-full text-sm font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2874F0] cursor-pointer"
              >
                <option value={SortOption.RECENT}>Recently Updated</option>
                <option value={SortOption.NAME_ASC}>Name: A to Z</option>
                <option value={SortOption.NAME_DESC}>Name: Z to A</option>
                <option value={SortOption.PRICE_LOW}>Price: Low to High</option>
                <option value={SortOption.PRICE_HIGH}>Price: High to Low</option>
              </select>
            </div>

            <PWAInstallButton />

            <button
              type="button"
              onClick={toggleTheme}
              className="clay-puck-white hidden md:inline-flex min-h-[48px] px-4 rounded-full text-slate-700 dark:text-slate-200 items-center gap-2 text-sm font-semibold cursor-pointer whitespace-nowrap"
              aria-label="Toggle theme"
            >
              {theme === 'light' ? <Moon className="w-4 h-4 text-[#2563EB]" /> : <Sun className="w-4 h-4 text-amber-400" />}
              <span>{theme === 'light' ? 'Dark' : 'Light'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Horizontal Category Navigation Strip */}
      <section
        aria-label="Store categories"
        className="clay-card rounded-3xl p-3 sm:px-4"
      >
        <div className="flex items-stretch gap-2.5 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => setSelectedCategoryId('all')}
            className={`min-w-[86px] sm:min-w-[98px] min-h-[44px] px-3 py-2.5 rounded-2xl flex flex-col items-center justify-center gap-1.5 transition-all shrink-0 cursor-pointer ${
              selectedCategoryId === 'all'
                ? 'btn-flow-water'
                : 'clay-inset text-slate-700 dark:text-slate-200 hover:scale-[1.02]'
            }`}
          >
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center ${
                selectedCategoryId === 'all'
                  ? 'bg-white/20 text-white'
                  : 'clay-puck-white text-[#2563EB] dark:text-sky-400'
              }`}
            >
              <LayoutGrid className="w-5 h-5" />
            </div>
            <span className="text-xs font-semibold whitespace-nowrap">All Items</span>
          </button>

          {categories.map((cat) => {
            const active = selectedCategoryId === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategoryId(cat.id)}
                className={`min-w-[88px] sm:min-w-[100px] min-h-[44px] px-3 py-2 rounded-2xl flex flex-col items-center justify-center gap-1.5 transition-all shrink-0 cursor-pointer ${
                  active
                    ? 'btn-flow-water'
                    : 'clay-inset text-slate-700 dark:text-slate-200 hover:scale-[1.02]'
                }`}
              >
                {cat.imageUrl ? (
                  <img
                    src={cat.imageUrl}
                    alt={cat.name}
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded-full object-cover border-2 border-white/80 shadow-sm"
                  />
                ) : (
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'clay-puck-white text-[#2563EB] dark:text-sky-400'
                    }`}
                  >
                    <CategoryIcon name={cat.iconName} className="w-5 h-5" />
                  </div>
                )}
                <span className="text-xs font-semibold whitespace-nowrap max-w-[92px] truncate">
                  {cat.name}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Catalog Heading & Count */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-baseline gap-2.5">
          <h1 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
            {activeCategoryName}
          </h1>
          <span className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium tabular-nums">
            {filteredProducts.length} {filteredProducts.length === 1 ? 'item' : 'items'}
          </span>
        </div>

        {selectedCategoryId !== 'all' && (
          <button
            type="button"
            onClick={() => setSelectedCategoryId('all')}
            className="text-xs sm:text-sm font-semibold text-[#2874F0] dark:text-sky-400 hover:underline cursor-pointer"
          >
            Show all
          </button>
        )}
      </div>

      {/* Loading / Empty / Product Grid */}
      {dataLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="bg-white/80 dark:bg-slate-900/80 border border-sky-100 dark:border-slate-800 rounded-2xl p-3 space-y-3 animate-pulse"
            >
              <div className="aspect-[4/3] rounded-xl bg-sky-100/70 dark:bg-slate-800" />
              <div className="h-5 bg-sky-100/70 dark:bg-slate-800 rounded w-3/4" />
              <div className="h-7 bg-sky-100/70 dark:bg-slate-800 rounded w-1/2" />
              <div className="h-4 bg-sky-50 dark:bg-slate-800/70 rounded w-2/3" />
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border border-sky-200/70 dark:border-sky-800/40 rounded-3xl p-8 sm:p-12 text-center max-w-xl mx-auto">
          <Sparkles className="w-10 h-10 text-[#2874F0] mx-auto mb-3" />
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Store Catalog is Empty
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5 mb-5">
            {isAdmin
              ? 'Load starter grocery categories and sample items or add products from Admin Settings.'
              : 'Ask your store admin to add products to the catalog.'}
          </p>
          {isAdmin && (
            <button
              type="button"
              disabled={seeding}
              onClick={triggerSeedStore}
              className="btn-flow-water min-h-[46px] px-6 py-2.5 rounded-xl font-semibold text-sm cursor-pointer disabled:opacity-60"
            >
              {seeding ? 'Setting up Store...' : 'Load Starter Store Items'}
            </button>
          )}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border border-sky-200/70 dark:border-sky-800/40 rounded-2xl p-10 text-center">
          <p className="font-display text-lg font-bold text-slate-800 dark:text-slate-100">
            No matching products found
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Try clearing your search or selecting another category.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategoryId('all');
            }}
            className="btn-flow-water mt-4 min-h-[44px] px-5 py-2 rounded-xl text-sm font-semibold cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
          {filteredProducts.map((product, index) => {
            const catIcon = categories.find((c) => c.id === product.categoryId)?.iconName;
            return (
              <motion.article
                key={product.id}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.22,
                  delay: Math.min(index * 0.025, 0.2),
                  ease: [0.16, 1, 0.3, 1],
                }}
                onClick={() => setSelectedProduct(product)}
                className="group clay-card rounded-3xl overflow-hidden flex flex-col hover:-translate-y-1 transition-all duration-200 cursor-pointer"
              >
                {/* Sculpted Product Photo */}
                <div className="p-2.5 pb-0">
                  <div className="relative aspect-[4/3] rounded-2xl overflow-hidden clay-inset">
                    <ProductImage
                      src={product.imageUrl}
                      alt={product.name}
                      iconName={catIcon}
                      className={`w-full h-full ${product.inStock === false ? 'opacity-60 grayscale-[35%]' : ''}`}
                      imgClassName="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
                    />
                  </div>
                </div>

                {/* Card Content */}
                <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between gap-2.5">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] sm:text-xs font-semibold text-[#2874F0] dark:text-sky-400 truncate">
                        {product.categoryName}
                      </p>
                      {product.inStock === false && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 dark:text-rose-400 shrink-0">
                          <PackageX className="w-3.5 h-3.5" />
                          Out of Stock
                        </span>
                      )}
                    </div>
                    <h2 className="font-display text-base sm:text-xl font-extrabold text-slate-900 dark:text-white leading-snug line-clamp-2">
                      {product.name}
                    </h2>
                  </div>

                  <div className="space-y-2">
                    {/* Prominent Price + Measurement Unit */}
                    <div className="flex items-baseline gap-1 flex-wrap">
                      <span className="font-mono-num text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                        {formatINR(product.currentPrice)}
                      </span>
                      <span className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400">
                        / {product.unitLabel}
                      </span>
                    </div>

                    {/* Price Change Indicator */}
                    {product.priceChange > 0 ? (
                      <p className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                        <span>Increased by {formatINR(product.priceChange)}</span>
                      </p>
                    ) : product.priceChange < 0 ? (
                      <p className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 dark:text-rose-400">
                        <ArrowDownRight className="w-3.5 h-3.5 shrink-0" />
                        <span>Decreased by {formatINR(Math.abs(product.priceChange))}</span>
                      </p>
                    ) : (
                      <p className="text-xs text-slate-400 dark:text-slate-500">
                        No recent change
                      </p>
                    )}

                    {/* Last Updated Date & Time */}
                    <div className="pt-2 border-t border-sky-100/80 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1 truncate">
                        <Clock className="w-3 h-3 shrink-0" />
                        <span className="truncate">
                          {product.dateUpdatedIndian} · {product.timeUpdatedIndian}
                        </span>
                      </span>
                      <span className="w-7 h-7 rounded-full clay-puck-blue flex items-center justify-center shrink-0">
                        <Calculator className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      {/* Product Detail & Smart Weight/Quantity Calculator Modal */}
      <ProductCalculatorModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
      />
    </div>
  );
};
