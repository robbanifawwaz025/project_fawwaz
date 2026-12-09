import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ChefHat,
  ClipboardList,
  Clock,
  Search,
  ShoppingBasket,
} from 'lucide-react';
import { getLocalDateString } from '../data/seedData';
import { NavTab, Order, ProductionSchedule, Recipe } from '../types/bakery';
import { HERO_BAKERY_IMAGE } from '../utils/cakeVisuals';
import { formatOrderItemsDetail, getOrderItems } from '../utils/orderItems';
import { detectScheduleConflicts, formatDateIndo } from '../utils/scheduling';
import { calculateShoppingList } from '../utils/shopping';
import { CakeThumbnail } from './CakeThumbnail';

interface DashboardViewProps {
  orders: Order[];
  recipes: Recipe[];
  schedules: ProductionSchedule[];
  checkedIngredients: Record<string, boolean>;
  onNavigate: (tab: NavTab) => void;
  onScheduleOrder: (orderId: string) => void;
  onOpenRecipe: (recipeId: string) => void;
}

export function DashboardView({
  orders,
  recipes,
  schedules,
  checkedIngredients,
  onNavigate,
  onScheduleOrder,
  onOpenRecipe,
}: DashboardViewProps) {
  const today = getLocalDateString(0);
  const [quickRecipeQuery, setQuickRecipeQuery] = useState('');

  const activeOrders = useMemo(
    () => orders.filter((o) => o.status !== 'Selesai'),
    [orders]
  );

  const scheduledOrderIds = useMemo(
    () => new Set(schedules.map((s) => s.orderId)),
    [schedules]
  );

  const unscheduledOrders = useMemo(
    () => activeOrders.filter((o) => !scheduledOrderIds.has(o.id)),
    [activeOrders, scheduledOrderIds]
  );

  const todaySchedules = useMemo(
    () =>
      schedules
        .filter((s) => s.date === today && orders.some((o) => o.id === s.orderId))
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [schedules, today, orders]
  );

  const shoppingSummary = useMemo(
    () => calculateShoppingList(activeOrders, recipes),
    [activeOrders, recipes]
  );

  const unboughtItemsCount = useMemo(
    () =>
      shoppingSummary.items.filter(
        (item) => !checkedIngredients[`active::${item.key}`]
      ).length,
    [shoppingSummary.items, checkedIngredients]
  );

  const anyScheduleConflicts = useMemo(() => {
    for (const s of schedules) {
      const conflicts = detectScheduleConflicts({
        orderId: s.orderId,
        date: s.date,
        startTime: s.startTime,
        editingScheduleId: s.id,
        orders,
        recipes,
        schedules,
      });
      if (conflicts.length > 0) return true;
    }
    return false;
  }, [schedules, orders, recipes]);

  const matchingQuickRecipes = useMemo(() => {
    const q = quickRecipeQuery.trim().toLowerCase();
    if (!q) return [];
    return recipes.filter((r) => r.name.toLowerCase().includes(q)).slice(0, 5);
  }, [recipes, quickRecipeQuery]);

  const upcomingOrders = useMemo(() => {
    return [...activeOrders]
      .sort((a, b) =>
        `${a.deliveryDate} ${a.deliveryTime}`.localeCompare(`${b.deliveryDate} ${b.deliveryTime}`)
      )
      .slice(0, 5);
  }, [activeOrders]);

  const recipeCategoryById = useMemo(() => {
    const map = new Map<string, Recipe['category']>();
    for (const r of recipes) {
      map.set(r.id, r.category);
    }
    return map;
  }, [recipes]);

  return (
    <div className="space-y-6">
      {/* Appetizing Bakery Hero Banner */}
      <section className="relative rounded-xl overflow-hidden border border-stone-200 bg-stone-900">
        <img
          src={HERO_BAKERY_IMAGE}
          alt="Aneka kue basah dan bolu buatan Dapur Bu Ratna"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-stone-950/90 via-rose-950/75 to-amber-900/35" />
        <div className="relative z-10 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-xl">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-amber-200">
              <ChefHat className="w-4 h-4 shrink-0" />
              <span>Dapur Produksi · {formatDateIndo(today)}</span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
              Siap Memanggang & Mengatur Pesanan Hari Ini
            </h2>
            <p className="text-xs sm:text-sm text-stone-200 leading-relaxed">
              Ada <span className="font-mono font-semibold text-white">{activeOrders.length}</span> pesanan aktif dan{' '}
              <span className="font-mono font-semibold text-white">{todaySchedules.length}</span> jadwal produksi hari ini.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('jadwal')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-medium rounded-lg transition-colors cursor-pointer"
            >
              <CalendarClock className="w-3.5 h-3.5" />
              <span>Jadwal Produksi</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('resep')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-amber-50 hover:bg-white text-stone-900 text-xs font-medium rounded-lg transition-colors cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-amber-700" />
              <span>Buku Resep</span>
            </button>
          </div>
        </div>
      </section>

      {/* 4-Column Operational KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => onNavigate('pesanan')}
          className="text-left bg-white border border-rose-200/80 hover:border-rose-300 rounded-xl p-4 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-stone-600">Pesanan Aktif</p>
            <span className="w-7 h-7 rounded-lg bg-rose-50 border border-rose-100 text-rose-700 flex items-center justify-center shrink-0">
              <ClipboardList className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-rose-800 mt-1">
            {activeOrders.length}
          </p>
          <p className="text-xs text-stone-500 mt-1 tabular-nums">
            Total {activeOrders.reduce((s, o) => s + o.quantity, 0)} pcs kue
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('jadwal')}
          className={`text-left bg-white rounded-xl p-4 transition-colors cursor-pointer border ${
            unscheduledOrders.length > 0
              ? 'border-amber-200/90 hover:border-amber-300'
              : 'border-emerald-200/80 hover:border-emerald-300'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-stone-600">Belum Dijadwalkan</p>
            <span
              className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 ${
                unscheduledOrders.length > 0
                  ? 'bg-amber-50 border-amber-100 text-amber-700'
                  : 'bg-emerald-50 border-emerald-100 text-emerald-700'
              }`}
            >
              <CalendarClock className="w-4 h-4" />
            </span>
          </div>
          <p
            className={`text-2xl font-bold font-mono tabular-nums mt-1 ${
              unscheduledOrders.length > 0 ? 'text-amber-700' : 'text-emerald-700'
            }`}
          >
            {unscheduledOrders.length}
          </p>
          <p className="text-xs text-stone-500 mt-1">
            {unscheduledOrders.length > 0 ? 'Perlu atur jam mulai' : 'Semua sudah terjadwal'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('jadwal')}
          className="text-left bg-white border border-indigo-200/80 hover:border-indigo-300 rounded-xl p-4 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-stone-600">Produksi Hari Ini</p>
            <span className="w-7 h-7 rounded-lg bg-indigo-50 border border-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-indigo-800 mt-1">
            {todaySchedules.length}
          </p>
          <p className="text-xs text-stone-500 mt-1">
            {anyScheduleConflicts ? 'Ada tahap bentrok' : 'Jadwal aman'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('belanja')}
          className="text-left bg-white border border-emerald-200/80 hover:border-emerald-300 rounded-xl p-4 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-stone-600">Bahan Perlu Dibeli</p>
            <span className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <ShoppingBasket className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-emerald-800 mt-1">
            {unboughtItemsCount}
          </p>
          <p className="text-xs text-stone-500 mt-1 tabular-nums">
            Dari {shoppingSummary.items.length} total bahan
          </p>
        </button>
      </section>

      {/* Quick Recipe Search Bar (T-02 quick access) */}
      <section className="bg-white border border-stone-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-stone-900">Cari Cepat Resep Kue</h2>
          <button
            type="button"
            onClick={() => onNavigate('resep')}
            className="text-xs font-medium text-rose-700 hover:underline inline-flex items-center gap-1 cursor-pointer w-fit"
          >
            <span>Lihat semua {recipes.length} resep</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={quickRecipeQuery}
            onChange={(e) => setQuickRecipeQuery(e.target.value)}
            placeholder="Ketik nama kue (mis. Pie Susu, Pastel, Kue Lumpur)..."
            aria-label="Cari cepat resep kue"
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg border border-stone-300 bg-white focus:outline-none focus:border-rose-700 focus:ring-2 focus:ring-rose-700/20"
          />
        </div>
        {quickRecipeQuery.trim() && (
          <div className="border border-stone-200 rounded-lg divide-y divide-stone-100">
            {matchingQuickRecipes.length === 0 ? (
              <div className="p-3 text-xs text-stone-500">
                Resep "{quickRecipeQuery}" tidak ditemukan di buku resep digital.
              </div>
            ) : (
              matchingQuickRecipes.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => onOpenRecipe(r.id)}
                  className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-rose-50/40 cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <CakeThumbnail
                      cakeName={r.name}
                      category={r.category}
                      className="w-9 h-9 rounded-lg border border-stone-200"
                    />
                    <div className="min-w-0">
                      <span className="text-sm font-medium text-stone-900 truncate block">
                        {r.name}
                      </span>
                      <span className="text-xs text-stone-500">
                        {r.category} · {r.yieldPcs} pcs
                      </span>
                    </div>
                  </div>
                  <span className="text-xs font-medium text-rose-700 shrink-0">Buka Resep</span>
                </button>
              ))
            )}
          </div>
        )}
      </section>

      {/* Main 2-Column Operational Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* Left: Today's Production Schedule & Unscheduled Alert */}
        <section className="bg-white border border-stone-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-stone-900">
              Jadwal Produksi Hari Ini
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('jadwal')}
              className="text-xs font-medium text-indigo-700 hover:underline cursor-pointer"
            >
              Buka Jadwal Lengkap
            </button>
          </div>

          {anyScheduleConflicts && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              <span>Terdapat tahap produksi yang bertabrakan. Periksa halaman Jadwal Produksi.</span>
            </div>
          )}

          {todaySchedules.length === 0 ? (
            <p className="text-sm text-stone-500 py-4">
              Belum ada produksi yang dijadwalkan untuk hari ini ({formatDateIndo(today)}).
            </p>
          ) : (
            <ul className="divide-y divide-stone-100">
              {todaySchedules.map((sch) => {
                const order = orders.find((o) => o.id === sch.orderId);
                if (!order) return null;
                return (
                  <li key={sch.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <CakeThumbnail
                        cakeName={order.cakeName}
                        category={order.recipeId ? recipeCategoryById.get(order.recipeId) : undefined}
                        className="w-10 h-10 rounded-lg border border-stone-200"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-stone-900 truncate">
                          {order.cakeName}{' '}
                          <span className="font-mono tabular-nums font-normal text-stone-500">
                            ({order.quantity} pcs)
                          </span>
                        </p>
                        <p className="text-xs text-stone-500 truncate">
                          {order.customerName} · Antar pukul {order.deliveryTime}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="inline-flex items-center gap-1 text-xs font-mono tabular-nums font-semibold text-indigo-700">
                        <Clock className="w-3.5 h-3.5" />
                        {sch.startTime}–{sch.endTime}
                      </span>
                      <div className="text-[11px] text-stone-500">{order.status}</div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {unscheduledOrders.length > 0 && (
            <div className="pt-3 border-t border-stone-200 space-y-2">
              <p className="text-xs font-semibold text-amber-800">
                Menunggu Jadwal ({unscheduledOrders.length} pesanan)
              </p>
              <div className="space-y-2">
                {unscheduledOrders.slice(0, 3).map((ord) => {
                  const ordItems = getOrderItems(ord);
                  return (
                  <div
                    key={ord.id}
                    className="p-2.5 rounded-lg bg-amber-50/70 border border-amber-200 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CakeThumbnail
                        cakeName={ordItems[0]?.cakeName ?? ord.cakeName}
                        category={ordItems[0]?.recipeId ? recipeCategoryById.get(ordItems[0].recipeId) : undefined}
                        className="w-9 h-9 rounded-lg border border-amber-200 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-stone-900 truncate">
                          {ordItems.length > 1
                            ? formatOrderItemsDetail(ordItems)
                            : `${ord.cakeName} (${ord.quantity} pcs)`}
                        </p>
                        <p className="text-[11px] text-stone-600 truncate">
                          {ord.customerName} · Serah {formatDateIndo(ord.deliveryDate)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onScheduleOrder(ord.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 text-xs font-medium rounded-lg cursor-pointer shrink-0"
                    >
                      <CalendarClock className="w-3.5 h-3.5" />
                      <span>Jadwalkan</span>
                    </button>
                  </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Right: Upcoming Orders & Quick Shopping Status */}
        <section className="bg-white border border-stone-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-stone-900">
              Antrean Pesanan Terdekat
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('pesanan')}
              className="text-xs font-medium text-rose-700 hover:underline cursor-pointer"
            >
              Kelola Semua
            </button>
          </div>

          {upcomingOrders.length === 0 ? (
            <div className="py-4 text-sm text-stone-500 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700" />
              <span>Belum ada pesanan aktif saat ini.</span>
            </div>
          ) : (
            <ul className="divide-y divide-stone-100">
              {upcomingOrders.map((ord) => (
                <li key={ord.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <CakeThumbnail
                      cakeName={ord.cakeName}
                      category={ord.recipeId ? recipeCategoryById.get(ord.recipeId) : undefined}
                      className="w-10 h-10 rounded-lg border border-stone-200"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-stone-900 truncate">
                        {ord.customerName}
                      </p>
                      <p className="text-xs text-stone-500 truncate">
                        {ord.cakeName} · <span className="font-mono tabular-nums">{ord.quantity} pcs</span> ·{' '}
                        {ord.source}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-medium text-stone-900 tabular-nums">
                      {formatDateIndo(ord.deliveryDate)}
                    </p>
                    <p className="text-xs font-mono tabular-nums text-stone-500">
                      Pukul {ord.deliveryTime}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="pt-3 border-t border-stone-200 flex items-center justify-between gap-3">
            <div className="text-xs text-stone-600">
              <span className="font-semibold text-stone-900">Persiapan Belanja:</span>{' '}
              <span className="font-mono tabular-nums">{unboughtItemsCount}</span> bahan belum ditandai dibeli
            </div>
            <button
              type="button"
              onClick={() => onNavigate('belanja')}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-medium rounded-lg cursor-pointer shrink-0"
            >
              <ShoppingBasket className="w-3.5 h-3.5" />
              <span>Buka Daftar Belanja</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
