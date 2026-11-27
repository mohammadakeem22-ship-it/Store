import React, { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowUpRight,
  Check,
  IndianRupee,
  Lock,
  Search,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { updateProductPriceOnly } from '../../services/storeService';
import { type StoreProduct } from '../../types/store';
import { formatINR, roundCurrency } from '../../utils/formatters';
import { ProductImage } from '../ProductImage';

interface PriceChangerProps {
  onBack: () => void;
}

export const PriceChanger: React.FC<PriceChangerProps> = ({ onBack }) => {
  const { user, products, pushToast } = useStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<StoreProduct | null>(null);
  const [newPriceStr, setNewPriceStr] = useState('');
  const [saving, setSaving] = useState(false);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) => p.nameLower.includes(q) || p.categoryName.toLowerCase().includes(q)
    );
  }, [products, searchQuery]);

  const activeProduct = useMemo(() => {
    if (!selectedProduct) return null;
    return products.find((p) => p.id === selectedProduct.id) ?? selectedProduct;
  }, [products, selectedProduct]);

  const selectProduct = (product: StoreProduct) => {
    setSelectedProduct(product);
    setNewPriceStr(String(product.currentPrice));
  };

  const parsedNewPrice = Number(newPriceStr);
  const isValidNewPrice = Number.isFinite(parsedNewPrice) && parsedNewPrice > 0;
  const priceDiff =
    activeProduct && isValidNewPrice
      ? roundCurrency(parsedNewPrice - activeProduct.currentPrice)
      : 0;

  const handleSavePrice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !activeProduct || saving) return;

    if (!isValidNewPrice) {
      pushToast({ title: 'Enter a valid price greater than ₹0', tone: 'warning' });
      return;
    }

    if (Math.abs(priceDiff) < 0.001) {
      pushToast({ title: 'Enter a different price to update', tone: 'warning' });
      return;
    }

    setSaving(true);
    try {
      const result = await updateProductPriceOnly(activeProduct, parsedNewPrice, user);
      const direction = result.difference > 0 ? 'increased' : 'decreased';
      pushToast({
        title: `Price updated for ${activeProduct.name}`,
        detail: `Price ${direction} by ${formatINR(Math.abs(result.difference))} → ${formatINR(
          result.newPrice
        )} / ${activeProduct.unitLabel}`,
        tone: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Could not update price',
        detail: err instanceof Error ? err.message : undefined,
        tone: 'error',
      });
    } finally {
      setSaving(false);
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
          Option 3 · Change Price
        </h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Search & Select Product */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search product to update price..."
              className="w-full min-h-[44px] pl-10 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2874F0]"
            />
          </div>

          <div className="max-h-[420px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {filteredProducts.map((product) => {
              const selected = activeProduct?.id === product.id;
              return (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => selectProduct(product)}
                  className={`w-full min-h-[60px] py-2.5 px-3 flex items-center gap-3 text-left rounded-xl transition-colors cursor-pointer ${
                    selected
                      ? 'bg-blue-50 dark:bg-blue-950/50'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <ProductImage
                    src={product.imageUrl}
                    alt={product.name}
                    className="w-11 h-11 rounded-xl shrink-0 border border-slate-200 dark:border-slate-700"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-sm text-slate-900 dark:text-white truncate">
                      {product.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {product.categoryName}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono-num font-bold text-sm text-slate-900 dark:text-white">
                      {formatINR(product.currentPrice)}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      / {product.unitLabel}
                    </p>
                  </div>
                </button>
              );
            })}
            {filteredProducts.length === 0 && (
              <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                No matching products found.
              </p>
            )}
          </div>
        </div>

        {/* Dedicated Price Update Panel */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6">
          {!activeProduct ? (
            <div className="py-12 text-center space-y-2">
              <IndianRupee className="w-10 h-10 text-slate-400 mx-auto" />
              <p className="font-display text-lg font-bold text-slate-800 dark:text-slate-100">
                Select a Product
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Choose any item on the left to update its price and record the change in history.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSavePrice} className="space-y-5">
              <div className="flex items-center gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
                <ProductImage
                  src={activeProduct.imageUrl}
                  alt={activeProduct.name}
                  className="w-20 h-20 rounded-2xl shrink-0 border border-slate-200 dark:border-slate-700"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-[#2874F0] dark:text-blue-400">
                    {activeProduct.categoryName}
                  </p>
                  <h3 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white truncate">
                    {activeProduct.name}
                  </h3>
                  <div className="mt-1 flex items-center gap-2 flex-wrap">
                    <span className="text-xs text-slate-500 dark:text-slate-400">Current price:</span>
                    <span className="font-mono-num text-lg font-extrabold text-slate-900 dark:text-white">
                      {formatINR(activeProduct.currentPrice)} / {activeProduct.unitLabel}
                    </span>
                  </div>
                </div>
              </div>

              {/* Unit Lock Notice */}
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-300">
                <Lock className="w-4 h-4 text-slate-500 shrink-0" />
                <span>
                  Measurement unit is locked to <strong>Per {activeProduct.unitLabel}</strong> so it can never be changed accidentally.
                </span>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-200 block">
                  Enter New Price (₹ / {activeProduct.unitLabel})
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 font-mono-num text-xl font-bold text-slate-400">
                    ₹
                  </span>
                  <input
                    type="number"
                    required
                    min="0.01"
                    step="any"
                    inputMode="decimal"
                    value={newPriceStr}
                    onChange={(e) => setNewPriceStr(e.target.value)}
                    className="w-full min-h-[54px] pl-10 pr-24 font-mono-num text-2xl font-extrabold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2874F0]"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-500 dark:text-slate-400">
                    / {activeProduct.unitLabel}
                  </span>
                </div>
              </div>

              {/* Automatic Price Difference Preview */}
              {isValidNewPrice && (
                <div
                  className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${
                    priceDiff > 0
                      ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/60'
                      : priceDiff < 0
                      ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/60'
                      : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <div>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Old: {formatINR(activeProduct.currentPrice)}/{activeProduct.unitLabel} → New:{' '}
                      {formatINR(parsedNewPrice)}/{activeProduct.unitLabel}
                    </p>
                    <p
                      className={`mt-0.5 text-sm sm:text-base font-bold inline-flex items-center gap-1.5 ${
                        priceDiff > 0
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : priceDiff < 0
                          ? 'text-rose-700 dark:text-rose-400'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {priceDiff > 0 && <ArrowUpRight className="w-4 h-4" />}
                      {priceDiff < 0 && <ArrowDownRight className="w-4 h-4" />}
                      <span>
                        {priceDiff > 0
                          ? `Price increased by ${formatINR(priceDiff)}`
                          : priceDiff < 0
                          ? `Price decreased by ${formatINR(Math.abs(priceDiff))}`
                          : 'Same as current price'}
                      </span>
                    </p>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={saving || !isValidNewPrice || Math.abs(priceDiff) < 0.001}
                className="btn-flow-water w-full min-h-[50px] rounded-xl font-semibold text-base inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                <Check className="w-5 h-5" />
                <span>{saving ? 'Updating Price...' : 'Save New Price'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
