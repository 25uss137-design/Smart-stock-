/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Info, X } from 'lucide-react';
import { AccessView } from './components/AccessView';
import { AlertsView } from './components/AlertsView';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';
import { LoginView } from './components/LoginView';
import { OverviewView } from './components/OverviewView';
import { ProductFormModal } from './components/ProductFormModal';
import { ProductsView } from './components/ProductsView';
import { ReportsView } from './components/ReportsView';
import { SettingsModal } from './components/SettingsModal';
import { Sidebar } from './components/Sidebar';
import { SuppliersView } from './components/SuppliersView';
import { TopBar } from './components/TopBar';
import { TransactionModal } from './components/TransactionModal';
import { TransactionsView } from './components/TransactionsView';
import { useAuthAndRole } from './hooks/useAuthAndRole';
import { useFirestoreInventory } from './hooks/useFirestoreInventory';
import {
  NavSection,
  Product,
  ProductFormValues,
  TransactionFormValues,
  TransactionType,
} from './types/inventory';
import { getStockStatus } from './utils/formatters';

interface TransactionModalState {
  open: boolean;
  type: TransactionType;
  productId?: string;
  quantity?: number;
}

export default function App() {
  const {
    firebaseUser,
    authReady,
    profileLoading,
    userProfile,
    isRealAdmin,
    effectiveRole,
    allUsers,
    authError,
    accessNotice,
    dismissAccessNotice,
    signInWithRole,
    signOutUser,
    toggleAdminPreviewMode,
    grantAdminRole,
    revokeAdminRole,
    toggleUserStatus,
  } = useAuthAndRole();

  const {
    products,
    suppliers,
    transactions,
    settings,
    loading: inventoryLoading,
    addProduct,
    updateProduct,
    deleteProduct,
    recordTransaction,
    addSupplier,
    updateSupplier,
    deleteSupplier,
    updateSettings,
  } = useFirestoreInventory({
    user: firebaseUser,
    authReady,
    userProfile,
    isRealAdmin,
  });

  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [txnModal, setTxnModal] = useState<TransactionModalState>({
    open: false,
    type: 'sale',
  });

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  // If an admin switches to Staff preview while viewing an admin-only tab, redirect to overview
  useEffect(() => {
    if (effectiveRole !== 'admin' && (activeSection === 'reports' || activeSection === 'access')) {
      setActiveSection('overview');
    }
  }, [effectiveRole, activeSection]);

  const alertCount = useMemo(
    () => products.filter((p) => getStockStatus(p) !== 'in_stock').length,
    [products],
  );

  const existingCategories = useMemo(() => {
    const cats = new Set(products.map((p) => p.category));
    return Array.from(cats).sort();
  }, [products]);

  if (!authReady || profileLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-xl px-6 py-5 text-sm text-slate-600">
          Loading Smart Stock workspace...
        </div>
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <LoginView
        onSignIn={signInWithRole}
        authError={authError}
        loading={profileLoading}
      />
    );
  }

  if (userProfile?.status === 'disabled' && !isRealAdmin) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4">
          <h1 className="text-lg font-bold text-slate-900">Account Disabled</h1>
          <p className="text-sm text-slate-600">
            Your staff account ({userProfile.email}) has been disabled by the shop Admin. Contact
            the shop owner to restore access.
          </p>
          <button
            type="button"
            onClick={() => void signOutUser()}
            className="px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  const handleOpenAddProduct = () => {
    if (effectiveRole !== 'admin') return;
    setEditingProduct(null);
    setProductModalOpen(true);
  };

  const handleOpenEditProduct = (product: Product) => {
    if (effectiveRole !== 'admin') return;
    setEditingProduct(product);
    setProductModalOpen(true);
  };

  const handleSaveProduct = async (values: ProductFormValues, productId?: string) => {
    if (effectiveRole !== 'admin') return;
    if (productId) {
      await updateProduct(productId, values);
      setToastMessage(`Updated "${values.name}"`);
    } else {
      await addProduct(values);
      setToastMessage(`Added "${values.name}" to inventory`);
    }
  };

  const handleConfirmDelete = async (productId: string) => {
    if (effectiveRole !== 'admin') return;
    const name = deletingProduct?.name ?? 'product';
    await deleteProduct(productId);
    setDeletingProduct(null);
    setToastMessage(`Removed "${name}" from catalog`);
  };

  const handleOpenTransaction = (
    type: TransactionType = 'sale',
    product?: Product,
    quantity = 1,
  ) => {
    setTxnModal({
      open: true,
      type,
      productId: product?.id,
      quantity,
    });
  };

  const handleSubmitTransaction = async (values: TransactionFormValues) => {
    const result = await recordTransaction(values);
    if (result.ok && result.productName !== undefined && result.newStock !== undefined) {
      const verb = values.type === 'sale' ? 'Sale recorded' : 'Restock recorded';
      setToastMessage(`${verb}: ${result.productName} (Stock: ${result.newStock})`);
    }
    return result;
  };

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        alertCount={alertCount}
        settings={settings}
        userProfile={userProfile}
        isRealAdmin={isRealAdmin}
        effectiveRole={effectiveRole}
        onTogglePreviewRole={toggleAdminPreviewMode}
        onOpenSettings={() => setSettingsOpen(true)}
        onSignOut={() => void signOutUser()}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          activeSection={activeSection}
          effectiveRole={effectiveRole}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenTransactionModal={() => handleOpenTransaction('sale')}
          onOpenAddProductModal={handleOpenAddProduct}
        />

        <main className="flex-1 overflow-y-auto">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6">
            {accessNotice && (
              <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex items-center justify-between gap-4 text-xs sm:text-sm text-slate-700">
                <div className="flex items-center gap-2.5">
                  <Info className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
                  <span>{accessNotice}</span>
                </div>
                <button
                  type="button"
                  onClick={dismissAccessNotice}
                  className="p-1 text-slate-400 hover:text-slate-700 rounded"
                  aria-label="Dismiss notice"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {inventoryLoading ? (
              <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
                Synchronizing shop inventory...
              </div>
            ) : (
              <>
                {activeSection === 'overview' && (
                  <OverviewView
                    products={products}
                    suppliers={suppliers}
                    transactions={transactions}
                    settings={settings}
                    effectiveRole={effectiveRole}
                    onNavigate={setActiveSection}
                    onQuickRestock={(product) => {
                      const target = Math.max(product.reorderLevel * 2, 10);
                      const suggested = Math.max(1, target - product.quantity);
                      handleOpenTransaction('purchase', product, suggested);
                    }}
                    onQuickSale={(product) => handleOpenTransaction('sale', product, 1)}
                  />
                )}

                {activeSection === 'products' && (
                  <ProductsView
                    products={products}
                    suppliers={suppliers}
                    settings={settings}
                    effectiveRole={effectiveRole}
                    onAddProduct={handleOpenAddProduct}
                    onEditProduct={handleOpenEditProduct}
                    onDeleteProduct={setDeletingProduct}
                    onQuickTransaction={(product, type) =>
                      handleOpenTransaction(
                        type,
                        product,
                        type === 'purchase'
                          ? Math.max(1, Math.max(product.reorderLevel * 2, 10) - product.quantity)
                          : 1,
                      )
                    }
                  />
                )}

                {activeSection === 'transactions' && (
                  <TransactionsView
                    transactions={transactions}
                    settings={settings}
                    onNewTransaction={(type) => handleOpenTransaction(type)}
                  />
                )}

                {activeSection === 'alerts' && (
                  <AlertsView
                    products={products}
                    suppliers={suppliers}
                    settings={settings}
                    onRestock={(product, suggestedQty) =>
                      handleOpenTransaction('purchase', product, suggestedQty)
                    }
                  />
                )}

                {activeSection === 'suppliers' && (
                  <SuppliersView
                    suppliers={suppliers}
                    products={products}
                    settings={settings}
                    effectiveRole={effectiveRole}
                    onAddSupplier={(data) => {
                      void addSupplier(data).then(() =>
                        setToastMessage(`Added supplier "${data.name}"`),
                      );
                    }}
                    onUpdateSupplier={(id, data) => {
                      void updateSupplier(id, data).then(() =>
                        setToastMessage(`Updated supplier "${data.name}"`),
                      );
                    }}
                    onDeleteSupplier={(id) => {
                      void deleteSupplier(id).then(() =>
                        setToastMessage('Removed supplier from directory'),
                      );
                    }}
                  />
                )}

                {activeSection === 'reports' && effectiveRole === 'admin' && (
                  <ReportsView
                    products={products}
                    suppliers={suppliers}
                    transactions={transactions}
                    settings={settings}
                  />
                )}

                {activeSection === 'access' && effectiveRole === 'admin' && (
                  <AccessView
                    currentUserUid={firebaseUser.uid}
                    users={allUsers}
                    onGrantAdmin={async (uid) => {
                      await grantAdminRole(uid);
                      setToastMessage('Granted Admin privileges');
                    }}
                    onRevokeAdmin={async (uid) => {
                      await revokeAdminRole(uid);
                      setToastMessage('Updated account to Staff User');
                    }}
                    onToggleStatus={async (uid, nextStatus) => {
                      await toggleUserStatus(uid, nextStatus);
                      setToastMessage(
                        nextStatus === 'active'
                          ? 'Activated user account'
                          : 'Disabled user account',
                      );
                    }}
                  />
                )}
              </>
            )}
          </div>
        </main>
      </div>

      {/* Modals */}
      <ProductFormModal
        open={productModalOpen}
        editingProduct={editingProduct}
        suppliers={suppliers}
        settings={settings}
        existingCategories={existingCategories}
        onClose={() => setProductModalOpen(false)}
        onSave={(values, productId) => void handleSaveProduct(values, productId)}
      />

      <DeleteConfirmModal
        product={deletingProduct}
        onCancel={() => setDeletingProduct(null)}
        onConfirm={(id) => void handleConfirmDelete(id)}
      />

      <TransactionModal
        open={txnModal.open}
        products={products}
        suppliers={suppliers}
        settings={settings}
        initialType={txnModal.type}
        initialProductId={txnModal.productId}
        initialQuantity={txnModal.quantity}
        onClose={() => setTxnModal((prev) => ({ ...prev, open: false }))}
        onSubmit={handleSubmitTransaction}
      />

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        onClose={() => setSettingsOpen(false)}
        onSave={async (next) => {
          await updateSettings(next);
          setToastMessage('Saved shop profile settings');
        }}
      />

      {/* Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-3 rounded-lg shadow-lg border border-slate-800 flex items-center gap-3 max-w-sm"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
          <span className="text-xs sm:text-sm font-medium">{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="p-1 text-slate-400 hover:text-white rounded"
            aria-label="Dismiss notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
