import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, Sparkles, X } from 'lucide-react';
import { getLocalDateString } from '../data/seedData';
import { Order, ProductionSchedule, Recipe } from '../types/bakery';
import {
  computeOrderStepIntervals,
  detectScheduleConflicts,
  formatDateIndo,
  formatDuration,
  getOrderTotalMinutes,
  minutesToTime,
  suggestNextAvailableSlot,
  timeToMinutes,
} from '../utils/scheduling';
import { formatOrderItemsDetail, getOrderItems } from '../utils/orderItems';

interface ScheduleFormModalProps {
  isOpen: boolean;
  initialOrderId: string | null;
  editingSchedule: ProductionSchedule | null;
  orders: Order[];
  recipes: Recipe[];
  schedules: ProductionSchedule[];
  onClose: () => void;
  onSave: (data: Omit<ProductionSchedule, 'id'> & { id?: string }) => void;
}

export function ScheduleFormModal({
  isOpen,
  initialOrderId,
  editingSchedule,
  orders,
  recipes,
  schedules,
  onClose,
  onSave,
}: ScheduleFormModalProps) {
  const [orderId, setOrderId] = useState('');
  const [date, setDate] = useState(getLocalDateString(0));
  const [startTime, setStartTime] = useState('06:00');
  const [endTime, setEndTime] = useState('07:20');
  const [notes, setNotes] = useState('');
  const [manualEndTime, setManualEndTime] = useState(false);

  const selectableOrders = useMemo(() => {
    const scheduledOrderIds = new Set(schedules.map((s) => s.orderId));
    return orders.filter(
      (o) =>
        o.status !== 'Selesai' &&
        (!scheduledOrderIds.has(o.id) ||
          o.id === editingSchedule?.orderId ||
          o.id === initialOrderId)
    );
  }, [orders, schedules, editingSchedule, initialOrderId]);

  useEffect(() => {
    if (!isOpen) return;
    if (editingSchedule) {
      setOrderId(editingSchedule.orderId);
      setDate(editingSchedule.date);
      setStartTime(editingSchedule.startTime);
      setEndTime(editingSchedule.endTime);
      setNotes(editingSchedule.notes ?? '');
      setManualEndTime(true);
    } else {
      const targetOrder =
        orders.find((o) => o.id === initialOrderId) ?? selectableOrders[0];
      const defaultOrderId = targetOrder?.id ?? '';
      const defaultDate = targetOrder?.deliveryDate ?? getLocalDateString(0);
      const defaultStart = '07:00';
      const totalMin = getOrderTotalMinutes(targetOrder, recipes);

      setOrderId(defaultOrderId);
      setDate(defaultDate);
      setStartTime(defaultStart);
      setEndTime(minutesToTime(timeToMinutes(defaultStart) + totalMin));
      setNotes('');
      setManualEndTime(false);
    }
  }, [isOpen, editingSchedule, initialOrderId, orders, recipes, selectableOrders]);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === orderId),
    [orders, orderId]
  );

  const selectedOrderItems = useMemo(
    () => (selectedOrder ? getOrderItems(selectedOrder) : []),
    [selectedOrder]
  );

  const totalOrderMinutes = useMemo(
    () => getOrderTotalMinutes(selectedOrder, recipes),
    [selectedOrder, recipes]
  );

  // Auto-recompute target selesai when startTime or order changes unless manually edited
  useEffect(() => {
    if (!isOpen || manualEndTime) return;
    setEndTime(minutesToTime(timeToMinutes(startTime) + totalOrderMinutes));
  }, [isOpen, startTime, totalOrderMinutes, manualEndTime]);

  const stepIntervals = useMemo(
    () => computeOrderStepIntervals(startTime, selectedOrder, recipes),
    [startTime, selectedOrder, recipes]
  );

  const conflicts = useMemo(() => {
    if (!orderId || !date || !startTime) return [];
    return detectScheduleConflicts({
      orderId,
      date,
      startTime,
      editingScheduleId: editingSchedule?.id,
      orders,
      recipes,
      schedules,
    });
  }, [orderId, date, startTime, editingSchedule, orders, recipes, schedules]);

  const suggestedStart = useMemo(() => {
    if (conflicts.length === 0 || !orderId) return null;
    return suggestNextAvailableSlot({
      orderId,
      date,
      preferredStartTime: startTime,
      editingScheduleId: editingSchedule?.id,
      orders,
      recipes,
      schedules,
    });
  }, [conflicts.length, orderId, date, startTime, editingSchedule, orders, recipes, schedules]);

  const isPastDeliveryDeadline = useMemo(() => {
    if (!selectedOrder || !date || !endTime) return false;
    if (date > selectedOrder.deliveryDate) return true;
    if (
      date === selectedOrder.deliveryDate &&
      timeToMinutes(endTime) > timeToMinutes(selectedOrder.deliveryTime)
    ) {
      return true;
    }
    return false;
  }, [selectedOrder, date, endTime]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderId || !date || !startTime || !endTime) return;
    onSave({
      id: editingSchedule?.id,
      orderId,
      date,
      startTime,
      endTime,
      notes: notes.trim() || undefined,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-950/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="schedule-modal-title"
    >
      <div className="bg-white w-full sm:max-w-xl rounded-t-xl sm:rounded-xl border border-stone-200 max-h-[92vh] flex flex-col">
        <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between">
          <h2 id="schedule-modal-title" className="text-base font-semibold text-stone-900">
            {editingSchedule ? 'Ubah Jadwal Produksi' : 'Tetapkan Jadwal Produksi'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup form jadwal"
            className="p-2 text-stone-500 hover:text-stone-900 rounded-lg hover:bg-stone-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-5 overflow-y-auto">
          {selectableOrders.length === 0 ? (
            <div className="p-4 rounded-lg bg-stone-50 border border-stone-200 text-sm text-stone-600">
              Semua pesanan aktif sudah memiliki jadwal produksi.
            </div>
          ) : (
            <>
              {/* Select Order */}
              <div>
                <label htmlFor="sch-order" className="block text-sm font-medium text-stone-700 mb-1">
                  Pilih Pesanan
                </label>
                <select
                  id="sch-order"
                  value={orderId}
                  disabled={Boolean(editingSchedule)}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setOrderId(nextId);
                    setManualEndTime(false);
                    const nextOrder = orders.find((o) => o.id === nextId);
                    if (nextOrder) setDate(nextOrder.deliveryDate);
                  }}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-stone-300 bg-white focus:outline-none focus:border-rose-700 focus:ring-2 focus:ring-rose-700/20 disabled:bg-stone-100"
                >
                  {selectableOrders.map((ord) => {
                    const items = getOrderItems(ord);
                    const label =
                      items.length > 1
                        ? `${formatOrderItemsDetail(items)} (Total ${ord.quantity} pcs)`
                        : `${ord.cakeName} (${ord.quantity} pcs)`;
                    return (
                      <option key={ord.id} value={ord.id}>
                        {label} — {ord.customerName} (Serah: {formatDateIndo(ord.deliveryDate)} {ord.deliveryTime})
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Date & Time Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label htmlFor="sch-date" className="block text-sm font-medium text-stone-700 mb-1">
                    Tanggal Produksi
                  </label>
                  <input
                    id="sch-date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm font-mono tabular-nums rounded-lg border border-stone-300 bg-white focus:outline-none focus:border-rose-700 focus:ring-2 focus:ring-rose-700/20"
                  />
                </div>
                <div>
                  <label htmlFor="sch-start" className="block text-sm font-medium text-stone-700 mb-1">
                    Waktu Mulai
                  </label>
                  <input
                    id="sch-start"
                    type="time"
                    value={startTime}
                    onChange={(e) => {
                      setStartTime(e.target.value);
                      setManualEndTime(false);
                    }}
                    className="w-full px-3 py-2.5 text-sm font-mono tabular-nums rounded-lg border border-stone-300 bg-white focus:outline-none focus:border-rose-700 focus:ring-2 focus:ring-rose-700/20"
                  />
                </div>
                <div>
                  <label htmlFor="sch-end" className="block text-sm font-medium text-stone-700 mb-1">
                    Target Selesai
                  </label>
                  <input
                    id="sch-end"
                    type="time"
                    value={endTime}
                    onChange={(e) => {
                      setEndTime(e.target.value);
                      setManualEndTime(true);
                    }}
                    className="w-full px-3 py-2.5 text-sm font-mono tabular-nums rounded-lg border border-stone-300 bg-white focus:outline-none focus:border-rose-700 focus:ring-2 focus:ring-rose-700/20"
                  />
                </div>
              </div>

              {/* Conflict Warning Alert (UC-04 Alternative Flow 6a) */}
              {conflicts.length > 0 ? (
                <div className="p-4 rounded-xl bg-red-50 border border-red-200 space-y-2.5">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-red-900">
                        Peringatan: Tahap yang tidak dapat disambi bertabrakan
                      </p>
                      <ul className="text-xs text-red-800 space-y-1">
                        {conflicts.map((c, idx) => (
                          <li key={idx}>
                            Tahap <span className="font-semibold">"{c.proposedStep.step.title}"</span> ({c.proposedStep.startTime}–{c.proposedStep.endTime}) bentrok pada jam{' '}
                            <span className="font-mono tabular-nums font-semibold">
                              {c.overlapStart}–{c.overlapEnd}
                            </span>{' '}
                            dengan tahap <span className="font-semibold">"{c.otherStep.step.title}"</span> untuk pesanan{' '}
                            <span className="font-semibold">{c.otherOrder.cakeName}</span> ({c.otherOrder.customerName}).
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  {suggestedStart && (
                    <div className="pt-1 flex items-center justify-between gap-2 border-t border-red-200/80">
                      <span className="text-xs text-red-800">
                        Jam mulai aman terdekat tanpa bentrok: <strong className="font-mono">{suggestedStart}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setStartTime(suggestedStart);
                          setManualEndTime(false);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-red-300 hover:bg-red-100 text-red-900 text-xs font-medium rounded-lg cursor-pointer shrink-0"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Gunakan Jam {suggestedStart}</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>
                    Aman: Tidak ada tahap yang tidak dapat disambi bertabrakan dengan jadwal lain pada tanggal ini.
                  </span>
                </div>
              )}

              {isPastDeliveryDeadline && selectedOrder && (
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-700 shrink-0" />
                  <span>
                    Perhatian: Target selesai (<span className="font-mono">{endTime}</span>) melewati jam serah/antar pesanan ({formatDateIndo(selectedOrder.deliveryDate)} pukul <span className="font-mono">{selectedOrder.deliveryTime}</span>).
                  </span>
                </div>
              )}

              {/* Step Breakdown Preview (UC-04 Main Flow 4) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-stone-600">
                  <span className="font-semibold text-stone-800">
                    Rincian Tahap Pembuatan (
                    {selectedOrderItems.length > 1
                      ? `${selectedOrderItems.length} jenis kue`
                      : selectedOrder?.cakeName ?? 'Estimasi Umum'}
                    )
                  </span>
                  <span className="font-mono tabular-nums">
                    Total {formatDuration(totalOrderMinutes)}
                  </span>
                </div>
                <div className="border border-stone-200 rounded-lg divide-y divide-stone-100">
                  {stepIntervals.map((item, idx) => (
                    <div
                      key={item.step.id}
                      className={`px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs ${
                        item.step.cannotMultitask ? 'bg-amber-50/50' : 'bg-white'
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="font-medium text-stone-900">
                          {idx + 1}. {item.step.title}
                        </span>
                        {item.step.cannotMultitask && (
                          <span className="ml-2 text-amber-800 font-medium">
                            · Tidak dapat disambi
                          </span>
                        )}
                      </div>
                      <span className="font-mono tabular-nums text-stone-600 shrink-0">
                        {item.startTime}–{item.endTime} ({item.step.durationMinutes}m)
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="sch-note" className="block text-sm font-medium text-stone-700 mb-1">
                  Catatan Jadwal (Opsional)
                </label>
                <input
                  id="sch-note"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Contoh: Oven dipakai bergantian setelah pie susu"
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-stone-300 bg-white focus:outline-none focus:border-rose-700 focus:ring-2 focus:ring-rose-700/20"
                />
              </div>
            </>
          )}

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-stone-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-lg cursor-pointer"
            >
              Batal
            </button>
            {selectableOrders.length > 0 && (
              <button
                type="submit"
                className="px-5 py-2.5 text-sm font-medium text-white bg-rose-700 hover:bg-rose-800 rounded-lg cursor-pointer"
              >
                {conflicts.length > 0 ? 'Tetap Simpan Jadwal' : 'Simpan Jadwal'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
