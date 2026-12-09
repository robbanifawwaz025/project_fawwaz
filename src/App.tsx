import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppShell } from './components/AppShell';
import { BackupRestoreModal } from './components/BackupRestoreModal';
import { DashboardView } from './components/DashboardView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OrderFormModal } from './components/OrderFormModal';
import { OrdersView } from './components/OrdersView';
import { RecipeFormModal } from './components/RecipeFormModal';
import { RecipesView } from './components/RecipesView';
import { ScheduleFormModal } from './components/ScheduleFormModal';
import { ScheduleView } from './components/ScheduleView';
import { ShoppingListView } from './components/ShoppingListView';
import { useBakeryStore } from './hooks/useBakeryStore';
import { NavTab, Order, ProductionSchedule, Recipe } from './types/bakery';

function BakeryApp() {
  const {
    orders,
    recipes,
    schedules,
    checkedIngredients,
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
  } = useBakeryStore();

  const [activeTab, setActiveTab] = useState<NavTab>('ringkasan');
  const [backupModalOpen, setBackupModalOpen] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeTab]);

  // Order Modal State
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);

  // Recipe Modal & Detail State
  const [recipeModalOpen, setRecipeModalOpen] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);
  const [prefillRecipeName, setPrefillRecipeName] = useState<string | undefined>(undefined);
  const [selectedRecipeIdForDetail, setSelectedRecipeIdForDetail] = useState<string | null>(null);

  // Schedule Modal State
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [scheduleTargetOrderId, setScheduleTargetOrderId] = useState<string | null>(null);
  const [editingSchedule, setEditingSchedule] = useState<ProductionSchedule | null>(null);

  const unscheduledCount = useMemo(() => {
    const scheduledIds = new Set(schedules.map((s) => s.orderId));
    return orders.filter((o) => o.status !== 'Selesai' && !scheduledIds.has(o.id)).length;
  }, [orders, schedules]);

  const handleOpenAddOrder = useCallback(() => {
    setEditingOrder(null);
    setOrderModalOpen(true);
  }, []);

  const handleOpenEditOrder = useCallback((order: Order) => {
    setEditingOrder(order);
    setOrderModalOpen(true);
  }, []);

  const handleSaveOrder = useCallback(
    (data: Omit<Order, 'id' | 'createdAt'>, editingId?: string) => {
      if (editingId) {
        updateOrder(editingId, data);
      } else {
        addOrder(data);
      }
    },
    [addOrder, updateOrder]
  );

  const handleOpenAddRecipe = useCallback((prefillName?: string) => {
    setEditingRecipe(null);
    setPrefillRecipeName(prefillName);
    setRecipeModalOpen(true);
  }, []);

  const handleOpenEditRecipe = useCallback((recipe: Recipe) => {
    setEditingRecipe(recipe);
    setPrefillRecipeName(undefined);
    setRecipeModalOpen(true);
  }, []);

  const handleSaveRecipe = useCallback(
    (data: Omit<Recipe, 'id' | 'updatedAt'>, editingId?: string) => {
      if (editingId) {
        updateRecipe(editingId, data);
      } else {
        addRecipe(data);
      }
    },
    [addRecipe, updateRecipe]
  );

  const handleOpenScheduleModal = useCallback(
    (orderId?: string | null, schedule?: ProductionSchedule | null) => {
      setScheduleTargetOrderId(orderId ?? null);
      setEditingSchedule(schedule ?? null);
      setScheduleModalOpen(true);
    },
    []
  );

  const handleOpenRecipeDetail = useCallback((recipeId: string) => {
    setSelectedRecipeIdForDetail(recipeId);
    setActiveTab('resep');
  }, []);

  const handleCreateMissingRecipe = useCallback((cakeName: string) => {
    setActiveTab('resep');
    setEditingRecipe(null);
    setPrefillRecipeName(cakeName);
    setRecipeModalOpen(true);
  }, []);

  return (
    <AppShell
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onQuickAddOrder={handleOpenAddOrder}
      onOpenBackupModal={() => setBackupModalOpen(true)}
      unscheduledCount={unscheduledCount}
    >
      {activeTab === 'ringkasan' && (
        <DashboardView
          orders={orders}
          recipes={recipes}
          schedules={schedules}
          checkedIngredients={checkedIngredients}
          onNavigate={setActiveTab}
          onScheduleOrder={(orderId) => handleOpenScheduleModal(orderId, null)}
          onOpenRecipe={handleOpenRecipeDetail}
        />
      )}

      {activeTab === 'pesanan' && (
        <OrdersView
          orders={orders}
          recipes={recipes}
          schedules={schedules}
          onAddOrder={handleOpenAddOrder}
          onEditOrder={handleOpenEditOrder}
          onDeleteOrder={deleteOrder}
          onChangeStatus={updateOrderStatus}
          onScheduleOrder={(orderId) => handleOpenScheduleModal(orderId, null)}
          onOpenRecipe={handleOpenRecipeDetail}
        />
      )}

      {activeTab === 'resep' && (
        <RecipesView
          recipes={recipes}
          initialSelectedRecipeId={selectedRecipeIdForDetail}
          onClearInitialSelected={() => setSelectedRecipeIdForDetail(null)}
          onAddRecipe={handleOpenAddRecipe}
          onEditRecipe={handleOpenEditRecipe}
          onDeleteRecipe={deleteRecipe}
        />
      )}

      {activeTab === 'jadwal' && (
        <ScheduleView
          orders={orders}
          recipes={recipes}
          schedules={schedules}
          onOpenScheduleModal={handleOpenScheduleModal}
          onDeleteSchedule={deleteSchedule}
          onUpdateOrderStatus={updateOrderStatus}
        />
      )}

      {activeTab === 'belanja' && (
        <ShoppingListView
          orders={orders}
          recipes={recipes}
          checkedIngredients={checkedIngredients}
          onToggleChecked={toggleIngredientChecked}
          onResetChecks={resetShoppingChecks}
          onCreateMissingRecipe={handleCreateMissingRecipe}
        />
      )}

      {/* Modals */}
      <OrderFormModal
        isOpen={orderModalOpen}
        editingOrder={editingOrder}
        recipes={recipes}
        onClose={() => setOrderModalOpen(false)}
        onSave={handleSaveOrder}
      />

      <RecipeFormModal
        isOpen={recipeModalOpen}
        editingRecipe={editingRecipe}
        initialCakeName={prefillRecipeName}
        onClose={() => setRecipeModalOpen(false)}
        onSave={handleSaveRecipe}
      />

      <ScheduleFormModal
        isOpen={scheduleModalOpen}
        initialOrderId={scheduleTargetOrderId}
        editingSchedule={editingSchedule}
        orders={orders}
        recipes={recipes}
        schedules={schedules}
        onClose={() => setScheduleModalOpen(false)}
        onSave={upsertSchedule}
      />

      <BackupRestoreModal
        isOpen={backupModalOpen}
        ordersCount={orders.length}
        recipesCount={recipes.length}
        schedulesCount={schedules.length}
        onClose={() => setBackupModalOpen(false)}
        onExportBackup={exportBackup}
        onRestoreBackup={restoreBackup}
      />
    </AppShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BakeryApp />
    </ErrorBoundary>
  );
}
