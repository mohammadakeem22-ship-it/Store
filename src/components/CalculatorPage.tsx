import React, { useMemo, useState } from 'react';
import { Calculator, Search } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../utils/formatters';
import { ProductImage } from './ProductImage';
import { SmartCalculatorPanel } from './SmartCalculatorPanel';

export const CalculatorPage: React.FC = () => {
  const { products } = useStore();
  const [queryText, setQueryText] = useState('');
  const [selectedProductId, setSelectedProductId] = useState<string>('');

  const filteredProducts = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) => p.nameLower.includes(q) || p.categoryName.toLowerCase().includes(q)
    );
  }, [products, queryText]);

  const activeProduct = useMemo(() => {
    if (selectedProductId) {
      const found = products.find((p) => p.id === selectedProductId);
      if (found) return found;
    }
    return filteredProducts[0] ?? products[0] ?? null;
  }, [products, filteredProducts, selectedProductId]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
          Smart Price & Weight Calculator
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Select any store product to calculate exact prices by grams, kilograms, litres, or packet quantity.
        </p>
      </div>

      {products.length === 0 ? (
        <div className="p-10 rounded-3xl bg-white/88 dark:bg-slate-900/82 backdrop-blur-md border border-sky-200/70 dark:border-sky-800/40 text-center">
          <Calculator className="w-10 h-10 text-slate-400 mx-auto mb-3" />
          <p className="font-semibold text-slate-700 dark:text-slate-200">No products available yet</p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Add products in Admin Settings to start calculating customer totals.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Product Picker */}
          <div className="lg:col-span-5 clay-card rounded-3xl p-4 space-y-3">
            <div className="clay-inset rounded-full p-1.5 pr-3 flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full clay-puck-blue flex items-center justify-center shrink-0">
                <Search className="w-4 h-4" />
              </div>
              <input
                type="text"
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                placeholder="Search product for calculator..."
                className="w-full min-h-[38px] bg-transparent text-sm text-slate-900 dark:text-white focus:outline-none"
              />
            </div>

            <div className="max-h-[380px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {filteredProducts.map((product) => {
                const isSelected = activeProduct?.id === product.id;
                return (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => setSelectedProductId(product.id)}
                    className={`w-full min-h-[56px] py-2.5 px-3 flex items-center gap-3 text-left transition-colors rounded-xl cursor-pointer ${
                      isSelected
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
                      <p className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                        {product.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {product.categoryName}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono-num text-sm font-bold text-slate-900 dark:text-white">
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
                <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                  No matching items found.
                </p>
              )}
            </div>
          </div>

          {/* Active Calculator */}
          <div className="lg:col-span-7 clay-card rounded-3xl p-5 sm:p-6">
            {activeProduct && (
              <div className="space-y-5">
                <div className="flex items-center gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <ProductImage
                    src={activeProduct.imageUrl}
                    alt={activeProduct.name}
                    className="w-16 h-16 rounded-2xl shrink-0 border border-slate-200 dark:border-slate-700"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {activeProduct.categoryName}
                    </p>
                    <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white truncate">
                      {activeProduct.name}
                    </h2>
                    <p className="font-mono-num text-lg font-bold text-[#2874F0] dark:text-blue-400 mt-0.5">
                      {formatINR(activeProduct.currentPrice)}{' '}
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        / {activeProduct.unitLabel}
                      </span>
                    </p>
                  </div>
                </div>

                <SmartCalculatorPanel product={activeProduct} />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
