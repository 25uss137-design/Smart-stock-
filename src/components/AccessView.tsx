import { ShieldCheck, UserCheck } from 'lucide-react';
import { ROOT_ADMIN_EMAIL } from '../firebase';
import { UserProfile } from '../types/inventory';
import { formatShortDate } from '../utils/formatters';

interface AccessViewProps {
  currentUserUid: string;
  users: UserProfile[];
  onGrantAdmin: (uid: string) => Promise<void>;
  onRevokeAdmin: (uid: string) => Promise<void>;
  onToggleStatus: (uid: string, nextStatus: 'active' | 'disabled') => Promise<void>;
}

export function AccessView({
  currentUserUid,
  users,
  onGrantAdmin,
  onRevokeAdmin,
  onToggleStatus,
}: AccessViewProps) {
  const adminCount = users.filter((u) => u.role === 'admin').length;
  const staffCount = users.filter((u) => u.role === 'user').length;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
          Staff &amp; Access Control
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Manage shop Admin privileges and Staff User account access
        </p>
      </div>

      {/* Role Summary */}
      <div className="bg-white border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Total Registered Accounts</div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {users.length}
          </div>
          <div className="mt-1 text-xs text-slate-500">Signed-in Google accounts</div>
        </div>
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Admin Accounts</div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-teal-800">
            {adminCount}
          </div>
          <div className="mt-1 text-xs text-slate-500">Full catalog, supplier &amp; report access</div>
        </div>
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Staff User Accounts</div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {staffCount}
          </div>
          <div className="mt-1 text-xs text-slate-500">Counter sales, restock &amp; stock lookup</div>
        </div>
      </div>

      {/* Accounts Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="text-base font-semibold text-slate-900">Shop Accounts</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            New accounts default to Staff User until promoted by an Admin. Root owner:{' '}
            <span className="font-mono">{ROOT_ADMIN_EMAIL}</span>
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                <th className="py-3 px-5">User</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Account Status</th>
                <th className="py-3 px-4 whitespace-nowrap">Joined</th>
                <th className="py-3 px-5 text-right whitespace-nowrap">Permissions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {users.map((member) => {
                const isSelf = member.uid === currentUserUid;
                const isRootOwner = member.email === ROOT_ADMIN_EMAIL;
                const isAdminRole = member.role === 'admin';
                const isActive = member.status === 'active';

                return (
                  <tr key={member.uid} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-5">
                      <div className="font-medium text-slate-900">
                        {member.displayName}
                        {isSelf && (
                          <span className="ml-2 text-xs font-normal text-slate-500">
                            (You)
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-mono text-slate-500">
                        {member.email ?? member.uid}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {isAdminRole ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-800">
                          <ShieldCheck className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
                          <span>Admin</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
                          <UserCheck className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                          <span>Staff User</span>
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`text-xs font-medium ${
                          isActive ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {isActive ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
                      {formatShortDate(member.createdAt)}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      {isSelf || isRootOwner ? (
                        <span className="text-xs text-slate-400">Protected</span>
                      ) : (
                        <div className="inline-flex items-center gap-2">
                          {isAdminRole ? (
                            <button
                              type="button"
                              onClick={() => void onRevokeAdmin(member.uid)}
                              className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
                            >
                              Set as Staff
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => void onGrantAdmin(member.uid)}
                              className="px-2.5 py-1 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-md transition-colors"
                            >
                              Promote to Admin
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              void onToggleStatus(
                                member.uid,
                                isActive ? 'disabled' : 'active',
                              )
                            }
                            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                              isActive
                                ? 'text-red-700 bg-red-50 hover:bg-red-100'
                                : 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                            }`}
                          >
                            {isActive ? 'Disable' : 'Activate'}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
