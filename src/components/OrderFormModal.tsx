import React, { useEffect, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { getLocalDateString } from '../data/seedData';
import { Order, OrderItem, OrderSource, OrderStatus, Recipe } from '../types/bakery';
import { getOrderItems, summarizeOrderItems } from '../utils/orderItems';

interface OrderFormModalProps {
  isOpen: boolean;
  editingOrder: Order | null;
  recipes: Recipe[];
  onClose: () => void;
  onSave: (data: Omit<Order, 'id' | 'createdAt'>, editingId?: string) => void;
}

interface DraftOrderItem {
  id: string;
  recipeId: string; // recipe id or '__custom__'
  customCakeName: string;
  quantity: string;
}

interface ItemError {
  cakeName?: string;
  quantity?: string;
}

interface FormErrors {
  customerName?: string;
  deliveryDate?: string;
  deliveryTime?: string;
  items?: Record<string, ItemError>;
}

function createDraftItem(recipes: Recipe[], index = 0): DraftOrderItem {
  const defaultRecipe = recipes[index % Math.max(1, recipes.length)] ?? recipes[0];
  return {
    id: `draft-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    recipeId: defaultRecipe?.id ?? '__custom__',
    customCakeName: '',
    quantity: '25',
  };
}

export function OrderFormModal({
  isOpen,
  editingOrder,
  recipes,
  onClose,
  onSave,
}: OrderFormModalProps) {
  const [customerName, setCustomerName] = useState('');
  const [source, setSource] = useState<OrderSource>('WhatsApp');
  const [draftItems, setDraftItems] = useState<DraftOrderItem[]>([]);
  const [deliveryDate, setDeliveryDate] = useState(getLocalDateString(0));
  const [deliveryTime, setDeliveryTime] = useState('09:00');
  const [contactOrNote, setContactOrNote] = useState('');
  const [status, setStatus] = useState<OrderStatus>('Menunggu');
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    if (!isOpen) return;
    if (editingOrder) {
      setCustomerName(editingOrder.customerName);
      setSource(editingOrder.source);
      const existingItems = getOrderItems(editingOrder);
      setDraftItems(
        existingItems.map((item) => {
          const matchedRecipe = item.recipeId
            ? recipes.find((r) => r.id === item.recipeId)
            : recipes.find((r) => r.name.toLowerCase() === item.cakeName.toLowerCase());
          return {
            id: item.id,
            recipeId: matchedRecipe ? matchedRecipe.id : '__custom__',
            customCakeName: matchedRecipe ? '' : item.cakeName,
            quantity: String(item.quantity),
          };
        })
      );
      setDeliveryDate(editingOrder.deliveryDate);
      setDeliveryTime(editingOrder.deliveryTime);
      setContactOrNote(editingOrder.contactOrNote ?? '');
      setStatus(editingOrder.status);
    } else {
      setCustomerName('');
      setSource('WhatsApp');
      setDraftItems([createDraftItem(recipes, 0)]);
      setDeliveryDate(getLocalDateString(0));
      setDeliveryTime('09:00');
      setContactOrNote('');
      setStatus('Menunggu');
    }
    setErrors({});
  }, [isOpen, editingOrder, recipes]);

  if (!isOpen) return null;

  const updateDraftItem = (itemId: string, patch: Partial<DraftOrderItem>) => {
    setDraftItems((prev) =>
      prev.map((item) => (item.id === itemId ? { ...item, ...patch } : item))
    );
    setErrors((prev) => {
      if (!prev.items?.[itemId]) return prev;
      const nextItems = { ...prev.items };
      delete nextItems[itemId];
      return { ...prev, items: nextItems };
    });
  };

  const handleAddItemRow = () => {
    setDraftItems((prev) => [...prev, createDraftItem(recipes, prev.length)]);
  };

  const handleRemoveItemRow = (itemId: string) => {
    setDraftItems((prev) => (prev.length > 1 ? prev.filter((item) => item.id !== itemId) : prev));
  };

  const totalPreviewPcs = draftItems.reduce((sum, item) => {
    const n = Number(item.quantity);
    return sum + (!Number.isNaN(n) && n > 0 ? Math.round(n) : 0);
  }, 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: FormErrors = {};
    const itemErrors: Record<string, ItemError> = {};
    const resolvedItems: OrderItem[] = [];

    if (!customerName.trim()) {
      nextErrors.customerName = 'Nama pelanggan wajib diisi.';
    }
    if (!deliveryDate) {
      nextErrors.deliveryDate = 'Tanggal serah/antar wajib diisi.';
    }
    if (!deliveryTime) {
      nextErrors.deliveryTime = 'Jam serah/antar wajib diisi.';
    }

    for (const draft of draftItems) {
      const isCustom = draft.recipeId === '__custom__' || recipes.length === 0;
      const selectedRecipe = recipes.find((r) => r.id === draft.recipeId);
      const cakeName = isCustom ? draft.customCakeName.trim() : selectedRecipe?.name ?? '';
      const qtyNum = Number(draft.quantity);

      const err: ItemError = {};
      if (!cakeName) {
        err.cakeName = isCustom
          ? 'Nama kue lainnya wajib diisi.'
          : 'Jenis kue wajib dipilih.';
      }
      if (!draft.quantity || Number.isNaN(qtyNum) || qtyNum <= 0) {
        err.quantity = 'Jumlah pesanan harus lebih dari 0 pcs.';
      }

      if (err.cakeName || err.quantity) {
        itemErrors[draft.id] = err;
      } else {
        resolvedItems.push({
          id: draft.id.startsWith('draft-')
            ? `item-${Date.now()}-${resolvedItems.length + 1}`
            : draft.id,
          recipeId: isCustom ? undefined : selectedRecipe?.id,
          cakeName,
          quantity: Math.round(qtyNum),
        });
      }
    }

    if (Object.keys(itemErrors).length > 0) {
      nextErrors.items = itemErrors;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const summary = summarizeOrderItems(resolvedItems);

    onSave(
      {
        customerName: customerName.trim(),
        source,
        items: resolvedItems,
        recipeId: summary.recipeId,
        cakeName: summary.cakeName,
        quantity: summary.quantity,
        deliveryDate,
        deliveryTime,
        contactOrNote: contactOrNote.trim() || undefined,
        status,
      },
      editingOrder?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-950/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-modal-title"
    >
      <div className="bg-white w-full sm:max-w-xl rounded-t-xl sm:rounded-xl border border-stone-200 max-h-[92vh] flex flex-col">
        <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between">
          <h2 id="order-modal-title" className="text-base font-semibold text-stone-900">
            {editingOrder ? 'Ubah Data Pesanan' : 'Tambah Pesanan Baru'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup form pesanan"
            className="p-2 text-stone-500 hover:text-stone-900 rounded-lg hover:bg-stone-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto" noValidate>
          <div>
            <label htmlFor="order-customer" className="block text-sm font-medium text-stone-700 mb-1">
              Nama Pelanggan / Warung <span className="text-red-600">*</span>
            </label>
            <input
              id="order-customer"
              type="text"
              value={customerName}
              onChange={(e) => {
                setCustomerName(e.target.value);
                if (errors.customerName) setErrors((prev) => ({ ...prev, customerName: undefined }));
              }}
              placeholder="Contoh: Ibu Sari / Warung Mpok Lilis"
              className={`w-full px-3.5 py-2.5 text-sm rounded-lg border bg-white focus:outline-none focus:ring-2 focus:ring-rose-700/20 ${
                errors.customerName ? 'border-red-500 focus:border-red-600' : 'border-stone-300 focus:border-rose-700'
              }`}
            />
            {errors.customerName && (
              <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                {errors.customerName}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="order-source" className="block text-sm font-medium text-stone-700 mb-1">
                Sumber Pesanan
              </label>
              <select
                id="order-source"
                value={source}
                onChange={(e) => setSource(e.target.value as OrderSource)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-stone-300 bg-white focus:outline-none focus:border-rose-700 focus:ring-2 focus:ring-rose-700/20"
              >
                <option value="WhatsApp">WhatsApp</option>
                <option value="Datang Langsung">Datang Langsung</option>
                <option value="Titipan Warung">Titipan Warung</option>
              </select>
            </div>

            <div>
              <label htmlFor="order-status" className="block text-sm font-medium text-stone-700 mb-1">
                Status Pengerjaan
              </label>
              <select
                id="order-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as OrderStatus)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-stone-300 bg-white focus:outline-none focus:border-rose-700 focus:ring-2 focus:ring-rose-700/20"
              >
                <option value="Menunggu">Menunggu</option>
                <option value="Diproses">Diproses</option>
                <option value="Selesai">Selesai</option>
              </select>
            </div>
          </div>

          {/* Multi-Cake Order Items Section */}
          <div className="space-y-3 pt-1">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="block text-sm font-medium text-stone-800">
                  Daftar Kue yang Dipesan <span className="text-red-600">*</span>
                </span>
                <p className="text-xs text-stone-500">
                  Anda dapat menambahkan lebih dari satu jenis kue dalam satu pesanan.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddItemRow}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Jenis Kue</span>
              </button>
            </div>

            <div className="space-y-3">
              {draftItems.map((draft, idx) => {
                const isCustom = draft.recipeId === '__custom__' || recipes.length === 0;
                const itemErr = errors.items?.[draft.id];
                return (
                  <div
                    key={draft.id}
                    className="p-3.5 rounded-xl border border-stone-200 bg-stone-50/70 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-stone-600">
                        Kue #{idx + 1}
                      </span>
                      {draftItems.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveItemRow(draft.id)}
                          aria-label={`Hapus kue ke-${idx + 1}`}
                          className="inline-flex items-center gap-1 text-xs text-red-600 hover:text-red-800 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus</span>
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label
                          htmlFor={`order-recipe-${draft.id}`}
                          className="block text-xs font-medium text-stone-700 mb-1"
                        >
                          Jenis Kue <span className="text-red-600">*</span>
                        </label>
                        <select
                          id={`order-recipe-${draft.id}`}
                          value={draft.recipeId}
                          onChange={(e) =>
                            updateDraftItem(draft.id, { recipeId: e.target.value })
                          }
                          className={`w-full px-3 py-2 text-sm rounded-lg border bg-white focus:outline-none focus:ring-2 focus:ring-rose-700/20 ${
                            itemErr?.cakeName && !isCustom
                              ? 'border-red-500'
                              : 'border-stone-300 focus:border-rose-700'
                          }`}
                        >
                          {recipes.map((recipe) => (
                            <option key={recipe.id} value={recipe.id}>
                              {recipe.name} ({recipe.category})
                            </option>
                          ))}
                          <option value="__custom__">+ Tulis nama kue lain (belum ada di resep)</option>
                        </select>
                        {!isCustom && itemErr?.cakeName && (
                          <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                            {itemErr.cakeName}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor={`order-qty-${draft.id}`}
                          className="block text-xs font-medium text-stone-700 mb-1"
                        >
                          Jumlah (pcs) <span className="text-red-600">*</span>
                        </label>
                        <input
                          id={`order-qty-${draft.id}`}
                          type="number"
                          min={1}
                          value={draft.quantity}
                          onChange={(e) =>
                            updateDraftItem(draft.id, { quantity: e.target.value })
                          }
                          className={`w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border bg-white focus:outline-none focus:ring-2 focus:ring-rose-700/20 ${
                            itemErr?.quantity
                              ? 'border-red-500'
                              : 'border-stone-300 focus:border-rose-700'
                          }`}
                        />
                        {itemErr?.quantity && (
                          <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                            {itemErr.quantity}
                          </p>
                        )}
                      </div>
                    </div>

                    {isCustom && (
                      <div>
                        <label
                          htmlFor={`order-custom-cake-${draft.id}`}
                          className="block text-xs font-medium text-stone-700 mb-1"
                        >
                          Nama Kue Lainnya <span className="text-red-600">*</span>
                        </label>
                        <input
                          id={`order-custom-cake-${draft.id}`}
                          type="text"
                          value={draft.customCakeName}
                          onChange={(e) =>
                            updateDraftItem(draft.id, { customCakeName: e.target.value })
                          }
                          placeholder="Contoh: Lemper Ayam / Risoles Mayo"
                          aria-invalid={Boolean(itemErr?.cakeName)}
                          className={`w-full px-3 py-2 text-sm rounded-lg border bg-white focus:outline-none focus:ring-2 focus:ring-rose-700/20 ${
                            itemErr?.cakeName
                              ? 'border-red-500 focus:border-red-600'
                              : 'border-stone-300 focus:border-rose-700'
                          }`}
                        />
                        {itemErr?.cakeName && (
                          <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                            {itemErr.cakeName}
                          </p>
                        )}
                        <p className="mt-1 text-xs text-amber-700">
                          Catatan: Kue ini belum terhubung ke resep digital. Anda dapat menambahkan resepnya nanti di menu Resep Kue.
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {draftItems.length > 1 && (
              <div className="px-3.5 py-2 rounded-lg bg-rose-50/70 border border-rose-200/80 flex items-center justify-between text-xs text-rose-950">
                <span>Total isi pesanan ({draftItems.length} jenis kue)</span>
                <span className="font-mono tabular-nums font-semibold">
                  {totalPreviewPcs} pcs
                </span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="order-date" className="block text-sm font-medium text-stone-700 mb-1">
                Tanggal Serah / Antar <span className="text-red-600">*</span>
              </label>
              <input
                id="order-date"
                type="date"
                value={deliveryDate}
                onChange={(e) => {
                  setDeliveryDate(e.target.value);
                  if (errors.deliveryDate) setErrors((prev) => ({ ...prev, deliveryDate: undefined }));
                }}
                className={`w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-lg border bg-white focus:outline-none focus:ring-2 focus:ring-rose-700/20 ${
                  errors.deliveryDate ? 'border-red-500' : 'border-stone-300 focus:border-rose-700'
                }`}
              />
              {errors.deliveryDate && (
                <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                  {errors.deliveryDate}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="order-time" className="block text-sm font-medium text-stone-700 mb-1">
                Jam Serah / Antar <span className="text-red-600">*</span>
              </label>
              <input
                id="order-time"
                type="time"
                value={deliveryTime}
                onChange={(e) => {
                  setDeliveryTime(e.target.value);
                  if (errors.deliveryTime) setErrors((prev) => ({ ...prev, deliveryTime: undefined }));
                }}
                className={`w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-lg border bg-white focus:outline-none focus:ring-2 focus:ring-rose-700/20 ${
                  errors.deliveryTime ? 'border-red-500' : 'border-stone-300 focus:border-rose-700'
                }`}
              />
              {errors.deliveryTime && (
                <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                  {errors.deliveryTime}
                </p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="order-note" className="block text-sm font-medium text-stone-700 mb-1">
              Catatan Pengambilan / Pesanan (Opsional)
            </label>
            <textarea
              id="order-note"
              rows={2}
              value={contactOrNote}
              onChange={(e) => setContactOrNote(e.target.value)}
              placeholder="Contoh: Diantar ke rumah / diambil jam 10 pagi / tanpa kismis"
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-stone-300 bg-white focus:outline-none focus:border-rose-700 focus:ring-2 focus:ring-rose-700/20"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-stone-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-lg transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 text-sm font-medium text-white bg-rose-700 hover:bg-rose-800 rounded-lg transition-colors cursor-pointer"
            >
              {editingOrder ? 'Simpan Perubahan' : 'Simpan Pesanan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
