import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ClipboardCheck,
  Copy,
  PackageCheck,
  Plus,
  RotateCcw,
  ShoppingBasket,
} from 'lucide-react';
import { getLocalDateString } from '../data/seedData';
import { Order, Recipe } from '../types/bakery';
import { formatDateIndo } from '../utils/scheduling';
import { formatOrderItemsDetail, getOrderItems } from '../utils/orderItems';
import { calculateShoppingList, formatAmount } from '../utils/shopping';
import { CakeThumbnail } from './CakeThumbnail';

interface ShoppingListViewProps {
  orders: Order[];
  recipes: Recipe[];
  checkedIngredients: Record<string, boolean>;
  onToggleChecked: (key: string) => void;
  onResetChecks: () => void;
  onCreateMissingRecipe: (cakeName: string) => void;
}

type PeriodMode = 'active' | 'today' | 'tomorrow' | 'manual';

export function ShoppingListView({
  orders,
  recipes,
  checkedIngredients,
  onToggleChecked,
  onResetChecks,
  onCreateMissingRecipe,
}: ShoppingListViewProps) {
  const today = getLocalDateString(0);
  const tomorrow = getLocalDateString(1);

  const activeOrders = useMemo(
    () => orders.filter((o) => o.status !== 'Selesai'),
    [orders]
  );

  const [periodMode, setPeriodMode] = useState<PeriodMode>('active');
  const [manualSelectedIds, setManualSelectedIds] = useState<string[]>(() =>
    activeOrders.map((o) => o.id)
  );
  const [copiedNotice, setCopiedNotice] = useState(false);

  // Keep manual selections clean if orders are deleted
  useEffect(() => {
    const activeIds = new Set(activeOrders.map((o) => o.id));
    setManualSelectedIds((prev) => {
      const filtered = prev.filter((id) => activeIds.has(id));
      return filtered.length === 0 && activeOrders.length > 0
        ? activeOrders.map((o) => o.id)
        : filtered;
    });
  }, [activeOrders]);

  const selectedOrders = useMemo(() => {
    if (periodMode === 'today') {
      return activeOrders.filter((o) => o.deliveryDate === today);
    }
    if (periodMode === 'tomorrow') {
      return activeOrders.filter((o) => o.deliveryDate === tomorrow);
    }
    if (periodMode === 'manual') {
      const idSet = new Set(manualSelectedIds);
      return activeOrders.filter((o) => idSet.has(o.id));
    }
    return activeOrders;
  }, [periodMode, activeOrders, today, tomorrow, manualSelectedIds]);

  const { items, missingRecipeOrders } = useMemo(
    () => calculateShoppingList(selectedOrders, recipes),
    [selectedOrders, recipes]
  );

  const scopePrefix = periodMode;
  const checkedCount = useMemo(
    () => items.filter((item) => Boolean(checkedIngredients[`${scopePrefix}::${item.key}`])).length,
    [items, checkedIngredients, scopePrefix]
  );

  const toggleManualOrder = (orderId: string) => {
    setManualSelectedIds((prev) =>
      prev.includes(orderId) ? prev.filter((id) => id !== orderId) : [...prev, orderId]
    );
  };

  const handleCopyList = async () => {
    if (items.length === 0) return;
    const lines = [
      `Daftar Belanja Bahan Dapur Bu Ratna (${selectedOrders.length} pesanan):`,
      ...items.map((item) => {
        const done = checkedIngredients[`${scopePrefix}::${item.key}`];
        return `${done ? '[Sudah]' : '[ ]'} ${item.name}: ${formatAmount(item.totalAmount)} ${item.unit}`;
      }),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedNotice(true);
      setTimeout(() => setCopiedNotice(false), 2000);
    } catch {
      // Clipboard fallback ignored silently
    }
  };

  return (
    <div className="space-y-5">
      {/* Period Selector & Order Picker (UC-05 Main Flow 2-3) */}
      <div className="bg-white border border-stone-200 rounded-xl p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-lg w-full sm:w-fit overflow-x-auto">
            {[
              { id: 'active', label: 'Semua Pesanan Aktif' },
              { id: 'today', label: 'Serah Hari Ini' },
              { id: 'tomorrow', label: 'Serah Besok' },
              { id: 'manual', label: 'Pilih Pesanan' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPeriodMode(tab.id as PeriodMode)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  periodMode === tab.id
                    ? 'bg-white text-rose-800 shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyList}
              disabled={items.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 disabled:opacity-40 rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{copiedNotice ? 'Tersalin!' : 'Salin Daftar'}</span>
            </button>
            <button
              type="button"
              onClick={onResetChecks}
              disabled={checkedCount === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 disabled:opacity-40 rounded-lg cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Atur Ulang Centang</span>
            </button>
          </div>
        </div>

        {periodMode === 'manual' && (
          <div className="pt-2 border-t border-stone-100 space-y-2">
            <p className="text-xs font-medium text-stone-700">
              Centang pesanan yang akan dibelanjakan bahannya:
            </p>
            {activeOrders.length === 0 ? (
              <p className="text-xs text-stone-500">Tidak ada pesanan aktif.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {activeOrders.map((ord) => {
                  const isChecked = manualSelectedIds.includes(ord.id);
                  const ordItems = getOrderItems(ord);
                  const linkedRecipe = recipes.find((r) => r.id === ordItems[0]?.recipeId);
                  return (
                    <label
                      key={ord.id}
                      className={`flex items-center gap-2.5 p-2.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                        isChecked
                          ? 'border-emerald-600 bg-emerald-50/50'
                          : 'border-stone-200 bg-white hover:bg-stone-50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleManualOrder(ord.id)}
                        className="w-4 h-4 rounded border-stone-300 text-emerald-700 focus:ring-emerald-700 shrink-0"
                      />
                      <CakeThumbnail
                        cakeName={ordItems[0]?.cakeName ?? ord.cakeName}
                        category={linkedRecipe?.category}
                        className="w-8 h-8 rounded-md border border-stone-200 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="font-semibold text-stone-900 truncate">
                          {ordItems.length > 1
                            ? formatOrderItemsDetail(ordItems)
                            : `${ord.cakeName} (${ord.quantity} pcs)`}
                        </div>
                        <div className="text-stone-500 truncate">
                          {ord.customerName} · {formatDateIndo(ord.deliveryDate)}
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Missing Recipe Warning (UC-05 Alternative Flow 4a) */}
      {missingRecipeOrders.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-2">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-1.5 flex-1">
              <p className="text-sm font-semibold text-amber-950">
                Peringatan: Resep untuk beberapa pesanan belum lengkap atau belum tersedia
              </p>
              <p className="text-xs text-amber-900">
                Kebutuhan bahan untuk pesanan berikut belum bisa dihitung otomatis sampai resepnya dicatat di buku resep digital:
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                {missingRecipeOrders.map((ord) => (
                  <button
                    key={ord.id}
                    type="button"
                    onClick={() => onCreateMissingRecipe(ord.cakeName)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-amber-300 hover:bg-amber-100 text-amber-950 text-xs font-medium rounded-lg cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Catat Resep "{ord.cakeName}"</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Summary Bar */}
      <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-stone-200 bg-emerald-50/40 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-lg bg-emerald-100 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
              <ShoppingBasket className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-stone-900">
                Rekapitulasi Kebutuhan Bahan ({items.length} bahan)
              </h2>
              <p className="text-xs text-stone-500">
                Dihitung dari <span className="font-mono tabular-nums">{selectedOrders.length}</span> pesanan terpilih
              </p>
            </div>
          </div>
          {items.length > 0 && (
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg font-mono tabular-nums">
              <PackageCheck className="w-3.5 h-3.5 text-emerald-700" />
              <span>{checkedCount} / {items.length} sudah dibeli</span>
            </div>
          )}
        </div>

        {items.length === 0 ? (
          <div className="p-10 text-center">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-3">
              <ClipboardCheck className="w-6 h-6" />
            </div>
            <p className="text-base font-semibold text-stone-900">
              Belum ada daftar belanja
            </p>
            <p className="text-sm text-stone-500 mt-1">
              Tidak ada pesanan dengan resep lengkap pada pilihan periode ini.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-stone-200">
            {items.map((item) => {
              const checkKey = `${scopePrefix}::${item.key}`;
              const isBought = Boolean(checkedIngredients[checkKey]);

              return (
                <li key={item.key}>
                  <button
                    type="button"
                    onClick={() => onToggleChecked(checkKey)}
                    className={`w-full text-left px-5 py-3.5 flex items-center justify-between gap-4 transition-colors cursor-pointer min-h-[56px] ${
                      isBought ? 'bg-stone-50/80' : 'hover:bg-stone-50'
                    }`}
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <span
                        className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                          isBought
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'bg-white border-stone-300 text-transparent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-medium ${
                            isBought ? 'line-through text-stone-400' : 'text-stone-900'
                          }`}
                        >
                          {item.name}
                        </p>
                        <p className="text-xs text-stone-500 mt-0.5 truncate">
                          Untuk:{' '}
                          {item.sources
                            .map((s) => `${s.cakeName} (${formatAmount(s.amount)} ${item.unit})`)
                            .join(', ')}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span
                        className={`text-sm font-mono tabular-nums font-semibold ${
                          isBought ? 'line-through text-stone-400' : 'text-stone-900'
                        }`}
                      >
                        {formatAmount(item.totalAmount)} {item.unit}
                      </span>
                      <div className="text-[11px] text-stone-500">
                        {isBought ? 'Sudah dibeli' : 'Belum dibeli'}
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
