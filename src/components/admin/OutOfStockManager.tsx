import React, { useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, PackageCheck, PackageX, Search } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { updateProductStockStatus } from '../../services/storeService';
import { type StoreProduct } from '../../types/store';
import { formatINR } from '../../utils/formatters';
import { ProductImage } from '../ProductImage';

interface OutOfStockManagerProps {
  onBack: () => void;
}

export const OutOfStockManager: React.FC<OutOfStockManagerProps> = ({ onBack }) => {
  const { user, products, pushToast } = useStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [stockFilter, setStockFilter] = useState<'all' | 'out' | 'in'>('all');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const outOfStockCount = useMemo(
    () => products.filter((p) => p.inStock === false).length,
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const isInStock = p.inStock !== false;
      if (stockFilter === 'out' && isInStock) return false;
      if (stockFilter === 'in' && !isInStock) return false;
      if (q && !p.nameLower.includes(q) && !p.categoryName.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [products, searchQuery, stockFilter]);

  const handleToggleStock = async (product: StoreProduct) => {
    if (!user || updatingId) return;
    const nextInStock = product.inStock === false;
    setUpdatingId(product.id);
    try {
      await updateProductStockStatus(product.id, nextInStock, user);
      pushToast({
        title: `${product.name} marked ${nextInStock ? 'In Stock' : 'Out of Stock'}`,
        tone: nextInStock ? 'success' : 'warning',
      });
    } catch (err) {
      pushToast({
        title: 'Could not update stock status',
        detail: err instanceof Error ? err.message : undefined,
        tone: 'error',
      });
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Settings
        </button>
        <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
          Out of Stock Manager
        </h2>
      </div>

      {/* Search + Filter Tabs */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search items to mark In Stock or Out of Stock..."
            className="w-full min-h-[44px] pl-10 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2874F0]"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setStockFilter('all')}
            className={`min-h-[40px] px-3.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              stockFilter === 'all'
                ? 'bg-[#2874F0] text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            All ({products.length})
          </button>
          <button
            type="button"
            onClick={() => setStockFilter('out')}
            className={`min-h-[40px] px-3.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              stockFilter === 'out'
                ? 'bg-rose-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            Out of Stock ({outOfStockCount})
          </button>
          <button
            type="button"
            onClick={() => setStockFilter('in')}
            className={`min-h-[40px] px-3.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              stockFilter === 'in'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            In Stock ({products.length - outOfStockCount})
          </button>
        </div>
      </div>

      {/* Product Stock List */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        {filteredProducts.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No items match your filter.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredProducts.map((product) => {
              const isInStock = product.inStock !== false;
              const busy = updatingId === product.id;

              return (
                <div
                  key={product.id}
                  className="p-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <ProductImage
                      src={product.imageUrl}
                      alt={product.name}
                      className={`w-12 h-12 rounded-xl shrink-0 border border-slate-200 dark:border-slate-700 ${
                        !isInStock ? 'opacity-60 grayscale-[35%]' : ''
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-bold text-sm sm:text-base text-slate-900 dark:text-white truncate">
                          {product.name}
                        </p>
                        {isInStock ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            In Stock
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 dark:text-rose-400">
                            <PackageX className="w-3.5 h-3.5" />
                            Out of Stock
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {product.categoryName} ·{' '}
                        <span className="font-mono-num font-semibold text-slate-700 dark:text-slate-300">
                          {formatINR(product.currentPrice)} / {product.unitLabel}
                        </span>
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleToggleStock(product)}
                    className={`min-h-[44px] px-4 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 disabled:opacity-50 cursor-pointer ${
                      isInStock ? 'btn-flow-amber' : 'btn-flow-emerald'
                    }`}
                  >
                    {isInStock ? (
                      <>
                        <PackageX className="w-4 h-4" />
                        <span>{busy ? 'Updating...' : 'Mark Out of Stock'}</span>
                      </>
                    ) : (
                      <>
                        <PackageCheck className="w-4 h-4" />
                        <span>{busy ? 'Updating...' : 'Mark In Stock'}</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
