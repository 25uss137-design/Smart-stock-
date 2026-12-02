import { X } from 'lucide-react';
import { Product } from '../types/inventory';

interface DeleteConfirmModalProps {
  product: Product | null;
  onCancel: () => void;
  onConfirm: (productId: string) => void;
}

export function DeleteConfirmModal({
  product,
  onCancel,
  onConfirm,
}: DeleteConfirmModalProps) {
  if (!product) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md shadow-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 id="delete-modal-title" className="text-base font-semibold text-slate-900">
            Delete Product
          </h2>
          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md"
            aria-label="Close confirmation dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-2">
          <p className="text-sm text-slate-700">
            Are you sure you want to remove{' '}
            <span className="font-semibold text-slate-900">{product.name}</span>{' '}
            (<span className="font-mono text-xs">{product.sku}</span>) from the product catalog?
          </p>
          <p className="text-xs text-slate-500">
            Past purchase and sale records will remain preserved in the transaction ledger.
          </p>
        </div>

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm(product.id)}
            className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors"
          >
            Delete Product
          </button>
        </div>
      </div>
    </div>
  );
}
