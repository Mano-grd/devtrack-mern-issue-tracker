import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Pencil,
  Trash2,
  History,
  Check,
} from 'lucide-react';
import {
  deleteIssue,
  fetchIssueById,
  updateIssueStatus,
} from '../services/issueService.js';
import { ISSUE_STATUSES } from '../utils/constants.js';
import {
  extractApiError,
  formatDateTime,
  formatRelativeTime,
} from '../utils/formatters.js';
import { useToast } from '../hooks/useToast.jsx';
import { useAuth } from '../hooks/useAuth.jsx';
import StatusIndicator from '../components/StatusIndicator.jsx';
import PriorityIndicator from '../components/PriorityIndicator.jsx';
import ConnectionErrorBanner from '../components/ConnectionErrorBanner.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';

export default function IssueDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToast } = useToast();
  const { isAdmin } = useAuth();

  const [issue, setIssue] = useState(null);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [nextStatus, setNextStatus] = useState('Open');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadIssue = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchIssueById(id);
      setIssue(data.issue);
      setActivities(data.activities || []);
      setNextStatus(data.issue.status);
      setResolutionNotes(data.issue.resolutionNotes || '');
    } catch (err) {
      setError(extractApiError(err, 'Failed to load issue details'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadIssue();
  }, [loadIssue]);

  const handleStatusUpdate = async (event) => {
    event.preventDefault();
    if (!issue) return;
    setUpdatingStatus(true);
    try {
      const updated = await updateIssueStatus(issue._id, {
        status: nextStatus,
        resolutionNotes: resolutionNotes.trim(),
      });
      setIssue(updated.issue);
      setActivities(updated.activities || []);
      addToast({
        type: 'success',
        title: `${updated.issue.issueKey} updated`,
        message: `Status set to ${updated.issue.status}.`,
      });
    } catch (err) {
      const parsed = extractApiError(err, 'Failed to update status');
      addToast({
        type: 'error',
        title: 'Status Update Failed',
        message: parsed.message,
      });
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleDelete = async () => {
    if (!issue) return;
    setDeleting(true);
    try {
      await deleteIssue(issue._id);
      addToast({
        type: 'success',
        title: `Deleted ${issue.issueKey}`,
        message: 'Issue removed permanently from MongoDB.',
      });
      navigate('/issues');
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

  if (loading) {
    return (
      <div className="space-y-4" aria-busy="true">
        <div className="h-8 w-48 rounded bg-white/[0.06]" />
        <div className="h-64 rounded-xl border border-white/[0.08] bg-[#111622]" />
      </div>
    );
  }

  if (error || !issue) {
    return (
      <div className="space-y-4">
        <Link
          to="/issues"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-slate-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to All Issues</span>
        </Link>
        <ConnectionErrorBanner
          error={error || { message: 'Issue not found', isDbUnavailable: false }}
          onRetry={loadIssue}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Breadcrumb & Primary Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            to="/issues"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 transition-colors hover:text-slate-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to All Issues</span>
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2.5 text-xs text-slate-400">
            <span className="font-mono text-sm font-semibold text-violet-300">
              {issue.issueKey}
            </span>
            <span aria-hidden="true">·</span>
            <span>{issue.category}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              Created {formatDateTime(issue.createdAt)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Link
            to={`/issues/${issue._id}/edit`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#111622] px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-white/[0.06] whitespace-nowrap"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Edit Issue</span>
          </Link>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setConfirmDeleteOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/25 bg-rose-500/10 px-3.5 py-2 text-xs font-medium text-rose-300 transition-colors hover:bg-rose-500/20 whitespace-nowrap"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Delete</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Details Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <section className="rounded-xl border border-white/[0.08] bg-[#111622] p-6">
            <div className="flex flex-wrap items-center gap-3">
              <StatusIndicator status={issue.status} />
              <PriorityIndicator priority={issue.priority} />
            </div>

            <h2 className="mt-4 text-xl font-semibold tracking-tight text-slate-100">
              {issue.title}
            </h2>

            <div className="mt-5 border-t border-white/[0.06] pt-5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Description
              </h3>
              <p className="mt-2.5 whitespace-pre-wrap text-sm leading-relaxed text-slate-200">
                {issue.description}
              </p>
            </div>

            <div className="mt-6 border-t border-white/[0.06] pt-5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Resolution Notes
              </h3>
              {issue.resolutionNotes ? (
                <p className="mt-2.5 whitespace-pre-wrap text-sm leading-relaxed text-slate-300">
                  {issue.resolutionNotes}
                </p>
              ) : (
                <p className="mt-2 text-sm italic text-slate-500">
                  No resolution notes recorded yet.
                </p>
              )}
            </div>
          </section>

          {/* Activity History */}
          <section className="rounded-xl border border-white/[0.08] bg-[#111622]">
            <div className="flex items-center justify-between border-b border-white/[0.06] px-6 py-4">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                <History className="h-4 w-4 text-violet-400" aria-hidden="true" />
                <span>Activity History</span>
              </h3>
              <span className="font-mono text-xs text-slate-400 tabular-nums">
                {activities.length} events
              </span>
            </div>

            {activities.length === 0 ? (
              <p className="px-6 py-8 text-sm text-slate-400">
                No activity events logged for this issue.
              </p>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {activities.map((entry) => (
                  <div key={entry._id} className="px-6 py-4">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-slate-200">
                        {entry.actor}
                      </span>
                      <span
                        title={formatDateTime(entry.createdAt)}
                        className="font-mono text-slate-400 tabular-nums"
                      >
                        {formatRelativeTime(entry.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-slate-300">
                      {entry.summary}
                    </p>
                    {entry.changes?.length > 0 && (
                      <div className="mt-2 space-y-1">
                        {entry.changes.map((chg, idx) => (
                          <div
                            key={`${chg.field}-${idx}`}
                            className="font-mono text-xs text-slate-400"
                          >
                            <span className="text-slate-300">{chg.field}</span>:{' '}
                            {chg.from ? (
                              <>
                                <span className="text-slate-500 line-through">
                                  {chg.from}
                                </span>{' '}
                                →{' '}
                              </>
                            ) : null}
                            <span className="text-violet-300">
                              {chg.to || '—'}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Sidebar: Metadata & Quick Status Transition */}
        <div className="space-y-6 lg:col-span-4">
          <section className="rounded-xl border border-white/[0.08] bg-[#111622] p-5">
            <h3 className="text-sm font-semibold text-slate-100">
              Update Status
            </h3>
            <form onSubmit={handleStatusUpdate} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="quick-status"
                  className="block text-xs font-medium text-slate-400"
                >
                  Workflow Status
                </label>
                <select
                  id="quick-status"
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0B0F17] px-3 py-2 text-sm text-slate-100 focus:border-violet-500 focus:outline-none"
                >
                  {ISSUE_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="quick-notes"
                  className="block text-xs font-medium text-slate-400"
                >
                  Resolution Notes
                </label>
                <textarea
                  id="quick-notes"
                  rows={3}
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  placeholder="Optional verification or fix summary..."
                  maxLength={2000}
                  className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0B0F17] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={updatingStatus}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-violet-500 disabled:opacity-60"
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>{updatingStatus ? 'Updating...' : 'Apply Status'}</span>
              </button>
            </form>
          </section>

          <section className="rounded-xl border border-white/[0.08] bg-[#111622] p-5">
            <h3 className="text-sm font-semibold text-slate-100">
              Issue Metadata
            </h3>
            <dl className="mt-4 divide-y divide-white/[0.06] text-xs">
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-slate-400">Assignee</dt>
                <dd className="font-medium text-slate-200">{issue.assignee}</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-slate-400">Reporter</dt>
                <dd className="font-medium text-slate-200">{issue.reporter}</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-slate-400">Category</dt>
                <dd className="font-medium text-slate-200">{issue.category}</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-slate-400">Created</dt>
                <dd className="font-mono text-slate-300 tabular-nums">
                  {formatDateTime(issue.createdAt)}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-slate-400">Last Updated</dt>
                <dd className="font-mono text-slate-300 tabular-nums">
                  {formatDateTime(issue.updatedAt)}
                </dd>
              </div>
              {issue.resolvedAt && (
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-slate-400">Resolved At</dt>
                  <dd className="font-mono text-emerald-300 tabular-nums">
                    {formatDateTime(issue.resolvedAt)}
                  </dd>
                </div>
              )}
            </dl>
          </section>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDeleteOpen}
        title={`Delete ${issue.issueKey}?`}
        description={`This permanently removes "${issue.title}" from MongoDB.`}
        confirmLabel="Delete Issue"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </div>
  );
}
