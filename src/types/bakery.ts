export type CakeCategory = 'Kue Basah' | 'Kue Kering' | 'Kue Bolu';

export type OrderSource = 'WhatsApp' | 'Datang Langsung' | 'Titipan Warung';

export type OrderStatus = 'Menunggu' | 'Diproses' | 'Selesai';

export interface Ingredient {
  id: string;
  name: string;
  amount: number;
  unit: string;
}

export interface RecipeStep {
  id: string;
  order: number;
  title: string;
  instruction: string;
  durationMinutes: number;
  cannotMultitask: boolean;
}

export interface Recipe {
  id: string;
  name: string;
  category: CakeCategory;
  yieldPcs: number;
  ingredients: Ingredient[];
  steps: RecipeStep[];
  notes?: string;
  updatedAt: string;
}

export interface OrderItem {
  id: string;
  recipeId?: string;
  cakeName: string;
  quantity: number;
}

export interface Order {
  id: string;
  customerName: string;
  contactOrNote?: string;
  source: OrderSource;
  items: OrderItem[];
  // Summary / backward-compatible fields derived from items
  recipeId?: string;
  cakeName: string;
  quantity: number;
  deliveryDate: string; // YYYY-MM-DD
  deliveryTime: string; // HH:mm
  status: OrderStatus;
  createdAt: string;
}

export interface ProductionSchedule {
  id: string;
  orderId: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  notes?: string;
}

export type NavTab = 'ringkasan' | 'pesanan' | 'resep' | 'jadwal' | 'belanja';
