import { useEffect, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, X } from 'lucide-react';
import {
  Product,
  ShopSettings,
  Supplier,
  TransactionFormValues,
  TransactionType,
} from '../types/inventory';
import { formatCurrency } from '../utils/formatters';

interface TransactionModalProps {
  open: boolean;
  products: Product[];
  suppliers: Supplier[];
  settings: ShopSettings;
  initialType?: TransactionType;
  initialProductId?: string;
  initialQuantity?: number;
  onClose: () => void;
  onSubmit: (values: TransactionFormValues) => Promise<{ ok: boolean; error?: string }>;
}

export function TransactionModal({
  open,
  products,
  suppliers,
  settings,
  initialType = 'sale',
  initialProductId,
  initialQuantity = 1,
  onClose,
  onSubmit,
}: TransactionModalProps) {
  const [type, setType] = useState<TransactionType>(initialType);
  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [unitPrice, setUnitPrice] = useState('0');
  const [partyName, setPartyName] = useState('');
  const [referenceNo, setReferenceNo] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    const defaultProduct =
      products.find((p) => p.id === initialProductId) ?? products[0];
    setType(initialType);
    setProductId(defaultProduct?.id ?? '');
    setQuantity(String(initialQuantity > 0 ? initialQuantity : 1));

    if (defaultProduct) {
      setUnitPrice(
        String(
          initialType === 'sale'
            ? defaultProduct.sellingPrice
            : defaultProduct.costPrice,
        ),
      );
      if (initialType === 'purchase') {
        const supplier = suppliers.find((s) => s.id === defaultProduct.supplierId);
        setPartyName(supplier?.name ?? '');
      } else {
        setPartyName('Walk-in Counter Sale');
      }
    } else {
      setUnitPrice('0');
      setPartyName('');
    }

    setReferenceNo(
      `${initialType === 'sale' ? 'INV' : 'PO'}-${Math.floor(1000 + Math.random() * 9000)}`,
    );
    setNote('');
    setError('');
    setSubmitting(false);
  }, [open, initialType, initialProductId, initialQuantity, products, suppliers]);

  if (!open) return null;

  const selectedProduct = products.find((p) => p.id === productId);
  const parsedQty = Math.max(0, Math.floor(Number(quantity) || 0));
  const parsedPrice = Math.max(0, Number(unitPrice) || 0);
  const totalAmount = parsedQty * parsedPrice;

  const projectedStock = selectedProduct
    ? type === 'purchase'
      ? selectedProduct.quantity + parsedQty
      : selectedProduct.quantity - parsedQty
    : 0;

  const handleTypeSwitch = (nextType: TransactionType) => {
    setType(nextType);
    setError('');
    if (selectedProduct) {
      setUnitPrice(
        String(
          nextType === 'sale'
            ? selectedProduct.sellingPrice
            : selectedProduct.costPrice,
        ),
      );
      if (nextType === 'purchase') {
        const supplier = suppliers.find((s) => s.id === selectedProduct.supplierId);
        setPartyName(supplier?.name ?? '');
      } else {
        setPartyName('Walk-in Counter Sale');
      }
    }
    setReferenceNo(
      `${nextType === 'sale' ? 'INV' : 'PO'}-${Math.floor(1000 + Math.random() * 9000)}`,
    );
  };

  const handleProductChange = (nextId: string) => {
    setProductId(nextId);
    setError('');
    const nextProd = products.find((p) => p.id === nextId);
    if (nextProd) {
      setUnitPrice(
        String(type === 'sale' ? nextProd.sellingPrice : nextProd.costPrice),
      );
      if (type === 'purchase') {
        const supplier = suppliers.find((s) => s.id === nextProd.supplierId);
        setPartyName(supplier?.name ?? '');
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) {
      setError('Please select a product first.');
      return;
    }
    if (parsedQty <= 0) {
      setError('Quantity must be at least 1.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await onSubmit({
        type,
        productId: selectedProduct.id,
        quantity: parsedQty,
        unitPrice: parsedPrice,
        partyName,
        referenceNo,
        note,
      });

      if (!result.ok) {
        setError(result.error ?? 'Unable to record transaction.');
        setSubmitting(false);
        return;
      }

      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save transaction.');
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40"
      role="dialog"
      aria-modal="true"
      aria-labelledby="txn-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg shadow-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 id="txn-modal-title" className="text-lg font-semibold text-slate-900">
            Record Stock Transaction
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
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => handleTypeSwitch('sale')}
              className={`flex items-center justify-center gap-2 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors ${
                type === 'sale'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ArrowUpRight className="w-4 h-4 text-slate-700" aria-hidden="true" />
              <span>Sale (Stock Out)</span>
            </button>
            <button
              type="button"
              onClick={() => handleTypeSwitch('purchase')}
              className={`flex items-center justify-center gap-2 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors ${
                type === 'purchase'
                  ? 'bg-white text-teal-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ArrowDownLeft className="w-4 h-4 text-teal-700" aria-hidden="true" />
              <span>Purchase (Restock)</span>
            </button>
          </div>

          {error && (
            <div className="p-3 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Select Product
            </label>
            <select
              value={productId}
              onChange={(e) => handleProductChange(e.target.value)}
              disabled={products.length === 0}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              {products.length === 0 ? (
                <option value="">No products available</option>
              ) : (
                products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.sku}) — {p.quantity} {p.unit} in stock
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Quantity ({selectedProduct?.unit ?? 'units'})
              </label>
              <input
                type="number"
                min="1"
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Unit Price ({settings.currencySymbol})
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={unitPrice}
                onChange={(e) => setUnitPrice(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
          </div>

          {selectedProduct && (
            <div className="px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between text-xs">
              <div>
                <div className="text-slate-500">Projected Stock After Update</div>
                <div className="mt-0.5 font-mono tabular-nums font-semibold text-slate-900">
                  {selectedProduct.quantity} →{' '}
                  <span className={projectedStock < 0 ? 'text-red-700' : 'text-teal-700'}>
                    {projectedStock} {selectedProduct.unit}
                  </span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-slate-500">Total Value</div>
                <div className="mt-0.5 font-mono tabular-nums font-semibold text-slate-900">
                  {formatCurrency(totalAmount, settings.currencySymbol)}
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {type === 'sale' ? 'Customer Name' : 'Supplier Name'}
              </label>
              <input
                type="text"
                value={partyName}
                onChange={(e) => setPartyName(e.target.value)}
                placeholder={type === 'sale' ? 'Walk-in Counter Sale' : 'Supplier name'}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {type === 'sale' ? 'Invoice / Bill No.' : 'Purchase Order No.'}
              </label>
              <input
                type="text"
                value={referenceNo}
                onChange={(e) => setReferenceNo(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Note (Optional)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Payment mode or delivery remark"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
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
              disabled={!selectedProduct || submitting}
              className="px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 disabled:opacity-50 transition-colors"
            >
              {submitting
                ? 'Saving...'
                : type === 'sale'
                  ? 'Complete Sale'
                  : 'Confirm Restock'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
