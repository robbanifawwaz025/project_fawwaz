import React, { useEffect, useMemo, useState } from 'react';
import {
  CakeSlice,
  ChefHat,
  Clock,
  Cookie,
  Croissant,
  Edit3,
  Flame,
  ListChecks,
  Plus,
  Search,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import { CakeCategory, Recipe } from '../types/bakery';
import { formatDuration, getRecipeTotalMinutes } from '../utils/scheduling';
import { formatAmount } from '../utils/shopping';
import { CakeThumbnail } from './CakeThumbnail';

function CategoryIcon({ category }: { category: CakeCategory }) {
  if (category === 'Kue Kering') return <Cookie className="w-3.5 h-3.5 text-amber-700 shrink-0" />;
  if (category === 'Kue Bolu') return <CakeSlice className="w-3.5 h-3.5 text-rose-700 shrink-0" />;
  return <Croissant className="w-3.5 h-3.5 text-emerald-700 shrink-0" />;
}

interface RecipesViewProps {
  recipes: Recipe[];
  initialSelectedRecipeId?: string | null;
  onClearInitialSelected: () => void;
  onAddRecipe: (prefillName?: string) => void;
  onEditRecipe: (recipe: Recipe) => void;
  onDeleteRecipe: (recipeId: string) => void;
}

type CategoryFilter = 'Semua' | CakeCategory;

export function RecipesView({
  recipes,
  initialSelectedRecipeId,
  onClearInitialSelected,
  onAddRecipe,
  onEditRecipe,
  onDeleteRecipe,
}: RecipesViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('Semua');
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [portionCalcPcs, setPortionCalcPcs] = useState<number>(25);
  const [confirmDelete, setConfirmDelete] = useState<Recipe | null>(null);

  useEffect(() => {
    if (initialSelectedRecipeId) {
      const found = recipes.find((r) => r.id === initialSelectedRecipeId);
      if (found) {
        setSelectedRecipe(found);
        setPortionCalcPcs(found.yieldPcs);
      }
      onClearInitialSelected();
    }
  }, [initialSelectedRecipeId, recipes, onClearInitialSelected]);

  // Keep selectedRecipe synced if edited
  const activeDetailRecipe = useMemo(() => {
    if (!selectedRecipe) return null;
    return recipes.find((r) => r.id === selectedRecipe.id) ?? null;
  }, [selectedRecipe, recipes]);

  const filteredRecipes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return recipes.filter((recipe) => {
      if (categoryFilter !== 'Semua' && recipe.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        recipe.name.toLowerCase().includes(q) ||
        recipe.ingredients.some((i) => i.name.toLowerCase().includes(q))
      );
    });
  }, [recipes, searchQuery, categoryFilter]);

  const handleOpenDetail = (recipe: Recipe) => {
    setSelectedRecipe(recipe);
    setPortionCalcPcs(recipe.yieldPcs);
  };

  return (
    <div className="space-y-5">
      {/* Search & Category Filter (FR-06, NFR-02 instant search) */}
      <div className="bg-white border border-stone-200 rounded-xl p-4 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama kue atau bahan (mis. Pie Susu, Pastel)..."
              aria-label="Cari resep berdasarkan nama kue"
              className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg border border-stone-300 bg-white focus:outline-none focus:border-rose-700 focus:ring-2 focus:ring-rose-700/20"
            />
          </div>

          <button
            type="button"
            onClick={() => onAddRecipe()}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-rose-700 hover:bg-rose-800 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Resep</span>
          </button>
        </div>

        <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-lg w-full sm:w-fit overflow-x-auto">
          {(['Semua', 'Kue Basah', 'Kue Kering', 'Kue Bolu'] as CategoryFilter[]).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                categoryFilter === cat
                  ? 'bg-white text-rose-800 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Empty / Not Found State (UC-03 Alternative Flow 4a) */}
      {filteredRecipes.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-xl p-10 text-center">
          <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto mb-3">
            <ChefHat className="w-6 h-6" />
          </div>
          <p className="text-base font-semibold text-stone-900">
            Resep tidak ditemukan
          </p>
          <p className="text-sm text-stone-500 mt-1 max-w-md mx-auto">
            {searchQuery.trim()
              ? `Tidak ada resep yang cocok dengan kata kunci "${searchQuery.trim()}". Anda dapat menambahkannya sekarang ke buku resep digital.`
              : 'Belum ada resep pada kategori ini.'}
          </p>
          <button
            type="button"
            onClick={() => onAddRecipe(searchQuery.trim() || undefined)}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 bg-rose-700 hover:bg-rose-800 text-white text-sm font-medium rounded-lg cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>
              {searchQuery.trim() ? `Buat Resep "${searchQuery.trim()}"` : 'Tambah Resep Baru'}
            </span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredRecipes.map((recipe) => {
            const totalMin = getRecipeTotalMinutes(recipe);
            const focusStepsCount = recipe.steps.filter((s) => s.cannotMultitask).length;

            return (
              <article
                key={recipe.id}
                className="bg-white border border-stone-200 rounded-xl overflow-hidden flex flex-col justify-between hover:border-rose-300 transition-colors"
              >
                <div>
                  <CakeThumbnail
                    cakeName={recipe.name}
                    category={recipe.category}
                    className="w-full aspect-[4/3] border-b border-stone-100"
                  />
                  <div className="p-5 pb-0">
                    <div className="flex items-center gap-1.5 text-xs text-stone-500">
                      <CategoryIcon category={recipe.category} />
                      <span>{recipe.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{recipe.yieldPcs} pcs/resep</span>
                    </div>
                    <h3 className="text-base font-semibold text-stone-900 mt-1.5">
                      {recipe.name}
                    </h3>

                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-stone-600">
                      <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                        <Clock className="w-3.5 h-3.5 text-indigo-600" />
                        {formatDuration(totalMin)}
                      </span>
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <Utensils className="w-3.5 h-3.5 text-emerald-600" />
                        {recipe.ingredients.length} bahan
                      </span>
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <ListChecks className="w-3.5 h-3.5 text-rose-600" />
                        {recipe.steps.length} tahap
                      </span>
                    </div>

                    {focusStepsCount > 0 && (
                      <p className="mt-2.5 text-xs text-amber-800 flex items-center gap-1.5">
                        <Flame className="w-3.5 h-3.5 shrink-0 text-amber-600" />
                        <span>{focusStepsCount} tahap tidak dapat disambi</span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="mx-5 mb-4 mt-4 pt-3 border-t border-stone-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleOpenDetail(recipe)}
                    className="px-3.5 py-2 text-xs font-medium text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg transition-colors cursor-pointer"
                  >
                    Lihat Detail Resep
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onEditRecipe(recipe)}
                      aria-label={`Ubah resep ${recipe.name}`}
                      className="p-2 text-stone-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(recipe)}
                      aria-label={`Hapus resep ${recipe.name}`}
                      className="p-2 text-stone-500 hover:text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Detail Resep Modal (FR-07) */}
      {activeDetailRecipe && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="recipe-detail-title"
        >
          <div className="bg-white w-full sm:max-w-2xl rounded-t-xl sm:rounded-xl border border-stone-200 max-h-[92vh] flex flex-col">
            <div className="px-5 py-4 border-b border-stone-200 flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <CakeThumbnail
                  cakeName={activeDetailRecipe.name}
                  category={activeDetailRecipe.category}
                  className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl border border-stone-200"
                />
                <div className="min-w-0">
                  <p className="text-xs text-stone-500 flex items-center gap-1.5 flex-wrap">
                    <CategoryIcon category={activeDetailRecipe.category} />
                    <span>{activeDetailRecipe.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Total waktu{' '}
                      <span className="font-mono tabular-nums">
                        {formatDuration(getRecipeTotalMinutes(activeDetailRecipe))}
                      </span>
                    </span>
                  </p>
                  <h2 id="recipe-detail-title" className="text-lg font-semibold text-stone-900 mt-0.5 truncate">
                    {activeDetailRecipe.name}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRecipe(null)}
                aria-label="Tutup detail resep"
                className="p-2 text-stone-500 hover:text-stone-900 rounded-lg hover:bg-stone-100 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-6 overflow-y-auto">
              {activeDetailRecipe.notes && (
                <div className="p-3.5 rounded-lg bg-amber-50/70 border border-amber-200 text-sm text-stone-800">
                  <span className="font-semibold text-amber-900">Catatan Dapur: </span>
                  {activeDetailRecipe.notes}
                </div>
              )}

              {/* Portion Calculator + Ingredients */}
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold text-stone-900 flex items-center gap-2">
                    <Utensils className="w-4 h-4 text-emerald-700" />
                    <span>Daftar Bahan & Takaran</span>
                  </h3>
                  <div className="flex items-center gap-2 text-xs">
                    <label htmlFor="calc-pcs" className="text-stone-600">
                      Hitung untuk:
                    </label>
                    <input
                      id="calc-pcs"
                      type="number"
                      min={1}
                      value={portionCalcPcs}
                      onChange={(e) => setPortionCalcPcs(Math.max(1, Number(e.target.value) || 1))}
                      className="w-20 px-2.5 py-1.5 font-mono tabular-nums text-sm border border-stone-300 rounded-lg bg-white focus:outline-none focus:border-rose-700"
                    />
                    <span className="text-stone-600">pcs</span>
                    {portionCalcPcs !== activeDetailRecipe.yieldPcs && (
                      <button
                        type="button"
                        onClick={() => setPortionCalcPcs(activeDetailRecipe.yieldPcs)}
                        className="text-rose-700 hover:underline cursor-pointer ml-1"
                      >
                        Atur Ulang ({activeDetailRecipe.yieldPcs})
                      </button>
                    )}
                  </div>
                </div>

                <div className="border border-stone-200 rounded-lg divide-y divide-stone-100">
                  {activeDetailRecipe.ingredients.map((ing) => {
                    const scaled =
                      (ing.amount * portionCalcPcs) /
                      Math.max(1, activeDetailRecipe.yieldPcs);
                    return (
                      <div
                        key={ing.id}
                        className="px-4 py-2.5 flex items-center justify-between text-sm"
                      >
                        <span className="text-stone-800">{ing.name}</span>
                        <span className="font-mono tabular-nums font-medium text-stone-900">
                          {formatAmount(scaled)} {ing.unit}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Steps & Focus Indicators */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-stone-900 flex items-center gap-2">
                  <ListChecks className="w-4 h-4 text-rose-700" />
                  <span>Tahap Pembuatan & Estimasi Durasi</span>
                </h3>
                <ol className="space-y-2.5">
                  {[...activeDetailRecipe.steps]
                    .sort((a, b) => a.order - b.order)
                    .map((step, idx) => (
                      <li
                        key={step.id}
                        className={`p-3.5 rounded-lg border ${
                          step.cannotMultitask
                            ? 'border-amber-200 bg-amber-50/50'
                            : 'border-stone-200 bg-white'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-stone-900">
                            {idx + 1}. {step.title}
                          </span>
                          <div className="flex items-center gap-2 text-xs">
                            {step.cannotMultitask && (
                              <span className="inline-flex items-center gap-1 font-medium text-amber-800">
                                <Flame className="w-3.5 h-3.5 text-amber-600" />
                                Tidak dapat disambi
                              </span>
                            )}
                            <span className="font-mono tabular-nums text-stone-600">
                              {step.durationMinutes} mnt
                            </span>
                          </div>
                        </div>
                        <p className="text-sm text-stone-600 mt-1 leading-relaxed">
                          {step.instruction}
                        </p>
                      </li>
                    ))}
                </ol>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-stone-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const target = activeDetailRecipe;
                  setSelectedRecipe(null);
                  onEditRecipe(target);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-rose-800 bg-rose-50 hover:bg-rose-100 rounded-lg cursor-pointer"
              >
                <Edit3 className="w-4 h-4" />
                <span>Ubah Resep</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedRecipe(null)}
                className="px-4 py-2 text-sm font-medium text-white bg-stone-900 hover:bg-stone-800 rounded-lg cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Recipe Confirmation */}
      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white w-full max-w-sm rounded-xl border border-stone-200 p-5 space-y-4">
            <h3 className="text-base font-semibold text-stone-900">Hapus Resep?</h3>
            <p className="text-sm text-stone-600">
              Resep <span className="font-semibold text-stone-900">{confirmDelete.name}</span> akan dihapus dari buku resep digital.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-2 text-sm font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteRecipe(confirmDelete.id);
                  setConfirmDelete(null);
                }}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
