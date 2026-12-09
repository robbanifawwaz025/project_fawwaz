import { Order, OrderItem, Recipe } from '../types/bakery';

export function getOrderItems(
  order: Pick<Order, 'items' | 'recipeId' | 'cakeName' | 'quantity'>
): OrderItem[] {
  if (Array.isArray(order.items) && order.items.length > 0) {
    return order.items;
  }
  return [
    {
      id: 'item-legacy-1',
      recipeId: order.recipeId,
      cakeName: order.cakeName,
      quantity: Math.max(1, order.quantity || 1),
    },
  ];
}

export function summarizeOrderItems(items: OrderItem[]): {
  cakeName: string;
  quantity: number;
  recipeId?: string;
} {
  const safeItems = items.length > 0 ? items : [];
  const totalQty = safeItems.reduce((sum, item) => sum + Math.max(1, Math.round(item.quantity)), 0);
  const summaryName = safeItems.map((item) => item.cakeName.trim()).filter(Boolean).join(', ');
  return {
    cakeName: summaryName || 'Pesanan Kue',
    quantity: Math.max(1, totalQty),
    recipeId: safeItems[0]?.recipeId,
  };
}

export function formatOrderItemsDetail(items: OrderItem[]): string {
  return items.map((item) => `${item.cakeName} (${item.quantity} pcs)`).join(', ');
}

export function findRecipeForItem(item: OrderItem, recipes: Recipe[]): Recipe | undefined {
  if (item.recipeId) {
    const byId = recipes.find((r) => r.id === item.recipeId);
    if (byId) return byId;
  }
  const normalized = item.cakeName.trim().toLowerCase();
  if (!normalized) return undefined;
  return recipes.find((r) => r.name.trim().toLowerCase() === normalized);
}
