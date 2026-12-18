import { useCallback, useEffect, useState } from 'react';
import {
  ShieldCheck,
  UserPlus,
  Trash2,
  RefreshCw,
  UserCheck,
  UserX,
} from 'lucide-react';
import {
  createUser,
  deleteUser,
  fetchUsers,
  updateUser,
} from '../services/userService.js';
import { useAuth } from '../hooks/useAuth.jsx';
import { useToast } from '../hooks/useToast.jsx';
import { extractApiError, formatRelativeTime } from '../utils/formatters.js';
import ConnectionErrorBanner from '../components/ConnectionErrorBanner.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { TableSkeleton } from '../components/LoadingSkeleton.jsx';

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const { addToast } = useToast();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState('Developer');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState(null);

  const [updatingId, setUpdatingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchUsers();
      setUsers(list);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load team accounts'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleCreateUser = async (event) => {
    event.preventDefault();
    setCreateError(null);
    if (newName.trim().length < 2) {
      setCreateError('Name must be at least 2 characters.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail.trim())) {
      setCreateError('Please enter a valid email address.');
      return;
    }
    if (
      newPassword.length < 8 ||
      !/[A-Za-z]/.test(newPassword) ||
      !/\d/.test(newPassword)
    ) {
      setCreateError(
        'Password must be at least 8 characters with at least one letter and one number.'
      );
      return;
    }

    setCreating(true);
    try {
      const created = await createUser({
        name: newName.trim(),
        email: newEmail.trim().toLowerCase(),
        password: newPassword,
        role: newRole,
      });
      setUsers((prev) => [created, ...prev]);
      setNewName('');
      setNewEmail('');
      setNewPassword('');
      setNewRole('Developer');
      setShowCreateForm(false);
      addToast({
        type: 'success',
        title: 'User Created',
        message: `${created.name} added as ${created.role}.`,
      });
    } catch (err) {
      setCreateError(extractApiError(err, 'Failed to create user').message);
    } finally {
      setCreating(false);
    }
  };

  const handleRoleChange = async (targetUser, role) => {
    if (targetUser.role === role) return;
    setUpdatingId(targetUser._id);
    try {
      const updated = await updateUser(targetUser._id, { role });
      setUsers((prev) =>
        prev.map((u) => (u._id === updated._id ? updated : u))
      );
      addToast({
        type: 'success',
        title: 'Role Updated',
        message: `${updated.name} is now ${updated.role}.`,
      });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Role Update Failed',
        message: extractApiError(err, 'Could not update role').message,
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const handleToggleActive = async (targetUser) => {
    setUpdatingId(targetUser._id);
    try {
      const updated = await updateUser(targetUser._id, {
        isActive: !targetUser.isActive,
      });
      setUsers((prev) =>
        prev.map((u) => (u._id === updated._id ? updated : u))
      );
      addToast({
        type: 'success',
        title: updated.isActive ? 'Account Activated' : 'Account Deactivated',
        message: `${updated.name} is now ${
          updated.isActive ? 'active' : 'deactivated'
        }.`,
      });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Status Update Failed',
        message: extractApiError(err, 'Could not change account status').message,
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteUser(deleteTarget._id);
      setUsers((prev) => prev.filter((u) => u._id !== deleteTarget._id));
      addToast({
        type: 'success',
        title: 'User Removed',
        message: `${deleteTarget.email} was deleted.`,
      });
      setDeleteTarget(null);
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Delete Failed',
        message: extractApiError(err, 'Could not delete user').message,
      });
    } finally {
      setDeleting(false);
    }
  };

  const inputClass =
    'mt-1 w-full rounded-lg border border-white/10 bg-[#0B0F17] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-violet-500 focus:outline-none';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight text-slate-100">
            <ShieldCheck className="h-5 w-5 text-violet-400" aria-hidden="true" />
            <span>Users &amp; Role Management</span>
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Manage engineering team accounts, Admin/Developer RBAC permissions,
            and account status.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={loadUsers}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#111622] px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-white/[0.06] disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => setShowCreateForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-violet-500"
          >
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{showCreateForm ? 'Close Form' : 'Add User'}</span>
          </button>
        </div>
      </div>

      {showCreateForm && (
        <section className="rounded-xl border border-white/[0.08] bg-[#111622] p-5">
          <h3 className="text-sm font-semibold text-slate-100">
            Provision New Team Account
          </h3>
          {createError && (
            <div
              role="alert"
              className="mt-3 rounded-lg border border-rose-500/30 bg-rose-950/30 px-3 py-2 text-xs text-rose-200"
            >
              {createError}
            </div>
          )}
          <form
            onSubmit={handleCreateUser}
            noValidate
            className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            <div>
              <label
                htmlFor="new-user-name"
                className="block text-xs font-medium text-slate-300"
              >
                Full Name
              </label>
              <input
                id="new-user-name"
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Marcus Vance"
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="new-user-email"
                className="block text-xs font-medium text-slate-300"
              >
                Email Address
              </label>
              <input
                id="new-user-email"
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="marcus@friggacloud.dev"
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="new-user-password"
                className="block text-xs font-medium text-slate-300"
              >
                Temporary Password
              </label>
              <input
                id="new-user-password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 8 chars (letter + digit)"
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="new-user-role"
                className="block text-xs font-medium text-slate-300"
              >
                Role
              </label>
              <select
                id="new-user-role"
                value={newRole}
                onChange={(e) => setNewRole(e.target.value)}
                className={inputClass}
              >
                <option value="Developer">Developer</option>
                <option value="Admin">Admin</option>
              </select>
            </div>

            <div className="flex justify-end gap-2 sm:col-span-2 lg:col-span-4">
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="rounded-lg border border-white/10 bg-white/[0.03] px-4 py-2 text-xs font-medium text-slate-300 hover:bg-white/[0.07]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating}
                className="rounded-lg bg-violet-600 px-4 py-2 text-xs font-medium text-white hover:bg-violet-500 disabled:opacity-60"
              >
                {creating ? 'Creating...' : 'Create Account'}
              </button>
            </div>
          </form>
        </section>
      )}

      {error && (
        <ConnectionErrorBanner
          error={error}
          onRetry={loadUsers}
          retrying={loading}
        />
      )}

      {!error && (
        <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#111622]">
          {loading ? (
            <TableSkeleton rows={4} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-white/[0.08] bg-[#0E131E] text-xs font-medium text-slate-400">
                    <th className="px-4 py-3 font-medium">User</th>
                    <th className="px-4 py-3 font-medium">Role</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="hidden px-4 py-3 font-medium md:table-cell">
                      Last Sign In
                    </th>
                    <th className="px-4 py-3 text-right font-medium">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {users.map((u) => {
                    const isSelf = String(u._id) === String(currentUser?._id);
                    const busy = updatingId === u._id;
                    return (
                      <tr key={u._id} className="hover:bg-white/[0.02]">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-slate-100">
                              {u.name}
                            </span>
                            {isSelf && (
                              <span className="font-mono text-[10px] uppercase tracking-wider text-violet-300">
                                (You)
                              </span>
                            )}
                          </div>
                          <p className="font-mono text-xs text-slate-400">
                            {u.email}
                          </p>
                        </td>

                        <td className="px-4 py-3">
                          <select
                            aria-label={`Role for ${u.name}`}
                            value={u.role}
                            disabled={busy}
                            onChange={(e) => handleRoleChange(u, e.target.value)}
                            className="rounded-md border border-white/10 bg-[#0B0F17] px-2.5 py-1 text-xs font-medium text-slate-200 focus:border-violet-500 focus:outline-none disabled:opacity-50"
                          >
                            <option value="Developer">Developer</option>
                            <option value="Admin">Admin</option>
                          </select>
                        </td>

                        <td className="px-4 py-3">
                          <span
                            className={`font-mono text-xs font-medium ${
                              u.isActive ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {u.isActive ? 'Active' : 'Deactivated'}
                          </span>
                        </td>

                        <td className="hidden px-4 py-3 font-mono text-xs text-slate-400 tabular-nums md:table-cell">
                          {u.lastLoginAt
                            ? formatRelativeTime(u.lastLoginAt)
                            : 'Never'}
                        </td>

                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={busy || isSelf}
                              onClick={() => handleToggleActive(u)}
                              title={
                                isSelf
                                  ? 'Cannot deactivate your own account'
                                  : u.isActive
                                  ? 'Deactivate user'
                                  : 'Activate user'
                              }
                              aria-label={`${
                                u.isActive ? 'Deactivate' : 'Activate'
                              } ${u.name}`}
                              className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-white/[0.06] hover:text-slate-100 disabled:opacity-30"
                            >
                              {u.isActive ? (
                                <UserX className="h-4 w-4" aria-hidden="true" />
                              ) : (
                                <UserCheck
                                  className="h-4 w-4"
                                  aria-hidden="true"
                                />
                              )}
                            </button>

                            <button
                              type="button"
                              disabled={busy || isSelf}
                              onClick={() => setDeleteTarget(u)}
                              title={
                                isSelf
                                  ? 'Cannot delete your own account'
                                  : 'Delete user'
                              }
                              aria-label={`Delete user ${u.name}`}
                              className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-rose-500/10 hover:text-rose-400 disabled:opacity-30"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.name || 'User'}?`}
        description={`This permanently revokes access and removes "${deleteTarget?.email || ''}" from MongoDB.`}
        confirmLabel="Delete User"
        loading={deleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
