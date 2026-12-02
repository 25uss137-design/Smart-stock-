import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import { StockStatus } from '../types/inventory';
import { getStockStatusLabel } from '../utils/formatters';

interface StockStatusLabelProps {
  status: StockStatus;
}

export function StockStatusLabel({ status }: StockStatusLabelProps) {
  const label = getStockStatusLabel(status);

  if (status === 'out_of_stock') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 whitespace-nowrap">
        <XCircle className="w-3.5 h-3.5 shrink-0 text-red-600" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }

  if (status === 'low_stock') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-600" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
      <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
