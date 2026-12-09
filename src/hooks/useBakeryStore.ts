import { useCallback, useEffect, useState } from 'react';
import {
  createInitialOrders,
  createInitialSchedules,
  getLocalDateString,
  INITIAL_RECIPES,
} from '../data/seedData';
import { Order, OrderItem, OrderStatus, ProductionSchedule, Recipe } from '../types/bakery';
import { getOrderItems, summarizeOrderItems } from '../utils/orderItems';

const STORAGE_KEY = 'dapur_bu_ratna_state_v1';

interface BakeryStorageState {
  orders: Order[];
  recipes: Recipe[];
  schedules: ProductionSchedule[];
  checkedIngredients: Record<string, boolean>;
}

export interface BakeryBackupFile {
  app: 'dapur-bu-ratna';
  version: number;
  exportedAt: string;
  data: BakeryStorageState;
}

export function parseBakeryBackupJson(rawText: string): BakeryBackupFile {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('Format file bukan JSON yang valid.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Isi file cadangan tidak valid.');
  }

  const obj = parsed as Record<string, unknown>;
  const dataObj = (obj.data && typeof obj.data === 'object' ? obj.data : obj) as Partial<BakeryStorageState>;

  if (!Array.isArray(dataObj.orders) || !Array.isArray(dataObj.recipes)) {
    throw new Error('File cadangan tidak memiliki daftar pesanan atau resep yang sesuai.');
  }

  return {
    app: 'dapur-bu-ratna',
    version: typeof obj.version === 'number' ? obj.version : 2,
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
    data: {
      orders: dataObj.orders.map((o) => normalizeOrder(o as Order)),
      recipes: dataObj.recipes as Recipe[],
      schedules: Array.isArray(dataObj.schedules) ? (dataObj.schedules as ProductionSchedule[]) : [],
      checkedIngredients:
        dataObj.checkedIngredients && typeof dataObj.checkedIngredients === 'object'
          ? (dataObj.checkedIngredients as Record<string, boolean>)
          : {},
    },
  };
}

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
}

function createSeedState(): BakeryStorageState {
  return {
    orders: createInitialOrders(),
    recipes: INITIAL_RECIPES,
    schedules: createInitialSchedules(),
    checkedIngredients: {},
  };
}

function normalizeOrder(raw: Order): Order {
  const items = getOrderItems(raw).map((item, idx) => ({
    id: sanitizeId(item.id || `item-${raw.id}-${idx + 1}`),
    recipeId: item.recipeId?.trim() ? item.recipeId.trim().slice(0, 128) : undefined,
    cakeName: (item.cakeName || '').trim().slice(0, 120) || 'Pesanan Kue',
    quantity: Math.min(100000, Math.max(1, Math.round(Number(item.quantity) || 1))),
  }));
  const summary = summarizeOrderItems(items);
  return {
    ...raw,
    items,
    recipeId: summary.recipeId,
    cakeName: summary.cakeName,
    quantity: summary.quantity,
  };
}

function loadInitialState(): BakeryStorageState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createSeedState();
    }
    const parsed = JSON.parse(raw) as Partial<BakeryStorageState>;
    return {
      orders: Array.isArray(parsed.orders)
        ? parsed.orders.map(normalizeOrder)
        : createInitialOrders(),
      recipes: Array.isArray(parsed.recipes) ? parsed.recipes : INITIAL_RECIPES,
      schedules: Array.isArray(parsed.schedules) ? parsed.schedules : createInitialSchedules(),
      checkedIngredients:
        parsed.checkedIngredients && typeof parsed.checkedIngredients === 'object'
          ? parsed.checkedIngredients
          : {},
    };
  } catch {
    return createSeedState();
  }
}

export function useBakeryStore() {
  const [state, setState] = useState<BakeryStorageState>(() => loadInitialState());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors silently
    }
  }, [state]);

  const sanitizeItems = (rawItems: OrderItem[] | undefined, fallback: { recipeId?: string; cakeName: string; quantity: number }): OrderItem[] => {
    const source = Array.isArray(rawItems) && rawItems.length > 0
      ? rawItems
      : [{ id: `item-${Date.now()}-0`, ...fallback }];
    return source.slice(0, 30).map((item, idx) => ({
      id: sanitizeId(item.id || `item-${Date.now()}-${idx}`),
      recipeId: item.recipeId?.trim() ? item.recipeId.trim().slice(0, 128) : undefined,
      cakeName: item.cakeName.trim().slice(0, 120),
      quantity: Math.min(100000, Math.max(1, Math.round(item.quantity))),
    }));
  };

  const addOrder = useCallback((input: Omit<Order, 'id' | 'createdAt'>) => {
    const items = sanitizeItems(input.items, {
      recipeId: input.recipeId,
      cakeName: input.cakeName,
      quantity: input.quantity,
    });
    const summary = summarizeOrderItems(items);

    const newOrder: Order = {
      id: sanitizeId(`ord-${Date.now()}`),
      customerName: input.customerName.trim().slice(0, 120),
      source: input.source,
      items,
      cakeName: summary.cakeName,
      quantity: summary.quantity,
      deliveryDate: input.deliveryDate.slice(0, 10),
      deliveryTime: input.deliveryTime.slice(0, 5),
      status: input.status,
      contactOrNote: input.contactOrNote?.trim() ? input.contactOrNote.trim().slice(0, 500) : undefined,
      recipeId: summary.recipeId,
      createdAt: getLocalDateString(0),
    };

    setState((prev) => ({
      ...prev,
      orders: [newOrder, ...prev.orders],
    }));
  }, []);

  const updateOrder = useCallback((id: string, updates: Omit<Order, 'id' | 'createdAt'>) => {
    const items = sanitizeItems(updates.items, {
      recipeId: updates.recipeId,
      cakeName: updates.cakeName,
      quantity: updates.quantity,
    });
    const summary = summarizeOrderItems(items);

    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((ord) =>
        ord.id === id
          ? {
              ...ord,
              customerName: updates.customerName.trim().slice(0, 120),
              source: updates.source,
              items,
              cakeName: summary.cakeName,
              quantity: summary.quantity,
              deliveryDate: updates.deliveryDate.slice(0, 10),
              deliveryTime: updates.deliveryTime.slice(0, 5),
              status: updates.status,
              contactOrNote: updates.contactOrNote?.trim()
                ? updates.contactOrNote.trim().slice(0, 500)
                : undefined,
              recipeId: summary.recipeId,
            }
          : ord
      ),
    }));
  }, []);

  const updateOrderStatus = useCallback((id: string, status: OrderStatus) => {
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((ord) => (ord.id === id ? { ...ord, status } : ord)),
    }));
  }, []);

  const deleteOrder = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      orders: prev.orders.filter((ord) => ord.id !== id),
      schedules: prev.schedules.filter((sch) => sch.orderId !== id),
    }));
  }, []);

  const addRecipe = useCallback((input: Omit<Recipe, 'id' | 'updatedAt'>) => {
    const recipeId = sanitizeId(`resep-${Date.now()}`);
    const newRecipe: Recipe = {
      id: recipeId,
      name: input.name.trim().slice(0, 120),
      category: input.category,
      yieldPcs: Math.min(10000, Math.max(1, Math.round(input.yieldPcs))),
      ingredients: input.ingredients.slice(0, 50).map((ing, idx) => ({
        id: sanitizeId(ing.id || `ing-${Date.now()}-${idx}`),
        name: ing.name.trim().slice(0, 100),
        amount: Number(ing.amount),
        unit: ing.unit.trim().slice(0, 30),
      })),
      steps: input.steps.slice(0, 30).map((st, idx) => ({
        id: sanitizeId(st.id || `stp-${Date.now()}-${idx}`),
        order: idx + 1,
        title: st.title.trim().slice(0, 120),
        instruction: st.instruction.trim().slice(0, 500),
        durationMinutes: Math.max(1, Math.round(Number(st.durationMinutes))),
        cannotMultitask: Boolean(st.cannotMultitask),
      })),
      notes: input.notes?.trim() ? input.notes.trim().slice(0, 1000) : undefined,
      updatedAt: getLocalDateString(0),
    };

    const normalizedName = newRecipe.name.toLowerCase();

    setState((prev) => ({
      ...prev,
      recipes: [newRecipe, ...prev.recipes],
      orders: prev.orders.map((ord) => {
        if (ord.status === 'Selesai') return ord;
        const currentItems = getOrderItems(ord);
        let changed = false;
        const updatedItems = currentItems.map((item) => {
          if (!item.recipeId && item.cakeName.trim().toLowerCase() === normalizedName) {
            changed = true;
            return { ...item, recipeId };
          }
          return item;
        });
        if (!changed) return ord;
        const summary = summarizeOrderItems(updatedItems);
        return {
          ...ord,
          items: updatedItems,
          recipeId: summary.recipeId,
          cakeName: summary.cakeName,
          quantity: summary.quantity,
        };
      }),
    }));
  }, []);

  const updateRecipe = useCallback((id: string, updates: Omit<Recipe, 'id' | 'updatedAt'>) => {
    setState((prev) => ({
      ...prev,
      recipes: prev.recipes.map((rec) =>
        rec.id === id
          ? {
              ...rec,
              name: updates.name.trim().slice(0, 120),
              category: updates.category,
              yieldPcs: Math.min(10000, Math.max(1, Math.round(updates.yieldPcs))),
              ingredients: updates.ingredients.slice(0, 50),
              steps: updates.steps.slice(0, 30),
              notes: updates.notes?.trim() ? updates.notes.trim().slice(0, 1000) : undefined,
              updatedAt: getLocalDateString(0),
            }
          : rec
      ),
    }));
  }, []);

  const deleteRecipe = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      recipes: prev.recipes.filter((rec) => rec.id !== id),
    }));
  }, []);

  const upsertSchedule = useCallback(
    (input: Omit<ProductionSchedule, 'id'> & { id?: string }) => {
      setState((prev) => {
        const existing = prev.schedules.find(
          (s) => s.id === input.id || s.orderId === input.orderId
        );
        const scheduleItem: ProductionSchedule = {
          id: existing ? existing.id : sanitizeId(`sch-${Date.now()}`),
          orderId: sanitizeId(input.orderId),
          date: input.date.slice(0, 10),
          startTime: input.startTime.slice(0, 5),
          endTime: input.endTime.slice(0, 5),
          notes: input.notes?.trim() ? input.notes.trim().slice(0, 500) : undefined,
        };

        const nextSchedules = existing
          ? prev.schedules.map((s) => (s.id === existing.id ? scheduleItem : s))
          : [...prev.schedules, scheduleItem];

        const nextOrders = prev.orders.map((ord) =>
          ord.id === input.orderId && ord.status === 'Menunggu'
            ? { ...ord, status: 'Diproses' as OrderStatus }
            : ord
        );

        return {
          ...prev,
          schedules: nextSchedules,
          orders: nextOrders,
        };
      });
    },
    []
  );

  const deleteSchedule = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      schedules: prev.schedules.filter((s) => s.id !== id),
    }));
  }, []);

  const toggleIngredientChecked = useCallback((key: string) => {
    setState((prev) => {
      const next = { ...prev.checkedIngredients };
      if (next[key]) {
        delete next[key];
      } else {
        next[key] = true;
      }
      return {
        ...prev,
        checkedIngredients: next,
      };
    });
  }, []);

  const resetShoppingChecks = useCallback(() => {
    setState((prev) => ({
      ...prev,
      checkedIngredients: {},
    }));
  }, []);

  const exportBackup = useCallback((): BakeryBackupFile => {
    return {
      app: 'dapur-bu-ratna',
      version: 2,
      exportedAt: new Date().toISOString(),
      data: state,
    };
  }, [state]);

  const restoreBackup = useCallback((backup: BakeryBackupFile) => {
    setState({
      orders: backup.data.orders.map(normalizeOrder),
      recipes: backup.data.recipes,
      schedules: backup.data.schedules,
      checkedIngredients: backup.data.checkedIngredients,
    });
  }, []);

  return {
    orders: state.orders,
    recipes: state.recipes,
    schedules: state.schedules,
    checkedIngredients: state.checkedIngredients,
    dataLoading: false,
    addOrder,
    updateOrder,
    updateOrderStatus,
    deleteOrder,
    addRecipe,
    updateRecipe,
    deleteRecipe,
    upsertSchedule,
    deleteSchedule,
    toggleIngredientChecked,
    resetShoppingChecks,
    exportBackup,
    restoreBackup,
  };
}
