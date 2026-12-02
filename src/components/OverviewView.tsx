import { ArrowDownLeft, ArrowUpRight, ChevronRight } from 'lucide-react';
import {
  NavSection,
  Product,
  ShopSettings,
  StockTransaction,
  Supplier,
  UserRole,
} from '../types/inventory';
import {
  formatCurrency,
  formatDateTime,
  getStockStatus,
} from '../utils/formatters';
import { StockStatusLabel } from './StockStatusLabel';

interface OverviewViewProps {
  products: Product[];
  suppliers: Supplier[];
  transactions: StockTransaction[];
  settings: ShopSettings;
  effectiveRole: UserRole;
  onNavigate: (section: NavSection) => void;
  onQuickRestock: (product: Product) => void;
  onQuickSale: (product: Product) => void;
}

export function OverviewView({
  products,
  suppliers,
  transactions,
  settings,
  effectiveRole,
  onNavigate,
  onQuickRestock,
  onQuickSale,
}: OverviewViewProps) {
  const isAdmin = effectiveRole === 'admin';
  const totalProducts = products.length;
  const totalUnits = products.reduce((sum, item) => sum + item.quantity, 0);
  const totalCostValue = products.reduce(
    (sum, item) => sum + item.quantity * item.costPrice,
    0,
  );
  const totalRetailValue = products.reduce(
    (sum, item) => sum + item.quantity * item.sellingPrice,
    0,
  );

  const alertProducts = products.filter(
    (item) => getStockStatus(item) !== 'in_stock',
  );
  const outOfStockCount = products.filter(
    (item) => getStockStatus(item) === 'out_of_stock',
  ).length;
  const lowStockCount = alertProducts.length - outOfStockCount;

  const totalSalesAmount = transactions
    .filter((t) => t.type === 'sale')
    .reduce((sum, t) => sum + t.totalAmount, 0);
  const totalPurchaseAmount = transactions
    .filter((t) => t.type === 'purchase')
    .reduce((sum, t) => sum + t.totalAmount, 0);

  const categoryTotals = Array.from(
    products.reduce((map, product) => {
      const prev = map.get(product.category) ?? { count: 0, units: 0, value: 0 };
      map.set(product.category, {
        count: prev.count + 1,
        units: prev.units + product.quantity,
        value: prev.value + product.quantity * product.sellingPrice,
      });
      return map;
    }, new Map<string, { count: number; units: number; value: number }>()),
  )
    .map(([category, stats]) => ({ category, ...stats }))
    .sort((a, b) => b.value - a.value);

  const maxCategoryValue = Math.max(...categoryTotals.map((c) => c.value), 1);
  const supplierMap = new Map(suppliers.map((s) => [s.id, s.name]));

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Shop Stock Summary
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {settings.shopName} · {suppliers.length} active suppliers ·{' '}
            {isAdmin ? 'Admin Operations' : 'Counter Staff Operations'}
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={() => onNavigate('reports')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap self-start sm:self-auto"
          >
            <span>View Inventory Reports</span>
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* KPI Strip */}
      <section
        aria-label="Key inventory metrics"
        className="bg-white border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200"
      >
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Inventory Retail Value</div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {formatCurrency(totalRetailValue, settings.currencySymbol)}
          </div>
          <div className="mt-1.5 text-xs text-slate-500 font-mono tabular-nums">
            {isAdmin
              ? `Cost basis ${formatCurrency(totalCostValue, settings.currencySymbol)}`
              : `${totalProducts} active shelf items`}
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Catalog &amp; Units on Hand</div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {totalUnits.toLocaleString()} units
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            Across <span className="font-mono tabular-nums font-medium text-slate-700">{totalProducts}</span> tracked products
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('alerts')}
          className="p-5 text-left hover:bg-slate-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-600"
        >
          <div className="text-xs font-medium text-slate-500">Stock Alerts</div>
          <div
            className={`mt-2 text-2xl font-bold font-mono tabular-nums ${
              alertProducts.length > 0 ? 'text-amber-700' : 'text-emerald-700'
            }`}
          >
            {alertProducts.length} items
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            {outOfStockCount} out of stock · {lowStockCount} low stock
          </div>
        </button>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Recorded Sales Revenue</div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {formatCurrency(totalSalesAmount, settings.currencySymbol)}
          </div>
          <div className="mt-1.5 text-xs text-slate-500 font-mono tabular-nums">
            Purchases {formatCurrency(totalPurchaseAmount, settings.currencySymbol)}
          </div>
        </div>
      </section>

      {/* Low-stock items needing immediate attention */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Restock Attention Queue
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Products currently at or below their minimum reorder threshold
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('alerts')}
            className="text-xs font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap"
          >
            All Alerts ({alertProducts.length})
          </button>
        </div>

        {alertProducts.length === 0 ? (
          <div className="px-5 py-8 text-center text-sm text-slate-500">
            All products are stocked above their reorder thresholds.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-5">Product</th>
                  <th className="py-2.5 px-4">Supplier</th>
                  <th className="py-2.5 px-4 text-right">On Hand</th>
                  <th className="py-2.5 px-4 text-right">Reorder At</th>
                  <th className="py-2.5 px-4">Availability</th>
                  <th className="py-2.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {alertProducts.slice(0, 5).map((product) => {
                  const status = getStockStatus(product);
                  return (
                    <tr key={product.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-5">
                        <div className="font-medium text-slate-900">{product.name}</div>
                        <div className="text-xs text-slate-500 font-mono">
                          {product.sku} · {product.category}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {supplierMap.get(product.supplierId) ?? 'Unassigned'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {product.quantity} {product.unit}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-500">
                        {product.reorderLevel} {product.unit}
                      </td>
                      <td className="py-3 px-4">
                        <StockStatusLabel status={status} />
                      </td>
                      <td className="py-3 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => onQuickRestock(product)}
                          className="px-3 py-1.5 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-md transition-colors whitespace-nowrap"
                        >
                          Restock
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Two-column analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Stock Value by Category
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Retail valuation across product groups
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('products')}
              className="text-xs font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap"
            >
              Browse Catalog
            </button>
          </div>

          <div className="mt-4 space-y-4 flex-1">
            {categoryTotals.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">
                No categories available yet.
              </p>
            ) : (
              categoryTotals.map((cat) => {
                const widthPct = Math.max(6, Math.round((cat.value / maxCategoryValue) * 100));
                return (
                  <div key={cat.category} className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2 text-sm">
                      <span className="font-medium text-slate-800 truncate">
                        {cat.category}
                      </span>
                      <span className="font-mono tabular-nums text-xs text-slate-700 shrink-0">
                        {formatCurrency(cat.value, settings.currencySymbol)}
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-teal-700 rounded-full transition-all duration-300"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                    <div className="text-xs text-slate-500 font-mono tabular-nums">
                      {cat.count} products · {cat.units} units in stock
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Recent Purchases &amp; Sales
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Latest automatic stock balance updates
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('transactions')}
              className="text-xs font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap"
            >
              Full Ledger
            </button>
          </div>

          {transactions.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No stock transactions recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-200 flex-1">
              {transactions.slice(0, 6).map((txn) => {
                const isPurchase = txn.type === 'purchase';
                return (
                  <div
                    key={txn.id}
                    className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={`mt-0.5 p-1.5 rounded-md border shrink-0 ${
                          isPurchase
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                            : 'bg-slate-50 border-slate-200 text-slate-700'
                        }`}
                      >
                        {isPurchase ? (
                          <ArrowDownLeft className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 truncate">
                          {txn.productName}
                        </div>
                        <div className="text-xs text-slate-500 truncate">
                          {isPurchase ? 'Purchase' : 'Sale'} · {txn.partyName} ·{' '}
                          <span className="font-mono">{txn.referenceNo}</span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div
                        className={`text-sm font-mono tabular-nums font-semibold ${
                          isPurchase ? 'text-emerald-700' : 'text-slate-900'
                        }`}
                      >
                        {isPurchase ? '+' : '-'}
                        {txn.quantity} units
                      </div>
                      <div className="text-xs text-slate-500 font-mono tabular-nums">
                        {formatCurrency(txn.totalAmount, settings.currencySymbol)} ·{' '}
                        {formatDateTime(txn.timestamp).split(',')[0]}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {products.length > 0 && (
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 text-xs text-slate-600">
              <span>Quick counter action:</span>
              <button
                type="button"
                onClick={() => onQuickSale(products[0])}
                className="font-medium text-slate-700 hover:text-slate-900 underline underline-offset-2"
              >
                Log sale for {products[0].sku}
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
