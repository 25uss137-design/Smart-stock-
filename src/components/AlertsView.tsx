import { CheckCircle2, PackagePlus } from 'lucide-react';
import { Product, ShopSettings, Supplier } from '../types/inventory';
import { formatCurrency, getStockStatus } from '../utils/formatters';
import { StockStatusLabel } from './StockStatusLabel';

interface AlertsViewProps {
  products: Product[];
  suppliers: Supplier[];
  settings: ShopSettings;
  onRestock: (product: Product, suggestedQty: number) => void;
}

export function AlertsView({
  products,
  suppliers,
  settings,
  onRestock,
}: AlertsViewProps) {
  const supplierMap = new Map(suppliers.map((s) => [s.id, s]));

  const alertItems = products
    .filter((p) => getStockStatus(p) !== 'in_stock')
    .sort((a, b) => a.quantity - b.quantity);

  const outOfStockCount = alertItems.filter((p) => p.quantity <= 0).length;
  const lowStockCount = alertItems.length - outOfStockCount;

  const estimatedRestockSpend = alertItems.reduce((sum, p) => {
    const targetQty = Math.max(p.reorderLevel * 2, 10);
    const needed = Math.max(0, targetQty - p.quantity);
    return sum + needed * p.costPrice;
  }, 0);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
          Low-Stock &amp; Reorder Alerts
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Real-time inventory monitoring to prevent stockouts and missed customer sales
        </p>
      </div>

      {/* Alert Summary Bar */}
      <div className="bg-white border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Out of Stock</div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-red-700">
            {outOfStockCount}
          </div>
          <div className="mt-1 text-xs text-slate-500">Immediate restock required</div>
        </div>
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Low Stock</div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-amber-700">
            {lowStockCount}
          </div>
          <div className="mt-1 text-xs text-slate-500">At or below reorder threshold</div>
        </div>
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Estimated Restock Cost</div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {formatCurrency(estimatedRestockSpend, settings.currencySymbol)}
          </div>
          <div className="mt-1 text-xs text-slate-500">To replenish to 2x safety stock</div>
        </div>
      </div>

      {/* Alert List */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {alertItems.length === 0 ? (
          <div className="p-12 text-center">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" aria-hidden="true" />
            <p className="mt-3 text-base font-semibold text-slate-900">
              All inventory levels are healthy
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Every product is currently above its configured reorder threshold.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                  <th className="py-3 px-5">Product &amp; SKU</th>
                  <th className="py-3 px-4">Supplier Contact</th>
                  <th className="py-3 px-4 text-right">Current Stock</th>
                  <th className="py-3 px-4 text-right">Reorder At</th>
                  <th className="py-3 px-4 text-right">Suggested Order</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {alertItems.map((product) => {
                  const supplier = supplierMap.get(product.supplierId);
                  const status = getStockStatus(product);
                  const targetQty = Math.max(product.reorderLevel * 2, 10);
                  const suggestedOrder = Math.max(1, targetQty - product.quantity);

                  return (
                    <tr key={product.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="font-medium text-slate-900">{product.name}</div>
                        <div className="text-xs text-slate-500 font-mono">
                          {product.sku} · {product.category}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        {supplier ? (
                          <div>
                            <div className="text-slate-800 font-medium">{supplier.name}</div>
                            <div className="text-xs text-slate-500 font-mono">
                              {supplier.phone} · {supplier.leadTimeDays}d lead
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-400">Unassigned</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {product.quantity} {product.unit}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-500">
                        {product.reorderLevel} {product.unit}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                        +{suggestedOrder} {product.unit}
                        <div className="text-xs text-slate-500">
                          {formatCurrency(suggestedOrder * product.costPrice, settings.currencySymbol)}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <StockStatusLabel status={status} />
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => onRestock(product, suggestedOrder)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap"
                        >
                          <PackagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Restock Now</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
