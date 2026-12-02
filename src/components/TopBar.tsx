import { ArrowLeftRight, Menu, Plus } from 'lucide-react';
import { NavSection, UserRole } from '../types/inventory';

interface TopBarProps {
  activeSection: NavSection;
  effectiveRole: UserRole;
  onOpenMobileMenu: () => void;
  onOpenTransactionModal: () => void;
  onOpenAddProductModal: () => void;
}

const SECTION_TITLES: Record<NavSection, string> = {
  overview: 'Dashboard Overview',
  products: 'Products Inventory',
  transactions: 'Purchases & Sales',
  alerts: 'Low-Stock Alerts',
  suppliers: 'Supplier Directory',
  reports: 'Inventory Reports',
  access: 'Staff & Access Control',
};

export function TopBar({
  activeSection,
  effectiveRole,
  onOpenMobileMenu,
  onOpenTransactionModal,
  onOpenAddProductModal,
}: TopBarProps) {
  return (
    <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <nav className="flex items-center gap-2 text-sm min-w-0" aria-label="Breadcrumb">
          <span className="text-slate-500 whitespace-nowrap hidden sm:inline">Smart Stock</span>
          <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
            /
          </span>
          <h1 className="font-semibold text-slate-900 truncate">
            {SECTION_TITLES[activeSection]}
          </h1>
          <span className="text-xs text-slate-500 hidden md:inline whitespace-nowrap">
            · {effectiveRole === 'admin' ? 'Admin Mode' : 'Staff Mode'}
          </span>
        </nav>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onOpenTransactionModal}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
        >
          <ArrowLeftRight className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
          <span>Record Sale / Purchase</span>
        </button>

        {effectiveRole === 'admin' && (
          <button
            type="button"
            onClick={onOpenAddProductModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Add Product</span>
          </button>
        )}
      </div>
    </header>
  );
}
