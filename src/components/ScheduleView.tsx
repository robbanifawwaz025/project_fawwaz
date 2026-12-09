import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarCheck2,
  CalendarClock,
  CheckCircle2,
  Clock,
  Edit3,
  Flame,
  Plus,
  Trash2,
} from 'lucide-react';
import { getLocalDateString } from '../data/seedData';
import { Order, OrderStatus, ProductionSchedule, Recipe } from '../types/bakery';
import {
  computeOrderStepIntervals,
  detectScheduleConflicts,
  formatDateIndo,
  timeToMinutes,
} from '../utils/scheduling';
import { formatOrderItemsDetail, getOrderItems } from '../utils/orderItems';
import { CakeThumbnail } from './CakeThumbnail';

interface ScheduleViewProps {
  orders: Order[];
  recipes: Recipe[];
  schedules: ProductionSchedule[];
  onOpenScheduleModal: (orderId?: string | null, editingSchedule?: ProductionSchedule | null) => void;
  onDeleteSchedule: (scheduleId: string) => void;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => void;
}

export function ScheduleView({
  orders,
  recipes,
  schedules,
  onOpenScheduleModal,
  onDeleteSchedule,
  onUpdateOrderStatus,
}: ScheduleViewProps) {
  const today = getLocalDateString(0);
  const tomorrow = getLocalDateString(1);
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'tomorrow' | 'custom'>('all');
  const [customDate, setCustomDate] = useState(today);
  const [confirmFinishOrder, setConfirmFinishOrder] = useState<Order | null>(null);

  const scheduledOrderIds = useMemo(
    () => new Set(schedules.map((s) => s.orderId)),
    [schedules]
  );

  const unscheduledOrders = useMemo(
    () =>
      orders
        .filter((o) => o.status !== 'Selesai' && !scheduledOrderIds.has(o.id))
        .sort((a, b) =>
          `${a.deliveryDate} ${a.deliveryTime}`.localeCompare(`${b.deliveryDate} ${b.deliveryTime}`)
        ),
    [orders, scheduledOrderIds]
  );

  const targetDateValue =
    dateFilter === 'today' ? today : dateFilter === 'tomorrow' ? tomorrow : dateFilter === 'custom' ? customDate : null;

  const visibleSchedules = useMemo(() => {
    return schedules
      .filter((s) => {
        if (targetDateValue && s.date !== targetDateValue) return false;
        return orders.some((o) => o.id === s.orderId);
      })
      .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));
  }, [schedules, orders, targetDateValue]);

  // Group schedules by date for timeline rendering
  const groupedByDate = useMemo(() => {
    const groups = new Map<string, ProductionSchedule[]>();
    for (const s of visibleSchedules) {
      const list = groups.get(s.date) ?? [];
      list.push(s);
      groups.set(s.date, list);
    }
    return Array.from(groups.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [visibleSchedules]);

  return (
    <div className="space-y-6">
      {/* Unscheduled Orders Queue (UC-04 Main Flow 2) */}
      <section className="bg-white border border-stone-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-stone-900 flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-amber-700 shrink-0" />
              <span>Pesanan Belum Dijadwalkan ({unscheduledOrders.length})</span>
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Pilih pesanan untuk menentukan jam mulai dan memastikan tidak ada tahap pengerjaan yang bentrok.
            </p>
          </div>
          {unscheduledOrders.length > 0 && (
            <button
              type="button"
              onClick={() => onOpenScheduleModal(unscheduledOrders[0].id, null)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-rose-700 hover:bg-rose-800 text-white text-xs sm:text-sm font-medium rounded-lg cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Atur Jadwal Produksi</span>
            </button>
          )}
        </div>

        {unscheduledOrders.length === 0 ? (
          <div className="p-4 rounded-lg bg-emerald-50/60 border border-emerald-200 text-sm text-emerald-900 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>Semua pesanan aktif sudah memiliki jadwal pengerjaan.</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {unscheduledOrders.map((order) => {
              const orderItems = getOrderItems(order);
              const linkedRecipe = recipes.find((r) => r.id === orderItems[0]?.recipeId);
              return (
                <div
                  key={order.id}
                  className="p-3.5 rounded-lg border border-amber-200 bg-amber-50/45 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <CakeThumbnail
                      cakeName={orderItems[0]?.cakeName ?? order.cakeName}
                      category={linkedRecipe?.category}
                      className="w-11 h-11 rounded-lg border border-amber-200 shrink-0"
                    />
                    <div className="min-w-0">
                      <span className="text-sm font-semibold text-stone-900 block">
                        {orderItems.length > 1
                          ? `${orderItems.length} jenis kue`
                          : orderItems[0]?.cakeName ?? order.cakeName}{' '}
                        · <span className="font-mono tabular-nums">{order.quantity} pcs</span>
                      </span>
                      {orderItems.length > 1 && (
                        <p className="text-xs text-stone-700 mt-0.5 leading-snug">
                          {formatOrderItemsDetail(orderItems)}
                        </p>
                      )}
                      <p className="text-xs text-stone-600 mt-0.5 truncate">{order.customerName}</p>
                      <p className="text-xs text-stone-500 mt-0.5 tabular-nums">
                        Target serah: {formatDateIndo(order.deliveryDate)} · {order.deliveryTime}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenScheduleModal(order.id, null)}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-rose-800 bg-white border border-rose-200 hover:bg-rose-50 rounded-lg cursor-pointer"
                  >
                    <CalendarClock className="w-3.5 h-3.5" />
                    <span>Tetapkan Jam Mulai</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Date Filter Bar for Unified Schedule View (FR-10, UC-07) */}
      <section className="space-y-4">
        <div className="bg-white border border-stone-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-lg w-full sm:w-fit overflow-x-auto">
            {[
              { id: 'all', label: 'Semua Jadwal' },
              { id: 'today', label: 'Hari Ini' },
              { id: 'tomorrow', label: 'Besok' },
              { id: 'custom', label: 'Pilih Tanggal' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setDateFilter(tab.id as typeof dateFilter)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  dateFilter === tab.id
                    ? 'bg-white text-rose-800 shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {dateFilter === 'custom' && (
            <input
              type="date"
              aria-label="Pilih tanggal jadwal produksi"
              value={customDate}
              onChange={(e) => setCustomDate(e.target.value)}
              className="px-3 py-1.5 text-sm font-mono tabular-nums rounded-lg border border-stone-300 bg-white focus:outline-none focus:border-rose-700"
            />
          )}
        </div>

        {/* Empty State (UC-07 Alternative Flow 4a) */}
        {groupedByDate.length === 0 ? (
          <div className="bg-white border border-stone-200 rounded-xl p-10 text-center">
            <div className="w-12 h-12 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 flex items-center justify-center mx-auto mb-3">
              <CalendarCheck2 className="w-6 h-6" />
            </div>
            <p className="text-base font-semibold text-stone-900">
              Tidak ada jadwal produksi pada tampilan ini
            </p>
            <p className="text-sm text-stone-500 mt-1">
              Pesanan sudah selesai atau belum ada jadwal yang ditetapkan untuk tanggal tersebut.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {groupedByDate.map(([dateKey, daySchedules]) => {
              // Calculate timeline axis bounds for this day
              const minStart = Math.min(
                ...daySchedules.map((s) => timeToMinutes(s.startTime))
              );
              const maxEnd = Math.max(
                ...daySchedules.map((s) => timeToMinutes(s.endTime))
              );
              const axisStart = Math.floor(minStart / 60) * 60;
              const axisEnd = Math.max(axisStart + 120, Math.ceil(maxEnd / 60) * 60);
              const totalAxisSpan = Math.max(60, axisEnd - axisStart);

              const hourMarks: number[] = [];
              for (let m = axisStart; m <= axisEnd; m += 60) {
                hourMarks.push(m);
              }

              return (
                <div
                  key={dateKey}
                  className="bg-white border border-stone-200 rounded-xl overflow-hidden"
                >
                  <div className="px-5 py-3.5 border-b border-stone-200 bg-indigo-50/45 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-stone-900 flex items-center gap-2">
                      <CalendarCheck2 className="w-4 h-4 text-indigo-700 shrink-0" />
                      <span>Jadwal Produksi · {formatDateIndo(dateKey)}</span>
                    </h3>
                    <div className="flex items-center gap-4 text-xs text-stone-600">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600 inline-block" />
                        Bisa disambi
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Flame className="w-3.5 h-3.5 text-amber-600" />
                        Tidak dapat disambi
                      </span>
                    </div>
                  </div>

                  {/* Desktop Visual Timeline Axis */}
                  <div className="hidden lg:block px-5 pt-4 pb-2 border-b border-stone-100">
                    <div className="grid grid-cols-12 gap-4 items-center text-[11px] font-mono tabular-nums text-stone-400">
                      <div className="col-span-4 xl:col-span-3">Pesanan</div>
                      <div className="col-span-8 xl:col-span-9 relative h-5">
                        {hourMarks.map((m) => {
                          const leftPct = ((m - axisStart) / totalAxisSpan) * 100;
                          const label = `${String(Math.floor(m / 60)).padStart(2, '0')}:00`;
                          return (
                            <span
                              key={m}
                              style={{ left: `${leftPct}%` }}
                              className="absolute -translate-x-1/2"
                            >
                              {label}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Scheduled Order Rows */}
                  <div className="divide-y divide-stone-200">
                    {daySchedules.map((sch) => {
                      const order = orders.find((o) => o.id === sch.orderId);
                      if (!order) return null;
                      const orderItems = getOrderItems(order);
                      const recipe = recipes.find((r) => r.id === orderItems[0]?.recipeId);
                      const steps = computeOrderStepIntervals(
                        sch.startTime,
                        order,
                        recipes,
                        Math.max(15, timeToMinutes(sch.endTime) - timeToMinutes(sch.startTime))
                      );
                      const rowConflicts = detectScheduleConflicts({
                        orderId: order.id,
                        date: sch.date,
                        startTime: sch.startTime,
                        editingScheduleId: sch.id,
                        orders,
                        recipes,
                        schedules,
                      });

                      return (
                        <div key={sch.id} className="p-4 md:px-5 md:py-4 space-y-3">
                          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                            <div className="lg:col-span-4 xl:col-span-3 flex items-start gap-3 min-w-0">
                              <CakeThumbnail
                                cakeName={orderItems[0]?.cakeName ?? order.cakeName}
                                category={recipe?.category}
                                className="w-10 h-10 rounded-lg border border-stone-200 mt-0.5 shrink-0"
                              />
                              <div className="min-w-0 space-y-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-sm font-semibold text-stone-900">
                                    {orderItems.length > 1
                                      ? formatOrderItemsDetail(orderItems)
                                      : order.cakeName}
                                  </span>
                                  <span className="text-xs font-mono tabular-nums text-stone-500">
                                    {order.quantity} pcs
                                  </span>
                                </div>
                                <p className="text-xs text-stone-600 truncate">{order.customerName}</p>
                                <p className="text-xs font-mono tabular-nums text-stone-500 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                                  <span className="inline-flex items-center gap-1 whitespace-nowrap">
                                    <Clock className="w-3 h-3 text-indigo-600 shrink-0" />
                                    {sch.startTime}–{sch.endTime}
                                  </span>
                                  <span className="text-stone-300" aria-hidden="true">·</span>
                                  <span className="whitespace-nowrap">Antar {order.deliveryTime}</span>
                                </p>
                              </div>
                            </div>

                            {/* Visual Step Bar Track */}
                            <div className="lg:col-span-8 xl:col-span-9 min-w-0 space-y-2">
                              <div className="hidden md:block relative h-9 bg-stone-100 rounded-lg overflow-hidden border border-stone-200">
                                {steps.map((st) => {
                                  const leftPct = Math.max(
                                    0,
                                    ((st.startMin - axisStart) / totalAxisSpan) * 100
                                  );
                                  const widthPct = Math.max(
                                    4,
                                    ((st.endMin - st.startMin) / totalAxisSpan) * 100
                                  );
                                  return (
                                    <div
                                      key={st.step.id}
                                      title={`${st.step.title} (${st.startTime}–${st.endTime})${
                                        st.step.cannotMultitask ? ' · Tidak dapat disambi' : ''
                                      }`}
                                      style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                                      className={`absolute top-1 bottom-1 rounded px-1.5 flex items-center text-[11px] font-medium truncate border ${
                                        st.step.cannotMultitask
                                          ? 'bg-amber-400/95 border-amber-600/30 text-amber-950'
                                          : 'bg-emerald-600/90 border-emerald-800/20 text-white'
                                      }`}
                                    >
                                      <span className="truncate">{st.step.title}</span>
                                    </div>
                                  );
                                })}
                              </div>

                              {/* Step text breakdown (always visible on mobile & clear on desktop) */}
                              <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-stone-600">
                                {steps.map((st, idx) => (
                                  <span key={st.step.id} className="inline-flex items-center gap-1">
                                    <span className="font-mono tabular-nums text-stone-400">
                                      {idx + 1}.
                                    </span>
                                    <span
                                      className={
                                        st.step.cannotMultitask
                                          ? 'font-medium text-amber-800'
                                          : 'text-stone-700'
                                      }
                                    >
                                      {st.step.title}
                                    </span>
                                    <span className="font-mono tabular-nums text-stone-400">
                                      ({st.startTime}–{st.endTime})
                                    </span>
                                  </span>
                                ))}
                              </div>
                            </div>
                          </div>

                          {rowConflicts.length > 0 && (
                            <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-center gap-2">
                              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                              <span>
                                Bentrok tahap tidak dapat disambi dengan{' '}
                                <strong>{rowConflicts[0].otherOrder.cakeName}</strong> (
                                {rowConflicts[0].overlapStart}–{rowConflicts[0].overlapEnd}). Klik Ubah Jadwal untuk menyesuaikan.
                              </span>
                            </div>
                          )}

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <span className="text-xs text-stone-500">
                              {sch.notes ? `Catatan: ${sch.notes}` : `Status pesanan: ${order.status}`}
                            </span>
                            <div className="flex items-center gap-1.5">
                              {order.status !== 'Selesai' && (
                                <button
                                  type="button"
                                  onClick={() => setConfirmFinishOrder(order)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg cursor-pointer"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Tandai Selesai</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onOpenScheduleModal(order.id, sch)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-lg cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Ubah Jadwal</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteSchedule(sch.id)}
                                aria-label={`Hapus jadwal ${order.cakeName}`}
                                className="p-1.5 text-stone-400 hover:text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {confirmFinishOrder && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white w-full max-w-sm rounded-xl border border-stone-200 p-5 space-y-4">
            <h3 className="text-base font-semibold text-stone-900">Tandai Pesanan Selesai?</h3>
            <p className="text-sm text-stone-600">
              Pesanan <span className="font-semibold text-stone-900">{confirmFinishOrder.cakeName}</span> ({confirmFinishOrder.quantity} pcs) milik{' '}
              <span className="font-semibold text-stone-900">{confirmFinishOrder.customerName}</span> akan ditandai selesai.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmFinishOrder(null)}
                className="px-4 py-2 text-sm font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdateOrderStatus(confirmFinishOrder.id, 'Selesai');
                  setConfirmFinishOrder(null);
                }}
                className="px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer"
              >
                Ya, Tandai Selesai
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
