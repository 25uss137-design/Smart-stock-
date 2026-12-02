import {
  AlertTriangle,
  ArrowLeftRight,
  BarChart3,
  LayoutDashboard,
  LogOut,
  Package,
  Settings,
  ShieldCheck,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { NavSection, ShopSettings, UserProfile, UserRole } from '../types/inventory';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  alertCount: number;
  settings: ShopSettings;
  userProfile: UserProfile | null;
  isRealAdmin: boolean;
  effectiveRole: UserRole;
  onTogglePreviewRole: () => void;
  onOpenSettings: () => void;
  onSignOut: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const ALL_NAV_ITEMS: {
  id: NavSection;
  label: string;
  icon: typeof LayoutDashboard;
  adminOnly?: boolean;
}[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'products', label: 'Products Inventory', icon: Package },
  { id: 'transactions', label: 'Purchases & Sales', icon: ArrowLeftRight },
  { id: 'alerts', label: 'Low-Stock Alerts', icon: AlertTriangle },
  { id: 'suppliers', label: 'Suppliers', icon: Truck },
  { id: 'reports', label: 'Inventory Reports', icon: BarChart3, adminOnly: true },
  { id: 'access', label: 'Staff & Access', icon: Users, adminOnly: true },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  alertCount,
  settings,
  userProfile,
  isRealAdmin,
  effectiveRole,
  onTogglePreviewRole,
  onOpenSettings,
  onSignOut,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const handleSelect = (section: NavSection) => {
    onSelectSection(section);
    onCloseMobile();
  };

  const visibleNavItems = ALL_NAV_ITEMS.filter(
    (item) => !item.adminOnly || effectiveRole === 'admin',
  );

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/30 lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-200 flex flex-col transition-transform duration-150 ease-out lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 shrink-0">
          <div className="min-w-0">
            <div className="text-base font-bold tracking-tight text-slate-900 truncate">
              Smart Stock
            </div>
            <div className="text-xs text-slate-500 truncate">{settings.shopName}</div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Primary navigation">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-lg transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                  isActive
                    ? 'bg-teal-50 text-teal-800'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-teal-700' : 'text-slate-400'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="truncate whitespace-nowrap">{item.label}</span>
                </span>
                {item.id === 'alerts' && alertCount > 0 && (
                  <span
                    className={`font-mono text-xs tabular-nums font-semibold ${
                      isActive ? 'text-teal-800' : 'text-amber-700'
                    }`}
                  >
                    {alertCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-2.5 shrink-0">
          {effectiveRole === 'admin' && (
            <button
              type="button"
              onClick={() => {
                onOpenSettings();
                onCloseMobile();
              }}
              className="w-full flex items-center gap-3 px-3 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
            >
              <Settings className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
              <span className="whitespace-nowrap">Shop Settings</span>
            </button>
          )}

          {isRealAdmin && (
            <button
              type="button"
              onClick={onTogglePreviewRole}
              className="w-full flex items-center gap-3 px-3 py-2 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
            >
              <ShieldCheck className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
              <span className="truncate">
                {effectiveRole === 'admin'
                  ? 'Preview as Staff User'
                  : 'Return to Admin View'}
              </span>
            </button>
          )}

          <div className="px-3 pt-2.5 border-t border-slate-100 space-y-2">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-900 truncate">
                {userProfile?.displayName ?? 'Shop User'}
              </div>
              <div className="text-xs text-slate-500 truncate">
                {effectiveRole === 'admin' ? 'Admin' : 'Staff User'} ·{' '}
                {userProfile?.email ?? settings.location}
              </div>
            </div>

            <button
              type="button"
              onClick={onSignOut}
              className="w-full inline-flex items-center gap-2 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
