import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Edit3,
  PackagePlus,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import {
  createProduct,
  deleteProduct,
  updateProductDetails,
} from '../../services/storeService';
import {
  MAX_DESCRIPTION_LENGTH,
  MAX_NAME_LENGTH,
  MAX_UNIT_LABEL_LENGTH,
  MEASUREMENT_OPTIONS,
  MeasurementType,
  type StoreProduct,
} from '../../types/store';
import { formatINR } from '../../utils/formatters';
import { ImagePickerCameraModal } from '../ImagePickerCameraModal';
import { ProductImage } from '../ProductImage';

interface ProductManagerProps {
  onBack: () => void;
}

export const ProductManager: React.FC<ProductManagerProps> = ({ onBack }) => {
  const { user, categories, products, pushToast } = useStore();

  const [editingProduct, setEditingProduct] = useState<StoreProduct | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState(() => categories[0]?.id ?? '');
  const [priceStr, setPriceStr] = useState('');
  const [measurementType, setMeasurementType] = useState<MeasurementType>(MeasurementType.PER_KG);
  const [customUnitLabel, setCustomUnitLabel] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [inStock, setInStock] = useState(true);
  const [saving, setSaving] = useState(false);

  const [searchList, setSearchList] = useState('');
  const [deletingProduct, setDeletingProduct] = useState<StoreProduct | null>(null);
  const [deleting, setDeleting] = useState(false);

  const activeCategoryId = categoryId || categories[0]?.id || '';

  const filteredProducts = useMemo(() => {
    const q = searchList.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) => p.nameLower.includes(q) || p.categoryName.toLowerCase().includes(q)
    );
  }, [products, searchList]);

  const resetForm = () => {
    setEditingProduct(null);
    setName('');
    setDescription('');
    setCategoryId(categories[0]?.id ?? '');
    setPriceStr('');
    setMeasurementType(MeasurementType.PER_KG);
    setCustomUnitLabel('');
    setImageUrl('');
    setInStock(true);
  };

  const startEdit = (product: StoreProduct) => {
    setEditingProduct(product);
    setName(product.name);
    setDescription(product.description);
    setCategoryId(product.categoryId);
    setPriceStr(String(product.currentPrice));
    setMeasurementType(product.measurementType);
    setCustomUnitLabel(product.measurementType === MeasurementType.CUSTOM ? product.unitLabel : '');
    setImageUrl(product.imageUrl);
    setInStock(product.inStock !== false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || saving) return;

    const selectedCategory = categories.find((c) => c.id === activeCategoryId);
    if (!selectedCategory) {
      pushToast({ title: 'Create a category first', tone: 'warning' });
      return;
    }

    const numericPrice = Number(priceStr);
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      pushToast({ title: 'Enter a valid price greater than ₹0', tone: 'warning' });
      return;
    }

    if (measurementType === MeasurementType.CUSTOM && !customUnitLabel.trim()) {
      pushToast({ title: 'Enter your custom measurement unit', tone: 'warning' });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name,
        description,
        categoryId: selectedCategory.id,
        categoryName: selectedCategory.name,
        currentPrice: numericPrice,
        measurementType,
        customUnitLabel,
        imageUrl,
        inStock,
      };

      if (editingProduct) {
        await updateProductDetails(editingProduct, payload, user);
        pushToast({ title: `Updated "${name.trim()}"`, tone: 'success' });
      } else {
        await createProduct(payload, user);
        pushToast({ title: `Added "${name.trim()}" to store`, tone: 'success' });
      }
      resetForm();
    } catch (err) {
      pushToast({
        title: 'Failed to save product',
        detail: err instanceof Error ? err.message : undefined,
        tone: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deletingProduct || deleting) return;
    setDeleting(true);
    try {
      await deleteProduct(deletingProduct.id);
      pushToast({ title: `Deleted "${deletingProduct.name}"`, tone: 'success' });
      if (editingProduct?.id === deletingProduct.id) {
        resetForm();
      }
      setDeletingProduct(null);
    } catch (err) {
      pushToast({
        title: 'Could not delete product',
        detail: err instanceof Error ? err.message : undefined,
        tone: 'error',
      });
    } finally {
      setDeleting(false);
    }
  };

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
          Option 2 · Products & Items
        </h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Add / Edit Product Form */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-6 bg-white/88 dark:bg-slate-900/82 backdrop-blur-md border border-sky-200/70 dark:border-sky-800/40 rounded-2xl p-5 space-y-4 shadow-xs"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <PackagePlus className="w-5 h-5 text-[#2874F0]" />
              <span>{editingProduct ? 'Edit Product Details' : 'Add New Product'}</span>
            </h3>
            {editingProduct && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
              >
                Cancel edit
              </button>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-slate-700 dark:text-slate-200 block">
              Product Name *
            </label>
            <input
              type="text"
              required
              maxLength={MAX_NAME_LENGTH}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Basmati Rice (auto-finds photos from Google)"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2874F0]"
            />
          </div>

          <ImagePickerCameraModal
            imageUrl={imageUrl}
            onChange={setImageUrl}
            folder="products"
            label="Product Photo (Find from Google · Gallery · Camera)"
            enableGoogleSearch
            itemName={name}
            categoryName={categories.find((c) => c.id === activeCategoryId)?.name ?? ''}
          />

          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-slate-700 dark:text-slate-200 block">
              Description (Optional)
            </label>
            <textarea
              rows={2}
              maxLength={MAX_DESCRIPTION_LENGTH}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brand, quality, or pack details..."
              className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2874F0]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-slate-700 dark:text-slate-200 block">
                Category *
              </label>
              <select
                required
                value={activeCategoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2874F0]"
              >
                {categories.length === 0 ? (
                  <option value="">No categories available</option>
                ) : (
                  categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-slate-700 dark:text-slate-200 block">
                Price (₹) *
              </label>
              <input
                type="number"
                required
                min="0.01"
                step="any"
                inputMode="decimal"
                value={priceStr}
                onChange={(e) => setPriceStr(e.target.value)}
                placeholder="e.g. 85"
                className="w-full min-h-[44px] px-3.5 font-mono-num font-bold rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2874F0]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-slate-700 dark:text-slate-200 block">
              Measurement Unit *
            </label>
            <select
              value={measurementType}
              onChange={(e) => setMeasurementType(e.target.value as MeasurementType)}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2874F0]"
            >
              {MEASUREMENT_OPTIONS.map((opt, idx) => (
                <option key={opt.type} value={opt.type}>
                  {idx + 1}. {opt.label}
                </option>
              ))}
            </select>
          </div>

          {measurementType === MeasurementType.CUSTOM && (
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-slate-700 dark:text-slate-200 block">
                Custom Measurement Unit Name *
              </label>
              <input
                type="text"
                required
                maxLength={MAX_UNIT_LABEL_LENGTH}
                value={customUnitLabel}
                onChange={(e) => setCustomUnitLabel(e.target.value)}
                placeholder="e.g. Tray, Bundle, 5KG Bag"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2874F0]"
              />
            </div>
          )}

          <label className="flex items-center gap-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={inStock}
              onChange={(e) => setInStock(e.target.checked)}
              className="w-4 h-4 rounded accent-[#2874F0]"
            />
            <span>Product is In Stock (uncheck to mark Out of Stock)</span>
          </label>

          <button
            type="submit"
            disabled={saving || categories.length === 0}
            className="btn-flow-water w-full min-h-[48px] rounded-xl font-semibold text-sm inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            {editingProduct ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>{saving ? 'Saving...' : editingProduct ? 'Save Product Changes' : 'Save Product'}</span>
          </button>
        </form>

        {/* Existing Products List */}
        <div className="lg:col-span-6 bg-white/88 dark:bg-slate-900/82 backdrop-blur-md border border-sky-200/70 dark:border-sky-800/40 rounded-2xl p-5 space-y-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              All Products ({products.length})
            </h3>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchList}
              onChange={(e) => setSearchList(e.target.value)}
              placeholder="Search items to edit or delete..."
              className="w-full min-h-[44px] pl-10 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2874F0]"
            />
          </div>

          <div className="max-h-[540px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {filteredProducts.map((product) => (
              <div
                key={product.id}
                className="py-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <ProductImage
                    src={product.imageUrl}
                    alt={product.name}
                    className="w-12 h-12 rounded-xl shrink-0 border border-slate-200 dark:border-slate-700"
                  />
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-slate-900 dark:text-white truncate">
                      {product.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {product.categoryName} ·{' '}
                      <span className="font-mono-num font-semibold text-slate-800 dark:text-slate-200">
                        {formatINR(product.currentPrice)} / {product.unitLabel}
                      </span>
                      {product.inStock === false && (
                        <span className="text-rose-600 dark:text-rose-400 font-semibold ml-1.5">
                          · Out of Stock
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEdit(product)}
                    className="min-h-[40px] px-3 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingProduct(product)}
                    className="min-h-[40px] min-w-[40px] rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center hover:bg-rose-100 dark:hover:bg-rose-900/50 cursor-pointer"
                    aria-label={`Delete ${product.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
            {filteredProducts.length === 0 && (
              <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                No products found.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Delete Product Confirmation Modal */}
      {deletingProduct && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setDeletingProduct(null)}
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
                  Delete Product?
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDeletingProduct(null)}
                className="min-h-[36px] min-w-[36px] rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Remove <strong>{deletingProduct.name}</strong> ({formatINR(deletingProduct.currentPrice)} /{' '}
              {deletingProduct.unitLabel}) from the store catalog?
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setDeletingProduct(null)}
                className="flex-1 min-h-[44px] rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-semibold text-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={confirmDelete}
                className="btn-flow-rose flex-1 min-h-[44px] rounded-xl font-semibold text-sm disabled:opacity-50 cursor-pointer"
              >
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
