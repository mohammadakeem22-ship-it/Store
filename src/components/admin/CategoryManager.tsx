import React, { useMemo, useState } from 'react';
import { AlertTriangle, ArrowLeft, Check, Edit3, FolderPlus, Plus, Trash2, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import {
  createCategory,
  deleteCategoryWithReassignment,
  updateCategory,
} from '../../services/storeService';
import { MAX_CATEGORY_NAME_LENGTH, type StoreCategory } from '../../types/store';
import { CATEGORY_ICON_OPTIONS, CategoryIcon } from '../CategoryIcon';
import { ImagePickerCameraModal } from '../ImagePickerCameraModal';

interface CategoryManagerProps {
  onBack: () => void;
}

export const CategoryManager: React.FC<CategoryManagerProps> = ({ onBack }) => {
  const { user, categories, products, pushToast } = useStore();

  const [editingCat, setEditingCat] = useState<StoreCategory | null>(null);
  const [name, setName] = useState('');
  const [iconName, setIconName] = useState('Package');
  const [imageUrl, setImageUrl] = useState('');
  const [saving, setSaving] = useState(false);

  // Reassignment modal when deleting a category
  const [deletingCat, setDeletingCat] = useState<StoreCategory | null>(null);
  const [reassignTargetId, setReassignTargetId] = useState('');
  const [deleting, setDeleting] = useState(false);

  const productCountByCat = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of products) {
      map.set(p.categoryId, (map.get(p.categoryId) ?? 0) + 1);
    }
    return map;
  }, [products]);

  const startNew = () => {
    setEditingCat(null);
    setName('');
    setIconName('Package');
    setImageUrl('');
  };

  const startEdit = (cat: StoreCategory) => {
    setEditingCat(cat);
    setName(cat.name);
    setIconName(cat.iconName);
    setImageUrl(cat.imageUrl);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || saving) return;
    if (!name.trim()) {
      pushToast({ title: 'Enter a category name', tone: 'warning' });
      return;
    }

    setSaving(true);
    try {
      if (editingCat) {
        const related = products.filter((p) => p.categoryId === editingCat.id);
        await updateCategory(editingCat, { name, iconName, imageUrl }, related, user);
        pushToast({ title: `Updated category "${name.trim()}"`, tone: 'success' });
        startNew();
      } else {
        await createCategory(
          {
            name,
            iconName,
            imageUrl,
            sortOrder: categories.length + 1,
          },
          user
        );
        pushToast({ title: `Added category "${name.trim()}"`, tone: 'success' });
        startNew();
      }
    } catch (err) {
      pushToast({
        title: 'Failed to save category',
        detail: err instanceof Error ? err.message : undefined,
        tone: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const openDeleteModal = (cat: StoreCategory) => {
    setDeletingCat(cat);
    const otherCats = categories.filter((c) => c.id !== cat.id);
    setReassignTargetId(otherCats[0]?.id ?? '');
  };

  const confirmDelete = async () => {
    if (!user || !deletingCat || deleting) return;
    const affected = products.filter((p) => p.categoryId === deletingCat.id);
    const targetCat = categories.find((c) => c.id === reassignTargetId) ?? null;

    if (affected.length > 0 && !targetCat) {
      pushToast({
        title: 'Cannot delete category',
        detail: 'Create another category first so products can be reassigned safely.',
        tone: 'warning',
      });
      return;
    }

    setDeleting(true);
    try {
      await deleteCategoryWithReassignment(deletingCat.id, targetCat, affected, user);
      pushToast({
        title: `Deleted "${deletingCat.name}"`,
        detail:
          affected.length > 0 && targetCat
            ? `${affected.length} products moved to ${targetCat.name}.`
            : undefined,
        tone: 'success',
      });
      if (editingCat?.id === deletingCat.id) {
        startNew();
      }
      setDeletingCat(null);
    } catch (err) {
      pushToast({
        title: 'Delete failed',
        detail: err instanceof Error ? err.message : undefined,
        tone: 'error',
      });
    } finally {
      setDeleting(false);
    }
  };

  const otherCategories = deletingCat
    ? categories.filter((c) => c.id !== deletingCat.id)
    : [];
  const affectedCount = deletingCat ? productCountByCat.get(deletingCat.id) ?? 0 : 0;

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
          Option 1 · Categories
        </h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Add / Edit Category Form */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-5 bg-white/88 dark:bg-slate-900/82 backdrop-blur-md border border-sky-200/70 dark:border-sky-800/40 rounded-2xl p-5 space-y-4 shadow-xs"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FolderPlus className="w-5 h-5 text-[#2874F0]" />
              <span>{editingCat ? 'Edit Category' : 'Add New Category'}</span>
            </h3>
            {editingCat && (
              <button
                type="button"
                onClick={startNew}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
              >
                Cancel edit
              </button>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-slate-700 dark:text-slate-200 block">
              Category Name *
            </label>
            <input
              type="text"
              required
              maxLength={MAX_CATEGORY_NAME_LENGTH}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Rice, Oil, Snacks, Vegetables"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2874F0]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-slate-700 dark:text-slate-200 block">
              Category Icon
            </label>
            <div className="grid grid-cols-7 gap-2">
              {CATEGORY_ICON_OPTIONS.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  title={opt.label}
                  onClick={() => setIconName(opt.key)}
                  className={`min-h-[42px] rounded-xl flex items-center justify-center border transition-colors cursor-pointer ${
                    iconName === opt.key
                      ? 'bg-[#2874F0] text-white border-[#2874F0]'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  <CategoryIcon name={opt.key} className="w-4 h-4" />
                </button>
              ))}
            </div>
          </div>

          <ImagePickerCameraModal
            imageUrl={imageUrl}
            onChange={setImageUrl}
            folder="categories"
            label="Category Photo (Optional)"
          />

          <button
            type="submit"
            disabled={saving}
            className="btn-flow-water w-full min-h-[48px] rounded-xl font-semibold text-sm inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            {editingCat ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>{saving ? 'Saving...' : editingCat ? 'Save Category Changes' : 'Add Category'}</span>
          </button>
        </form>

        {/* All Categories List */}
        <div className="lg:col-span-7 bg-white/88 dark:bg-slate-900/82 backdrop-blur-md border border-sky-200/70 dark:border-sky-800/40 rounded-2xl p-5 space-y-4 shadow-xs">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              All Categories ({categories.length})
            </h3>
          </div>

          {categories.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No categories created yet. Add your first category on the left.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {categories.map((cat) => {
                const count = productCountByCat.get(cat.id) ?? 0;
                return (
                  <div
                    key={cat.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {cat.imageUrl ? (
                        <img
                          src={cat.imageUrl}
                          alt={cat.name}
                          referrerPolicy="no-referrer"
                          className="w-11 h-11 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-[#2874F0] dark:text-blue-400 flex items-center justify-center shrink-0">
                          <CategoryIcon name={cat.iconName} className="w-5 h-5" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-semibold text-sm sm:text-base text-slate-900 dark:text-white truncate">
                          {cat.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {count} {count === 1 ? 'product' : 'products'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEdit(cat)}
                        className="min-h-[40px] px-3 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => openDeleteModal(cat)}
                        className="min-h-[40px] min-w-[40px] rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center hover:bg-rose-100 dark:hover:bg-rose-900/50 cursor-pointer"
                        aria-label={`Delete ${cat.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Delete & Reassign Confirmation Modal */}
      {deletingCat && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setDeletingCat(null)}
        >
          <div
            className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    Delete "{deletingCat.name}"?
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Products inside this category will not be deleted.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDeletingCat(null)}
                className="min-h-[36px] min-w-[36px] rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {affectedCount > 0 ? (
              <div className="space-y-2.5">
                <p className="text-sm text-slate-700 dark:text-slate-300">
                  <strong>{affectedCount}</strong> {affectedCount === 1 ? 'product belongs' : 'products belong'} to{' '}
                  <strong>{deletingCat.name}</strong>. Choose which category to move them to:
                </p>

                {otherCategories.length === 0 ? (
                  <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                    Create at least one other category before deleting this one.
                  </p>
                ) : (
                  <select
                    value={reassignTargetId}
                    onChange={(e) => setReassignTargetId(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
                  >
                    {otherCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        Move to: {c.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            ) : (
              <p className="text-sm text-slate-600 dark:text-slate-300">
                This category has 0 products. Confirm to delete it permanently.
              </p>
            )}

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingCat(null)}
                className="flex-1 min-h-[44px] rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-semibold text-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting || (affectedCount > 0 && otherCategories.length === 0)}
                onClick={confirmDelete}
                className="btn-flow-rose flex-1 min-h-[44px] rounded-xl font-semibold text-sm disabled:opacity-50 cursor-pointer"
              >
                {deleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
