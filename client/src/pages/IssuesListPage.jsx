import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  RotateCcw,
  Eye,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { deleteIssue, fetchIssues } from '../services/issueService.js';
import {
  ISSUE_CATEGORIES,
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
  SORT_OPTIONS,
} from '../utils/constants.js';
import { extractApiError, formatRelativeTime } from '../utils/formatters.js';
import { useDebounce } from '../hooks/useDebounce.js';
import { useToast } from '../hooks/useToast.jsx';
import { useAuth } from '../hooks/useAuth.jsx';
import StatusIndicator from '../components/StatusIndicator.jsx';
import PriorityIndicator from '../components/PriorityIndicator.jsx';
import ConnectionErrorBanner from '../components/ConnectionErrorBanner.jsx';
import { TableSkeleton } from '../components/LoadingSkeleton.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';

export default function IssuesListPage() {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const { isAdmin } = useAuth();

  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 300);

  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [assigneeFilter, setAssigneeFilter] = useState('All');
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);

  const [data, setData] = useState({
    issues: [],
    pagination: { total: 0, page: 1, limit: 10, totalPages: 1 },
    filters: { assignees: [] },
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadIssues = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchIssues({
        page,
        limit: 10,
        search: debouncedSearch,
        status: statusFilter,
        priority: priorityFilter,
        category: categoryFilter,
        assignee: assigneeFilter,
        sort: sortBy,
      });
      setData(result);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch issues'));
    } finally {
      setLoading(false);
    }
  }, [
    page,
    debouncedSearch,
    statusFilter,
    priorityFilter,
    categoryFilter,
    assigneeFilter,
    sortBy,
  ]);

  useEffect(() => {
    loadIssues();
  }, [loadIssues]);

  const handleFilterChange = (setter) => (event) => {
    setter(event.target.value);
    setPage(1);
  };

  const handleSearchChange = (event) => {
    setSearchInput(event.target.value);
    setPage(1);
  };

  const hasActiveFilters =
    Boolean(searchInput.trim()) ||
    statusFilter !== 'All' ||
    priorityFilter !== 'All' ||
    categoryFilter !== 'All' ||
    assigneeFilter !== 'All';

  const resetFilters = () => {
    setSearchInput('');
    setStatusFilter('All');
    setPriorityFilter('All');
    setCategoryFilter('All');
    setAssigneeFilter('All');
    setSortBy('newest');
    setPage(1);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteIssue(deleteTarget._id);
      addToast({
        type: 'success',
        title: `Deleted ${deleteTarget.issueKey}`,
        message: 'Issue removed permanently from MongoDB.',
      });
      const isLastItemOnLaterPage = data.issues.length === 1 && page > 1;
      setDeleteTarget(null);
      if (isLastItemOnLaterPage) {
        setPage((p) => Math.max(1, p - 1));
      } else {
        loadIssues();
      }
    } catch (err) {
      const parsed = extractApiError(err, 'Failed to delete issue');
      addToast({
        type: 'error',
        title: 'Delete Failed',
        message: parsed.message,
      });
    } finally {
      setDeleting(false);
    }
  };

  const selectClass =
    'rounded-lg border border-white/10 bg-[#0B0F17] px-3 py-2 text-xs font-medium text-slate-200 focus:border-violet-500 focus:outline-none sm:text-sm';

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="rounded-xl border border-white/[0.08] bg-[#111622] p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={handleSearchChange}
              placeholder="Search by title, description, or issue key (e.g. DT-101)..."
              aria-label="Search issues"
              className="w-full rounded-lg border border-white/10 bg-[#0B0F17] py-2 pl-9 pr-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={handleFilterChange(setStatusFilter)}
              className={selectClass}
            >
              <option value="All">All Statuses</option>
              {ISSUE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by priority"
              value={priorityFilter}
              onChange={handleFilterChange(setPriorityFilter)}
              className={selectClass}
            >
              <option value="All">All Priorities</option>
              {ISSUE_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={handleFilterChange(setCategoryFilter)}
              className={selectClass}
            >
              <option value="All">All Categories</option>
              {ISSUE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by assignee"
              value={assigneeFilter}
              onChange={handleFilterChange(setAssigneeFilter)}
              className={selectClass}
            >
              <option value="All">All Assignees</option>
              {(data.filters?.assignees || []).map((assignee) => (
                <option key={assignee} value={assignee}>
                  {assignee}
                </option>
              ))}
            </select>

            <select
              aria-label="Sort issues"
              value={sortBy}
              onChange={handleFilterChange(setSortBy)}
              className={selectClass}
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-white/[0.08] whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {error && (
        <ConnectionErrorBanner
          error={error}
          onRetry={loadIssues}
          retrying={loading}
        />
      )}

      {/* Issues Table */}
      {!error && (
        <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#111622]">
          {loading ? (
            <TableSkeleton rows={6} />
          ) : data.issues.length === 0 ? (
            hasActiveFilters ? (
              <EmptyState
                title="No matching issues found"
                description="No issues matched your active search or filter criteria."
                actionLabel="Reset Filters"
                onAction={resetFilters}
              />
            ) : (
              <EmptyState
                title="No issues in database"
                description="Log your first issue to start tracking engineering bugs and tasks."
                actionLabel="Create First Issue"
                onAction={() => navigate('/issues/new')}
              />
            )
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/[0.08] bg-[#0E131E] text-xs font-medium text-slate-400">
                      <th className="px-4 py-3 font-medium">Key</th>
                      <th className="px-4 py-3 font-medium">Issue</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium">Priority</th>
                      <th className="hidden px-4 py-3 font-medium md:table-cell">
                        Assignee
                      </th>
                      <th className="hidden px-4 py-3 font-medium lg:table-cell">
                        Updated
                      </th>
                      <th className="px-4 py-3 text-right font-medium">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {data.issues.map((issue) => (
                      <tr
                        key={issue._id}
                        className="transition-colors hover:bg-white/[0.025]"
                      >
                        <td className="px-4 py-3 font-mono text-xs font-medium text-violet-300 whitespace-nowrap">
                          <Link
                            to={`/issues/${issue._id}`}
                            className="hover:underline"
                          >
                            {issue.issueKey}
                          </Link>
                        </td>
                        <td className="max-w-md px-4 py-3">
                          <Link
                            to={`/issues/${issue._id}`}
                            className="block truncate font-medium text-slate-100 hover:text-violet-300"
                          >
                            {issue.title}
                          </Link>
                          <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-400">
                            <span>{issue.category}</span>
                            <span aria-hidden="true">·</span>
                            <span>Reported by {issue.reporter}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <StatusIndicator status={issue.status} />
                        </td>
                        <td className="px-4 py-3">
                          <PriorityIndicator priority={issue.priority} />
                        </td>
                        <td className="hidden px-4 py-3 text-xs text-slate-300 whitespace-nowrap md:table-cell">
                          {issue.assignee}
                        </td>
                        <td className="hidden px-4 py-3 font-mono text-xs text-slate-400 tabular-nums whitespace-nowrap lg:table-cell">
                          {formatRelativeTime(issue.updatedAt)}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <Link
                              to={`/issues/${issue._id}`}
                              aria-label={`View ${issue.issueKey}`}
                              className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-white/[0.06] hover:text-slate-100"
                            >
                              <Eye className="h-4 w-4" aria-hidden="true" />
                            </Link>
                            <Link
                              to={`/issues/${issue._id}/edit`}
                              aria-label={`Edit ${issue.issueKey}`}
                              className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-white/[0.06] hover:text-violet-300"
                            >
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                            </Link>
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(issue)}
                                aria-label={`Delete ${issue.issueKey}`}
                                className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-rose-500/10 hover:text-rose-400"
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination Footer */}
              <div className="flex flex-col items-center justify-between gap-3 border-t border-white/[0.08] px-5 py-3.5 text-xs text-slate-400 sm:flex-row">
                <p className="font-mono tabular-nums">
                  Showing{' '}
                  <span className="text-slate-200">{data.issues.length}</span> of{' '}
                  <span className="text-slate-200">
                    {data.pagination.total}
                  </span>{' '}
                  issues · Page{' '}
                  <span className="text-slate-200">{data.pagination.page}</span>{' '}
                  of{' '}
                  <span className="text-slate-200">
                    {data.pagination.totalPages}
                  </span>
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!data.pagination.hasPrevPage}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-white/[0.08] disabled:opacity-40 whitespace-nowrap"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Previous</span>
                  </button>
                  <button
                    type="button"
                    disabled={!data.pagination.hasNextPage}
                    onClick={() => setPage((p) => p + 1)}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-white/[0.08] disabled:opacity-40 whitespace-nowrap"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.issueKey || 'Issue'}?`}
        description={`This will permanently remove "${deleteTarget?.title || ''}" from MongoDB while recording a deletion entry in the activity audit log.`}
        confirmLabel="Delete Issue"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
