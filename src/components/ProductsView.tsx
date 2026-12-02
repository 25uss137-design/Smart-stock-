import { useMemo, useState } from 'react';
import {
  ArrowDownUp,
  Download,
  Edit3,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { Product, ShopSettings, StockStatus, Supplier, UserRole } from '../types/inventory';
import { exportProductsCsv } from '../utils/csvExport';
import { formatCurrency, getStockStatus } from '../utils/formatters';
import { StockStatusLabel } from './StockStatusLabel';

interface ProductsViewProps {
  products: Product[];
  suppliers: Supplier[];
  settings: ShopSettings;
  effectiveRole: UserRole;
  onAddProduct: () => void;
  onEditProduct: (product: Product) => void;
  onDeleteProduct: (product: Product) => void;
  onQuickTransaction: (product: Product, type: 'sale' | 'purchase') => void;
}

type SortField = 'name' | 'quantity' | 'sellingPrice';
type StatusFilter = 'all' | StockStatus;

export function ProductsView({
  products,
  suppliers,
  settings,
  effectiveRole,
  onAddProduct,
  onEditProduct,
  onDeleteProduct,
  onQuickTransaction,
}: ProductsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortAsc, setSortAsc] = useState(true);

  const isAdmin = effectiveRole === 'admin';

  const supplierMap = useMemo(
    () => new Map(suppliers.map((s) => [s.id, s.name])),
    [suppliers],
  );

  const categories = useMemo(() => {
    const set = new Set(products.map((p) => p.category));
    return ['all', ...Array.from(set).sort()];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return products
      .filter((product) => {
        if (categoryFilter !== 'all' && product.category !== categoryFilter) {
          return false;
        }
        const status = getStockStatus(product);
        if (statusFilter !== 'all' && status !== statusFilter) {
          return false;
        }
        if (!query) return true;
        const supplierName = (supplierMap.get(product.supplierId) ?? '').toLowerCase();
        return (
          product.name.toLowerCase().includes(query) ||
          product.sku.toLowerCase().includes(query) ||
          product.category.toLowerCase().includes(query) ||
          supplierName.includes(query)
        );
      })
      .sort((a, b) => {
        let comparison = 0;
        if (sortField === 'name') {
          comparison = a.name.localeCompare(b.name);
        } else if (sortField === 'quantity') {
          comparison = a.quantity - b.quantity;
        } else {
          comparison = a.sellingPrice - b.sellingPrice;
        }
        return sortAsc ? comparison : -comparison;
      });
  }, [products, searchQuery, categoryFilter, statusFilter, sortField, sortAsc, supplierMap]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc((prev) => !prev);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Products Catalog
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {isAdmin
              ? `Search, edit, or adjust stock levels across ${products.length} store items`
              : `Search ${products.length} store items and record counter sales or restocks`}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => exportProductsCsv(filteredProducts, suppliers)}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
                <span>Export CSV</span>
              </button>

              <button
                type="button"
                onClick={onAddProduct}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>New Product</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by product name, SKU, category, or supplier..."
              aria-label="Search products"
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'all' ? 'All Categories' : cat}
              </option>
            ))}
          </select>
        </div>

        {/* Segmented status filter */}
        <div
          className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start lg:self-auto overflow-x-auto max-w-full"
          role="group"
          aria-label="Filter by stock status"
        >
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'in_stock', label: 'In Stock' },
              { id: 'low_stock', label: 'Low Stock' },
              { id: 'out_of_stock', label: 'Out of Stock' },
            ] as { id: StatusFilter; label: string }[]
          ).map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Product Data Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {products.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-base font-medium text-slate-900">No products in inventory yet</p>
            <p className="mt-1 text-sm text-slate-500">
              {isAdmin
                ? 'Add your first shop product to start tracking quantities, suppliers, and sales.'
                : 'An Admin has not added any products to the store catalog yet.'}
            </p>
            {isAdmin && (
              <button
                type="button"
                onClick={onAddProduct}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Add First Product</span>
              </button>
            )}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-base font-medium text-slate-900">No matching products found</p>
            <p className="mt-1 text-sm text-slate-500">
              Try clearing your search query or switching the category/status filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setCategoryFilter('all');
                setStatusFilter('all');
              }}
              className="mt-4 px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                  <th className="py-3 px-5">
                    <button
                      type="button"
                      onClick={() => toggleSort('name')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 whitespace-nowrap"
                    >
                      <span>Product &amp; SKU</span>
                      <ArrowDownUp className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="py-3 px-4 whitespace-nowrap">Category</th>
                  <th className="py-3 px-4 whitespace-nowrap">Supplier</th>
                  {isAdmin && <th className="py-3 px-4 text-right whitespace-nowrap">Cost</th>}
                  <th className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('sellingPrice')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 whitespace-nowrap"
                    >
                      <span>Selling Price</span>
                      <ArrowDownUp className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('quantity')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 whitespace-nowrap"
                    >
                      <span>Stock Qty</span>
                      <ArrowDownUp className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="py-3 px-4 whitespace-nowrap">Status</th>
                  <th className="py-3 px-5 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredProducts.map((product) => {
                  const status = getStockStatus(product);
                  return (
                    <tr
                      key={product.id}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="py-3 px-5">
                        <div className="font-medium text-slate-900">{product.name}</div>
                        <div className="text-xs font-mono text-slate-500">
                          {product.sku}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                        {product.category}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {supplierMap.get(product.supplierId) ?? 'Unassigned'}
                      </td>
                      {isAdmin && (
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-500 whitespace-nowrap">
                          {formatCurrency(product.costPrice, settings.currencySymbol)}
                        </td>
                      )}
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                        {formatCurrency(product.sellingPrice, settings.currencySymbol)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <span className="font-mono tabular-nums font-semibold text-slate-900">
                          {product.quantity}
                        </span>{' '}
                        <span className="text-xs text-slate-500">{product.unit}</span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <StockStatusLabel status={status} />
                      </td>
                      <td className="py-3 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onQuickTransaction(product, 'sale')}
                            disabled={product.quantity <= 0}
                            className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed rounded-md transition-colors"
                          >
                            Sale
                          </button>
                          <button
                            type="button"
                            onClick={() => onQuickTransaction(product, 'purchase')}
                            className="px-2.5 py-1 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-md transition-colors"
                          >
                            Restock
                          </button>
                          {isAdmin && (
                            <>
                              <button
                                type="button"
                                onClick={() => onEditProduct(product)}
                                aria-label={`Edit ${product.name}`}
                                className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteProduct(product)}
                                aria-label={`Delete ${product.name}`}
                                className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {filteredProducts.length > 0 && (
          <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
            <span>
              Showing <span className="font-mono tabular-nums font-medium text-slate-700">{filteredProducts.length}</span> of{' '}
              <span className="font-mono tabular-nums font-medium text-slate-700">{products.length}</span> products
            </span>
            <span className="font-mono tabular-nums">
              Total units visible:{' '}
              {filteredProducts.reduce((sum, p) => sum + p.quantity, 0).toLocaleString()}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
