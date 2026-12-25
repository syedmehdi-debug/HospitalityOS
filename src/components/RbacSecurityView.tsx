import React, { useState } from 'react';
import { RBAC_MATRIX } from '../data/architectureData';
import type { AuditEntry, AuthUser } from '../types/blueprint';

interface RbacSecurityViewProps {
  user: AuthUser;
  token: string;
  auditLogs: AuditEntry[];
  onRefreshLogs: () => void;
}

const MODULE_COLUMNS = [
  { key: 'admin', label: 'Admin' },
  { key: 'pms', label: 'PMS' },
  { key: 'rates', label: 'Rates' },
  { key: 'crm', label: 'CRM' },
  { key: 'housekeeping', label: 'HK' },
  { key: 'maintenance', label: 'Maint.' },
  { key: 'fbPos', label: 'F&B' },
  { key: 'inventory', label: 'Stock' },
  { key: 'billing', label: 'Billing' },
  { key: 'hr', label: 'HR' },
  { key: 'analytics', label: 'KPIs' },
] as const;

export const RbacSecurityView: React.FC<RbacSecurityViewProps> = ({
  user,
  token,
  auditLogs,
  onRefreshLogs,
}) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    if (newPassword.length < 8) {
      setStatusMsg({ type: 'err', text: 'New password must be at least 8 characters.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setStatusMsg({ type: 'err', text: 'New passwords do not match.' });
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setStatusMsg({ type: 'err', text: data.error || 'Could not update password.' });
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setStatusMsg({ type: 'ok', text: 'Super Admin password updated successfully.' });
      onRefreshLogs();
    } catch {
      setStatusMsg({ type: 'err', text: 'Network error while updating password.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* RBAC Matrix */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            11-Role RBAC Permission Matrix
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Enforced server-side via <span className="font-mono text-xs">RolesGuard</span> and{' '}
            <span className="font-mono text-xs">UserPropertyAccess</span> scoping on every API route.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[900px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-950/40">
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-3">Scope</th>
                  {MODULE_COLUMNS.map((col) => (
                    <th key={col.key} className="py-3 px-2.5 text-center">
                      {col.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
                {RBAC_MATRIX.map((row) => (
                  <tr
                    key={row.roleCode}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {row.roleName}
                      </div>
                      <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        {row.roleCode}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {row.scope}
                    </td>
                    {MODULE_COLUMNS.map((col) => {
                      const val = row.permissions[col.key];
                      const isNone = val === 'None';
                      const isFull = val === 'Full';
                      return (
                        <td
                          key={col.key}
                          className={`py-2.5 px-2.5 text-center whitespace-nowrap ${
                            isFull
                              ? 'font-semibold text-slate-900 dark:text-slate-100'
                              : isNone
                                ? 'text-slate-300 dark:text-slate-600'
                                : 'text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {isNone ? '—' : val}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Password Rotation & Security Safeguards */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Super Admin Password
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Signed in as <span className="font-mono">{user.email}</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span>{user.source === 'env' ? 'Environment-managed' : 'First-run claimed'}</span>
            </p>
          </div>

          {user.source === 'env' ? (
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Your Super Admin password is controlled by the{' '}
              <span className="font-mono">SUPER_ADMIN_PASSWORD</span> secret in your environment
              configuration. Update it in your Secrets panel and restart the server to rotate it.
            </p>
          ) : (
            <form onSubmit={handlePasswordChange} className="space-y-3">
              <div className="space-y-1">
                <label
                  htmlFor="cur-pw"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Current Password
                </label>
                <input
                  id="cur-pw"
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="new-pw"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  New Password
                </label>
                <input
                  id="new-pw"
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="confirm-pw"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Confirm New Password
                </label>
                <input
                  id="confirm-pw"
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              {statusMsg && (
                <div
                  role="status"
                  className={`text-xs px-3 py-2 rounded-lg border ${
                    statusMsg.type === 'ok'
                      ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300'
                      : 'border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300'
                  }`}
                >
                  {statusMsg.text}
                </div>
              )}

              <button
                type="submit"
                disabled={saving}
                className="h-10 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-900 text-xs font-medium transition-colors disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                {saving ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          )}
        </div>

        {/* Audit Trail */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Session Audit Log
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Authentication events captured by the server
              </p>
            </div>
            <button
              type="button"
              onClick={onRefreshLogs}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
            >
              Refresh
            </button>
          </div>
          <div className="overflow-x-auto">
            {auditLogs.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                No audit entries recorded yet.
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-950/40">
                    <th className="py-2.5 px-4">Event</th>
                    <th className="py-2.5 px-4">Actor</th>
                    <th className="py-2.5 px-4 text-right">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
                  {auditLogs.slice(0, 12).map((entry) => (
                    <tr key={entry.id}>
                      <td className="py-2.5 px-4">
                        <div className="font-mono text-slate-900 dark:text-slate-100">
                          {entry.action}
                        </div>
                        <div className="text-slate-500 dark:text-slate-400 mt-0.5">
                          {entry.detail}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 font-mono text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {entry.actor}
                      </td>
                      <td className="py-2.5 px-4 font-mono tabular-nums text-right text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {new Date(entry.timestamp).toLocaleTimeString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
