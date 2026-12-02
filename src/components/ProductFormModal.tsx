import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Product, ProductFormValues, ShopSettings, Supplier } from '../types/inventory';

interface ProductFormModalProps {
  open: boolean;
  editingProduct: Product | null;
  suppliers: Supplier[];
  settings: ShopSettings;
  existingCategories: string[];
  onClose: () => void;
  onSave: (values: ProductFormValues, productId?: string) => void;
}

export function ProductFormModal({
  open,
  editingProduct,
  suppliers,
  settings,
  existingCategories,
  onClose,
  onSave,
}: ProductFormModalProps) {
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Grains & Staples');
  const [unit, setUnit] = useState('packs');
  const [costPrice, setCostPrice] = useState('100');
  const [sellingPrice, setSellingPrice] = useState('125');
  const [quantity, setQuantity] = useState('10');
  const [reorderLevel, setReorderLevel] = useState(String(settings.defaultReorderLevel));
  const [supplierId, setSupplierId] = useState(suppliers[0]?.id ?? '');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingProduct) {
      setSku(editingProduct.sku);
      setName(editingProduct.name);
      setCategory(editingProduct.category);
      setUnit(editingProduct.unit);
      setCostPrice(String(editingProduct.costPrice));
      setSellingPrice(String(editingProduct.sellingPrice));
      setQuantity(String(editingProduct.quantity));
      setReorderLevel(String(editingProduct.reorderLevel));
      setSupplierId(editingProduct.supplierId || suppliers[0]?.id || '');
    } else {
      const code = `SKU-${Math.floor(1000 + Math.random() * 9000)}`;
      setSku(code);
      setName('');
      setCategory(existingCategories[0] ?? 'Grains & Staples');
      setUnit('packs');
      setCostPrice('');
      setSellingPrice('');
      setQuantity('0');
      setReorderLevel(String(settings.defaultReorderLevel));
      setSupplierId(suppliers[0]?.id ?? '');
    }
    setError('');
  }, [open, editingProduct, suppliers, settings.defaultReorderLevel, existingCategories]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedCost = Number(costPrice);
    const parsedSell = Number(sellingPrice);
    const parsedQty = Number(quantity);
    const parsedReorder = Number(reorderLevel);

    if (!name.trim() || !sku.trim() || !category.trim()) {
      setError('Product name, SKU, and category are required.');
      return;
    }
    if (Number.isNaN(parsedCost) || parsedCost < 0 || Number.isNaN(parsedSell) || parsedSell < 0) {
      setError('Cost and selling prices must be valid non-negative numbers.');
      return;
    }
    if (Number.isNaN(parsedQty) || parsedQty < 0 || Number.isNaN(parsedReorder) || parsedReorder < 0) {
      setError('Quantity and reorder level must be zero or greater.');
      return;
    }

    onSave(
      {
        sku: sku.trim().toUpperCase(),
        name: name.trim(),
        category: category.trim(),
        unit: unit.trim() || 'units',
        costPrice: parsedCost,
        sellingPrice: parsedSell,
        quantity: Math.floor(parsedQty),
        reorderLevel: Math.floor(parsedReorder),
        supplierId,
      },
      editingProduct?.id,
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg shadow-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 id="product-modal-title" className="text-lg font-semibold text-slate-900">
            {editingProduct ? 'Edit Product Details' : 'Add New Product'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Product Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Organic Brown Sugar (1 kg)"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                SKU / Code
              </label>
              <input
                type="text"
                required
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="GR-1020"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Category
              </label>
              <input
                type="text"
                list="product-categories"
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
              <datalist id="product-categories">
                {existingCategories.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Supplier
              </label>
              <select
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
              >
                <option value="">Unassigned</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Cost ({settings.currencySymbol})
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={costPrice}
                onChange={(e) => setCostPrice(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Selling ({settings.currencySymbol})
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={sellingPrice}
                onChange={(e) => setSellingPrice(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Stock Qty
              </label>
              <input
                type="number"
                min="0"
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Unit
              </label>
              <input
                type="text"
                required
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="packs"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Low-Stock Alert Threshold
            </label>
            <input
              type="number"
              min="0"
              required
              value={reorderLevel}
              onChange={(e) => setReorderLevel(e.target.value)}
              className="w-full sm:w-44 px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
            <p className="mt-1 text-xs text-slate-500">
              An alert is triggered automatically whenever stock drops to or below this quantity.
            </p>
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors"
            >
              {editingProduct ? 'Save Changes' : 'Add Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
