import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckSquare,
  Search,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { deleteProduct, deleteProductsBulk } from '../../services/storeService';
import { type StoreProduct } from '../../types/store';
import { formatINR } from '../../utils/formatters';
import { ProductImage } from '../ProductImage';

interface DeleteItemsManagerProps {
  onBack: () => void;
}

export const DeleteItemsManager: React.FC<DeleteItemsManagerProps> = ({ onBack }) => {
  const { products, categories, pushToast } = useStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmSingle, setConfirmSingle] = useState<StoreProduct | null>(null);
  const [confirmBulkOpen, setConfirmBulkOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'all' && p.categoryId !== categoryFilter) return false;
      if (q && !p.nameLower.includes(q) && !p.categoryName.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [products, searchQuery, categoryFilter]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAllFiltered = () => {
    const filteredIds = filteredProducts.map((p) => p.id);
    const allSelected =
      filteredIds.length > 0 && filteredIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !filteredIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...filteredIds])));
    }
  };

  const handleSingleDelete = async () => {
    if (!confirmSingle || deleting) return;
    setDeleting(true);
    try {
      await deleteProduct(confirmSingle.id);
      setSelectedIds((prev) => prev.filter((id) => id !== confirmSingle.id));
      pushToast({ title: `Deleted "${confirmSingle.name}"`, tone: 'success' });
      setConfirmSingle(null);
    } catch (err) {
      pushToast({
        title: 'Could not delete item',
        detail: err instanceof Error ? err.message : undefined,
        tone: 'error',
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0 || deleting) return;
    setDeleting(true);
    try {
      const count = selectedIds.length;
      await deleteProductsBulk(selectedIds);
      setSelectedIds([]);
      setConfirmBulkOpen(false);
      pushToast({
        title: `Deleted ${count} ${count === 1 ? 'item' : 'items'}`,
        tone: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Bulk delete failed',
        detail: err instanceof Error ? err.message : undefined,
        tone: 'error',
      });
    } finally {
      setDeleting(false);
    }
  };

  const allFilteredSelected =
    filteredProducts.length > 0 &&
    filteredProducts.every((p) => selectedIds.includes(p.id));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="btn-flow-glass min-h-[44px] px-3.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Settings
        </button>
        <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
          Delete Items
        </h2>
      </div>

      {/* Search & Bulk Actions */}
      <div className="bg-white/88 dark:bg-slate-900/82 backdrop-blur-md border border-sky-200/70 dark:border-sky-800/40 rounded-2xl p-4 space-y-3 shadow-xs">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="relative sm:col-span-7">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search items to delete..."
              className="w-full min-h-[44px] pl-10 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2874F0]"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="sm:col-span-5 min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2874F0]"
          >
            <option value="all">All Categories ({products.length})</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={toggleSelectAllFiltered}
            disabled={filteredProducts.length === 0}
            className="min-h-[40px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-2 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-50 cursor-pointer"
          >
            {allFilteredSelected ? (
              <CheckSquare className="w-4 h-4 text-[#2874F0]" />
            ) : (
              <Square className="w-4 h-4" />
            )}
            <span>{allFilteredSelected ? 'Unselect All' : 'Select All Shown'}</span>
          </button>

          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={() => setConfirmBulkOpen(true)}
              className="btn-flow-rose min-h-[40px] px-4 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete Selected ({selectedIds.length})</span>
            </button>
          )}
        </div>
      </div>

      {/* Product List */}
      <div className="bg-white/88 dark:bg-slate-900/82 backdrop-blur-md border border-sky-200/70 dark:border-sky-800/40 rounded-2xl overflow-hidden shadow-xs">
        {filteredProducts.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No items match your filter.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredProducts.map((product) => {
              const checked = selectedIds.includes(product.id);
              return (
                <div
                  key={product.id}
                  className="p-3.5 sm:px-5 flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => toggleSelect(product.id)}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                      aria-label={`Select ${product.name}`}
                    >
                      {checked ? (
                        <CheckSquare className="w-5 h-5 text-[#2874F0]" />
                      ) : (
                        <Square className="w-5 h-5" />
                      )}
                    </button>

                    <ProductImage
                      src={product.imageUrl}
                      alt={product.name}
                      className="w-12 h-12 rounded-xl shrink-0 border border-slate-200 dark:border-slate-700"
                    />

                    <div className="min-w-0">
                      <p className="font-bold text-sm sm:text-base text-slate-900 dark:text-white truncate">
                        {product.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {product.categoryName} ·{' '}
                        <span className="font-mono-num font-semibold text-slate-700 dark:text-slate-300">
                          {formatINR(product.currentPrice)} / {product.unitLabel}
                        </span>
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setConfirmSingle(product)}
                    className="min-h-[42px] px-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Delete</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Single Delete Confirmation */}
      {confirmSingle && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setConfirmSingle(null)}
        >
          <div
            className="max-w-sm w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Delete Item?
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setConfirmSingle(null)}
                className="min-h-[36px] min-w-[36px] rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Permanently remove <strong>{confirmSingle.name}</strong> ({formatINR(confirmSingle.currentPrice)} /{' '}
              {confirmSingle.unitLabel}) from the store?
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmSingle(null)}
                className="flex-1 min-h-[44px] rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-semibold text-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleSingleDelete}
                className="btn-flow-rose flex-1 min-h-[44px] rounded-xl font-semibold text-sm disabled:opacity-50 cursor-pointer"
              >
                {deleting ? 'Deleting...' : 'Delete Item'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Delete Confirmation */}
      {confirmBulkOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setConfirmBulkOpen(false)}
        >
          <div
            className="max-w-sm w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Delete {selectedIds.length} Items?
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setConfirmBulkOpen(false)}
                className="min-h-[36px] min-w-[36px] rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              This will permanently remove <strong>{selectedIds.length}</strong> selected{' '}
              {selectedIds.length === 1 ? 'product' : 'products'} from the catalog across all devices.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmBulkOpen(false)}
                className="flex-1 min-h-[44px] rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-semibold text-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleBulkDelete}
                className="btn-flow-rose flex-1 min-h-[44px] rounded-xl font-semibold text-sm disabled:opacity-50 cursor-pointer"
              >
                {deleting ? 'Deleting...' : 'Delete All Selected'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
