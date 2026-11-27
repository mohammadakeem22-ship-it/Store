import React, { useMemo, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Calendar, History, Search, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../utils/formatters';

export const PriceHistoryPage: React.FC = () => {
  const { priceHistory, products } = useStore();
  const [selectedProductId, setSelectedProductId] = useState<string>('all');
  const [searchText, setSearchText] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  const filteredHistory = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return priceHistory.filter((entry) => {
      if (selectedProductId !== 'all' && entry.productId !== selectedProductId) {
        return false;
      }
      if (dateFilter && entry.isoDate !== dateFilter) {
        return false;
      }
      if (q && !entry.productName.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [priceHistory, selectedProductId, dateFilter, searchText]);

  const hasFilters = selectedProductId !== 'all' || dateFilter !== '' || searchText !== '';

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-5 sm:py-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Price Change History
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Audit log of every price update in Indian date format (DD/MM/YYYY · Asia/Kolkata).
          </p>
        </div>
        <span className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
          {filteredHistory.length} {filteredHistory.length === 1 ? 'record' : 'records'}
        </span>
      </div>

      {/* Filters */}
      <div className="clay-card rounded-3xl p-3.5 sm:p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search product name..."
            className="w-full min-h-[44px] pl-10 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2874F0]"
          />
        </div>

        <select
          value={selectedProductId}
          onChange={(e) => setSelectedProductId(e.target.value)}
          aria-label="Filter by product"
          className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2874F0]"
        >
          <option value="all">All Products</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>

        <div className="relative">
          <Calendar className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label="Filter by date"
            className="w-full min-h-[44px] pl-10 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2874F0]"
          />
        </div>

        <button
          type="button"
          disabled={!hasFilters}
          onClick={() => {
            setSelectedProductId('all');
            setDateFilter('');
            setSearchText('');
          }}
          className="btn-flow-glass min-h-[44px] px-4 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer"
        >
          <X className="w-4 h-4" />
          Clear Filters
        </button>
      </div>

      {/* Empty State */}
      {filteredHistory.length === 0 ? (
        <div className="bg-white/88 dark:bg-slate-900/82 backdrop-blur-md border border-sky-200/70 dark:border-sky-800/40 rounded-2xl p-10 text-center shadow-xs">
          <History className="w-10 h-10 text-slate-400 mx-auto mb-3" />
          <p className="font-display text-lg font-bold text-slate-800 dark:text-slate-100">
            No price changes recorded
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {hasFilters
              ? 'No entries match your active filters.'
              : 'Price changes saved by Admin will appear here with exact Indian dates and times.'}
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block clay-card rounded-3xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    <th className="py-3.5 px-5">Product Name</th>
                    <th className="py-3.5 px-4 text-right">Old Price</th>
                    <th className="py-3.5 px-4 text-right">New Price</th>
                    <th className="py-3.5 px-4">Change</th>
                    <th className="py-3.5 px-4">Date (DD/MM/YYYY)</th>
                    <th className="py-3.5 px-5">Time (IST)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {filteredHistory.map((entry) => (
                    <tr
                      key={entry.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3.5 px-5">
                        <span className="font-bold text-slate-900 dark:text-white">
                          {entry.productName}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400 ml-2">
                          / {entry.unitLabel}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-num text-slate-500 dark:text-slate-400">
                        {formatINR(entry.oldPrice)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-num font-bold text-slate-900 dark:text-white">
                        {formatINR(entry.newPrice)}
                      </td>
                      <td className="py-3.5 px-4">
                        {entry.difference > 0 ? (
                          <span className="inline-flex items-center gap-1 font-mono-num text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                            <ArrowUpRight className="w-3.5 h-3.5" />
                            +{formatINR(entry.difference)}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-mono-num text-xs font-semibold text-rose-600 dark:text-rose-400">
                            <ArrowDownRight className="w-3.5 h-3.5" />
                            -{formatINR(Math.abs(entry.difference))}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-mono-num text-slate-700 dark:text-slate-300">
                        {entry.dateIndian}
                      </td>
                      <td className="py-3.5 px-5 font-mono-num text-slate-600 dark:text-slate-400">
                        {entry.timeIndian}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-3">
            {filteredHistory.map((entry) => (
              <div
                key={entry.id}
                className="clay-card rounded-3xl p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
                      {entry.productName}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Unit: {entry.unitLabel}
                    </p>
                  </div>
                  {entry.difference > 0 ? (
                    <span className="inline-flex items-center gap-0.5 font-mono-num text-xs font-bold text-emerald-700 dark:text-emerald-400">
                      <ArrowUpRight className="w-3.5 h-3.5" />
                      +{formatINR(entry.difference)}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-0.5 font-mono-num text-xs font-bold text-rose-600 dark:text-rose-400">
                      <ArrowDownRight className="w-3.5 h-3.5" />
                      -{formatINR(Math.abs(entry.difference))}
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-sm">
                  <div>
                    <span className="text-xs text-slate-500 dark:text-slate-400">Old: </span>
                    <span className="font-mono-num text-slate-600 dark:text-slate-300">
                      {formatINR(entry.oldPrice)}
                    </span>
                    <span className="mx-2 text-slate-400">→</span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">New: </span>
                    <span className="font-mono-num font-bold text-slate-900 dark:text-white">
                      {formatINR(entry.newPrice)}
                    </span>
                  </div>
                </div>

                <div className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
                  {entry.dateIndian} · {entry.timeIndian} (IST)
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
