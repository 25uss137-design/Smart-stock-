import { useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Download, Plus, Search } from 'lucide-react';
import { ShopSettings, StockTransaction, TransactionType } from '../types/inventory';
import { exportTransactionsCsv } from '../utils/csvExport';
import { formatCurrency, formatDateTime } from '../utils/formatters';

interface TransactionsViewProps {
  transactions: StockTransaction[];
  settings: ShopSettings;
  onNewTransaction: (type: TransactionType) => void;
}

type TypeFilter = 'all' | TransactionType;

export function TransactionsView({
  transactions,
  settings,
  onNewTransaction,
}: TransactionsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((txn) => {
      if (typeFilter !== 'all' && txn.type !== typeFilter) return false;
      if (!q) return true;
      return (
        txn.productName.toLowerCase().includes(q) ||
        txn.productSku.toLowerCase().includes(q) ||
        txn.partyName.toLowerCase().includes(q) ||
        txn.referenceNo.toLowerCase().includes(q)
      );
    });
  }, [transactions, searchQuery, typeFilter]);

  const totalSales = transactions
    .filter((t) => t.type === 'sale')
    .reduce((sum, t) => sum + t.totalAmount, 0);
  const totalPurchases = transactions
    .filter((t) => t.type === 'purchase')
    .reduce((sum, t) => sum + t.totalAmount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Purchases &amp; Sales Ledger
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Automatic stock adjustments logged on every shop sale and supplier restock
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => exportTransactionsCsv(filtered)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={() => onNewTransaction('sale')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>New Entry</span>
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="bg-white border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Total Transactions</div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {transactions.length}
          </div>
          <div className="mt-1 text-xs text-slate-500">Recorded inventory movements</div>
        </div>
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Total Sales Volume</div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {formatCurrency(totalSales, settings.currencySymbol)}
          </div>
          <div className="mt-1 text-xs text-slate-500">Customer counter &amp; bulk sales</div>
        </div>
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Total Purchase Spend</div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-teal-800">
            {formatCurrency(totalPurchases, settings.currencySymbol)}
          </div>
          <div className="mt-1 text-xs text-slate-500">Supplier stock replenishments</div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by product, invoice/PO number, or party..."
            aria-label="Search transactions"
            className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
          />
        </div>

        <div
          className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto"
          role="group"
          aria-label="Filter by transaction type"
        >
          {(
            [
              { id: 'all', label: 'All Movements' },
              { id: 'sale', label: 'Sales' },
              { id: 'purchase', label: 'Purchases' },
            ] as { id: TypeFilter; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTypeFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                typeFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Ledger Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            No transactions match your current filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                  <th className="py-3 px-5 whitespace-nowrap">Type &amp; Ref</th>
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">Customer / Supplier</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Qty Change</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Stock Audit</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Amount</th>
                  <th className="py-3 px-5 text-right whitespace-nowrap">Date &amp; Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filtered.map((txn) => {
                  const isPurchase = txn.type === 'purchase';
                  return (
                    <tr key={txn.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5 font-medium">
                          {isPurchase ? (
                            <ArrowDownLeft
                              className="w-4 h-4 text-emerald-600 shrink-0"
                              aria-hidden="true"
                            />
                          ) : (
                            <ArrowUpRight
                              className="w-4 h-4 text-slate-600 shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          <span className={isPurchase ? 'text-emerald-700' : 'text-slate-900'}>
                            {isPurchase ? 'Purchase' : 'Sale'}
                          </span>
                        </div>
                        <div className="text-xs font-mono text-slate-500">{txn.referenceNo}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-slate-900">{txn.productName}</div>
                        <div className="text-xs font-mono text-slate-500">{txn.productSku}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="text-slate-700">{txn.partyName}</div>
                        {txn.note && <div className="text-xs text-slate-500">{txn.note}</div>}
                      </td>
                      <td
                        className={`py-3.5 px-4 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                          isPurchase ? 'text-emerald-700' : 'text-slate-900'
                        }`}
                      >
                        {isPurchase ? '+' : '-'}
                        {txn.quantity}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                        {txn.previousStock} → <span className="font-semibold text-slate-900">{txn.newStock}</span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                        {formatCurrency(txn.totalAmount, settings.currencySymbol)}
                      </td>
                      <td className="py-3.5 px-5 text-right text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
                        {formatDateTime(txn.timestamp)}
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
