import { ArrowRight, Lock, ShieldCheck, UserCheck } from 'lucide-react';
import { UserRole } from '../types/inventory';

interface LoginViewProps {
  onSignIn: (role: UserRole) => Promise<void>;
  authError: string | null;
  loading: boolean;
}

export function LoginView({ onSignIn, authError, loading }: LoginViewProps) {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
      <header className="h-16 bg-white border-b border-slate-200 px-6 lg:px-10 flex items-center justify-between gap-8">
        <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
          Smart Stock
        </span>
        <span className="text-xs text-slate-500 whitespace-nowrap">
          Small Shop Inventory &amp; Stock Control
        </span>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 lg:px-8 py-10">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Left Context Column */}
          <div className="lg:col-span-5 flex flex-col justify-center space-y-6">
            <div>
              <p className="text-xs font-medium text-teal-700">
                Inventory Management Portal
              </p>
              <h1 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
                Sign in to manage shop stock and daily sales
              </h1>
              <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
                Choose Admin Login for full catalog, supplier, and financial report controls, or
                User Login for counter sales, restocks, and low-stock monitoring.
              </p>
            </div>

            <div className="border-t border-slate-200 pt-5 space-y-3 text-sm text-slate-600">
              <div className="flex items-start gap-3">
                <Lock className="w-4 h-4 text-teal-700 mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <span className="font-medium text-slate-900">Role-verified workspace</span> —
                  permissions are enforced on every database read and stock update.
                </div>
              </div>
              <div className="flex items-start gap-3">
                <ShieldCheck
                  className="w-4 h-4 text-teal-700 mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <div>
                  <span className="font-medium text-slate-900">Live inventory sync</span> —
                  purchases and counter sales update shelf stock across sessions immediately.
                </div>
              </div>
            </div>
          </div>

          {/* Right Login Cards Column */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl divide-y divide-slate-200 flex flex-col justify-center">
            {authError && (
              <div className="px-6 py-3.5 bg-red-50 text-xs font-medium text-red-700">
                {authError}
              </div>
            )}

            {/* Admin Login Option */}
            <div className="p-6 sm:p-8 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <ShieldCheck
                      className="w-5 h-5 text-teal-700 shrink-0"
                      aria-hidden="true"
                    />
                    <h2 className="text-lg font-semibold text-slate-900">
                      Admin Login
                    </h2>
                  </div>
                  <p className="mt-1 text-sm text-slate-600">
                    For shop owners and managers overseeing inventory and pricing
                  </p>
                </div>
                <span className="text-xs font-mono text-slate-500 whitespace-nowrap">
                  Full Access
                </span>
              </div>

              <ul className="text-xs text-slate-600 space-y-1.5 pl-1">
                <li>· Add, edit, and delete products, pricing, and reorder thresholds</li>
                <li>· Manage wholesale suppliers, shop settings, and staff permissions</li>
                <li>· Export valuation reports, profit margins, and full CSV ledgers</li>
              </ul>

              <button
                type="button"
                disabled={loading}
                onClick={() => void onSignIn('admin')}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
              >
                <span>{loading ? 'Signing in...' : 'Sign in as Admin with Google'}</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
            </div>

            {/* User Login Option */}
            <div className="p-6 sm:p-8 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <UserCheck
                      className="w-5 h-5 text-slate-700 shrink-0"
                      aria-hidden="true"
                    />
                    <h2 className="text-lg font-semibold text-slate-900">
                      User Login
                    </h2>
                  </div>
                  <p className="mt-1 text-sm text-slate-600">
                    For shop staff and counter cashiers handling daily stock movement
                  </p>
                </div>
                <span className="text-xs font-mono text-slate-500 whitespace-nowrap">
                  Staff Access
                </span>
              </div>

              <ul className="text-xs text-slate-600 space-y-1.5 pl-1">
                <li>· Search product catalog, shelf quantities, and selling prices</li>
                <li>· Record customer sales and supplier restock deliveries</li>
                <li>· View low-stock alerts and supplier contact numbers</li>
              </ul>

              <button
                type="button"
                disabled={loading}
                onClick={() => void onSignIn('user')}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
              >
                <span>{loading ? 'Signing in...' : 'Sign in as User with Google'}</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </main>

      <footer className="py-4 px-6 lg:px-10 border-t border-slate-200 bg-white text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2">
        <span>Smart Stock &amp; Inventory Management System</span>
        <span>SDG 8 · Decent Work and Economic Growth</span>
      </footer>
    </div>
  );
}
