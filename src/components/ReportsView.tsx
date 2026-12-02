import { Download, Printer } from 'lucide-react';
import { Product, ShopSettings, StockTransaction, Supplier } from '../types/inventory';
import { exportProductsCsv, exportTransactionsCsv } from '../utils/csvExport';
import { formatCurrency, getStockStatus } from '../utils/formatters';

interface ReportsViewProps {
  products: Product[];
  suppliers: Supplier[];
  transactions: StockTransaction[];
  settings: ShopSettings;
}

export function ReportsView({
  products,
  suppliers,
  transactions,
  settings,
}: ReportsViewProps) {
  const totalCostValuation = products.reduce(
    (sum, p) => sum + p.quantity * p.costPrice,
    0,
  );
  const totalRetailValuation = products.reduce(
    (sum, p) => sum + p.quantity * p.sellingPrice,
    0,
  );
  const potentialProfit = totalRetailValuation - totalCostValuation;
  const marginPct =
    totalRetailValuation > 0
      ? ((potentialProfit / totalRetailValuation) * 100).toFixed(1)
      : '0.0';

  const totalSalesRevenue = transactions
    .filter((t) => t.type === 'sale')
    .reduce((sum, t) => sum + t.totalAmount, 0);
  const totalPurchaseSpend = transactions
    .filter((t) => t.type === 'purchase')
    .reduce((sum, t) => sum + t.totalAmount, 0);

  const categoryBreakdown = Array.from(
    products.reduce((map, p) => {
      const current = map.get(p.category) ?? {
        skus: 0,
        units: 0,
        costValue: 0,
        retailValue: 0,
        alerts: 0,
      };
      const isAlert = getStockStatus(p) !== 'in_stock' ? 1 : 0;
      map.set(p.category, {
        skus: current.skus + 1,
        units: current.units + p.quantity,
        costValue: current.costValue + p.quantity * p.costPrice,
        retailValue: current.retailValue + p.quantity * p.sellingPrice,
        alerts: current.alerts + isAlert,
      });
      return map;
    }, new Map<string, { skus: number; units: number; costValue: number; retailValue: number; alerts: number }>()),
  )
    .map(([category, stats]) => ({ category, ...stats }))
    .sort((a, b) => b.retailValue - a.retailValue);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Inventory Valuation &amp; Reports
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Financial stock summary, category breakdown, and downloadable CSV records for{' '}
            {settings.shopName}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 no-print shrink-0">
          <button
            type="button"
            onClick={() => exportProductsCsv(products, suppliers)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
            <span>Inventory CSV</span>
          </button>

          <button
            type="button"
            onClick={() => exportTransactionsCsv(transactions)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
            <span>Transactions CSV</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors whitespace-nowrap"
          >
            <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* Valuation Metrics */}
      <div className="bg-white border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Stock Cost Valuation</div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {formatCurrency(totalCostValuation, settings.currencySymbol)}
          </div>
          <div className="mt-1 text-xs text-slate-500">Capital invested in current shelf stock</div>
        </div>
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Stock Retail Valuation</div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {formatCurrency(totalRetailValuation, settings.currencySymbol)}
          </div>
          <div className="mt-1 text-xs text-slate-500">Projected gross sales value</div>
        </div>
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Expected Gross Margin</div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-emerald-700">
            {formatCurrency(potentialProfit, settings.currencySymbol)}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {marginPct}% average retail margin
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Ledger Cash Flow</div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {formatCurrency(totalSalesRevenue, settings.currencySymbol)}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            Restocks {formatCurrency(totalPurchaseSpend, settings.currencySymbol)}
          </div>
        </div>
      </div>

      {/* Category Summary Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="text-base font-semibold text-slate-900">
            Category Valuation Breakdown
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Consolidated inventory quantities, cost basis, and retail margin by product category
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                <th className="py-3 px-5">Category</th>
                <th className="py-3 px-4 text-right">Products</th>
                <th className="py-3 px-4 text-right">Total Units</th>
                <th className="py-3 px-4 text-right">Cost Value</th>
                <th className="py-3 px-4 text-right">Retail Value</th>
                <th className="py-3 px-4 text-right">Est. Profit</th>
                <th className="py-3 px-5 text-right">Low-Stock Items</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {categoryBreakdown.map((row) => (
                <tr key={row.category} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-5 font-medium text-slate-900">{row.category}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">
                    {row.skus}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900">
                    {row.units}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">
                    {formatCurrency(row.costValue, settings.currencySymbol)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-slate-900">
                    {formatCurrency(row.retailValue, settings.currencySymbol)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700">
                    {formatCurrency(row.retailValue - row.costValue, settings.currencySymbol)}
                  </td>
                  <td
                    className={`py-3 px-5 text-right font-mono tabular-nums font-medium ${
                      row.alerts > 0 ? 'text-amber-700' : 'text-slate-500'
                    }`}
                  >
                    {row.alerts}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* SDG 8 & System Scope Context */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <h3 className="text-base font-semibold text-slate-900">
          About This System &amp; SDG 8 Alignment
        </h3>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed max-w-4xl">
          The Smart Stock &amp; Inventory Management System replaces manual paper notebooks and
          error-prone spreadsheets with an accurate, real-time web application built in React. Every
          purchase and sale automatically recalculates shelf stock, highlights low-stock thresholds
          early, and produces exportable inventory reports—supporting Sustainable Development Goal
          (SDG) 8: Decent Work and Economic Growth by reducing wastage and improving small-shop
          operational productivity.
        </p>
      </section>
    </div>
  );
}
