import React from 'react';
import { ArrowDownRight, ArrowUpRight, Clock, PackageX, X } from 'lucide-react';
import { type StoreProduct } from '../types/store';
import { formatINR } from '../utils/formatters';
import { ProductImage } from './ProductImage';
import { SmartCalculatorPanel } from './SmartCalculatorPanel';

interface ProductCalculatorModalProps {
  product: StoreProduct | null;
  onClose: () => void;
}

export const ProductCalculatorModal: React.FC<ProductCalculatorModalProps> = ({
  product,
  onClose,
}) => {
  if (!product) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto my-2.5" />

        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between sticky top-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md z-10">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {product.categoryName}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
            aria-label="Close product details"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          <div className="flex gap-4 items-start">
            <ProductImage
              src={product.imageUrl}
              alt={product.name}
              className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl shrink-0 border border-slate-200 dark:border-slate-700"
            />
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white leading-tight">
                {product.name}
              </h2>
              <div className="mt-1.5 flex items-baseline gap-1.5">
                <span className="font-mono-num text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                  {formatINR(product.currentPrice)}
                </span>
                <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                  / {product.unitLabel}
                </span>
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                  <Clock className="w-3.5 h-3.5" />
                  {product.dateUpdatedIndian} · {product.timeUpdatedIndian}
                </span>
                {product.priceChange > 0 && (
                  <span className="inline-flex items-center gap-0.5 font-semibold text-emerald-700 dark:text-emerald-400">
                    <ArrowUpRight className="w-3.5 h-3.5" />
                    Increased by {formatINR(product.priceChange)}
                  </span>
                )}
                {product.priceChange < 0 && (
                  <span className="inline-flex items-center gap-0.5 font-semibold text-rose-600 dark:text-rose-400">
                    <ArrowDownRight className="w-3.5 h-3.5" />
                    Decreased by {formatINR(Math.abs(product.priceChange))}
                  </span>
                )}
              </div>
            </div>
          </div>

          {product.inStock === false && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 flex items-center gap-2 text-xs sm:text-sm font-semibold text-rose-700 dark:text-rose-300">
              <PackageX className="w-4 h-4 shrink-0" />
              <span>Currently Out of Stock — inform customer before billing.</span>
            </div>
          )}

          {product.description && (
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-100 dark:border-slate-800 pt-3">
              {product.description}
            </p>
          )}

          <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
            <SmartCalculatorPanel product={product} />
          </div>
        </div>
      </div>
    </div>
  );
};
