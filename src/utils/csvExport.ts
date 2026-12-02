import { Product, StockTransaction, Supplier } from '../types/inventory';
import { getStockStatus, getStockStatusLabel } from './formatters';

function escapeCsvCell(value: string | number): string {
  const text = String(value ?? '');
  if (text.includes(',') || text.includes('"') || text.includes('\n')) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function triggerCsvDownload(filename: string, csvContent: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportProductsCsv(products: Product[], suppliers: Supplier[]): void {
  const supplierMap = new Map(suppliers.map((s) => [s.id, s.name]));
  const headers = [
    'SKU',
    'Product Name',
    'Category',
    'Unit',
    'Stock Qty',
    'Reorder Level',
    'Availability Status',
    'Cost Price',
    'Selling Price',
    'Inventory Cost Value',
    'Inventory Retail Value',
    'Supplier',
    'Last Updated',
  ];

  const rows = products.map((product) => {
    const status = getStockStatusLabel(getStockStatus(product));
    return [
      product.sku,
      product.name,
      product.category,
      product.unit,
      product.quantity,
      product.reorderLevel,
      status,
      product.costPrice.toFixed(2),
      product.sellingPrice.toFixed(2),
      (product.quantity * product.costPrice).toFixed(2),
      (product.quantity * product.sellingPrice).toFixed(2),
      supplierMap.get(product.supplierId) ?? 'Unassigned',
      product.updatedAt,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  const csv = [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
  const dateTag = new Date().toISOString().slice(0, 10);
  triggerCsvDownload(`smart-stock-inventory-${dateTag}.csv`, csv);
}

export function exportTransactionsCsv(transactions: StockTransaction[]): void {
  const headers = [
    'Timestamp',
    'Type',
    'Reference No',
    'SKU',
    'Product Name',
    'Quantity',
    'Unit Price',
    'Total Amount',
    'Previous Stock',
    'Updated Stock',
    'Customer / Supplier',
    'Note',
  ];

  const rows = transactions.map((txn) =>
    [
      txn.timestamp,
      txn.type.toUpperCase(),
      txn.referenceNo,
      txn.productSku,
      txn.productName,
      txn.quantity,
      txn.unitPrice.toFixed(2),
      txn.totalAmount.toFixed(2),
      txn.previousStock,
      txn.newStock,
      txn.partyName,
      txn.note,
    ]
      .map(escapeCsvCell)
      .join(','),
  );

  const csv = [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
  const dateTag = new Date().toISOString().slice(0, 10);
  triggerCsvDownload(`smart-stock-transactions-${dateTag}.csv`, csv);
}
