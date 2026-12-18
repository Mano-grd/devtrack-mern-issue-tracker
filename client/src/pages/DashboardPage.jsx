import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, RefreshCw } from 'lucide-react';
import { fetchDashboardStats } from '../services/issueService.js';
import { PRIORITY_STYLES, STATUS_STYLES } from '../utils/constants.js';
import { extractApiError, formatRelativeTime } from '../utils/formatters.js';
import ConnectionErrorBanner from '../components/ConnectionErrorBanner.jsx';
import { DashboardSkeleton } from '../components/LoadingSkeleton.jsx';
import EmptyState from '../components/EmptyState.jsx';
import StatusIndicator from '../components/StatusIndicator.jsx';
import PriorityIndicator from '../components/PriorityIndicator.jsx';

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchDashboardStats();
      setStats(data);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load dashboard metrics'));
      setStats(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  if (loading && !stats) {
    return <DashboardSkeleton />;
  }

  if (error) {
    return (
      <div className="space-y-6">
        <ConnectionErrorBanner
          error={error}
          onRetry={loadStats}
          retrying={loading}
        />
      </div>
    );
  }

  const summary = stats?.summary || {};
  const totalIssues = summary.totalIssues || 0;

  const kpiCards = [
    { label: 'Total Issues', value: summary.totalIssues ?? 0, tone: 'text-slate-100' },
    { label: 'Open', value: summary.openIssues ?? 0, tone: 'text-sky-400' },
    { label: 'In Progress', value: summary.inProgressIssues ?? 0, tone: 'text-violet-400' },
    { label: 'Resolved', value: summary.resolvedIssues ?? 0, tone: 'text-emerald-400' },
    { label: 'Critical', value: summary.criticalIssues ?? 0, tone: 'text-rose-400' },
    {
      label: 'Resolution Rate',
      value: `${summary.resolutionRate ?? 0}%`,
      tone: 'text-slate-100',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Summary Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-100">
            Engineering Bug &amp; Issue Telemetry
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Live workspace metrics aggregated directly from MongoDB.
          </p>
        </div>
        <button
          type="button"
          onClick={loadStats}
          disabled={loading}
          className="inline-flex items-center gap-2 self-start rounded-lg border border-white/10 bg-[#111622] px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-white/[0.06] disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>Refresh</span>
        </button>
      </div>

      {/* KPI Cards */}
      <section
        aria-label="Key issue metrics"
        className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6"
      >
        {kpiCards.map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-white/[0.08] bg-[#111622] p-4"
          >
            <p className="text-xs font-medium text-slate-400">{card.label}</p>
            <p
              className={`mt-2.5 font-mono text-2xl font-semibold tracking-tight tabular-nums ${card.tone}`}
            >
              {card.value}
            </p>
          </div>
        ))}
      </section>

      {/* Priority & Status Distributions */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-white/[0.08] bg-[#111622] p-5">
          <div className="flex items-center justify-between border-b border-white/[0.06] pb-3.5">
            <h3 className="text-sm font-semibold text-slate-100">
              Priority Distribution
            </h3>
            <span className="font-mono text-xs text-slate-400 tabular-nums">
              {totalIssues} total
            </span>
          </div>
          <div className="mt-4 space-y-4">
            {(stats?.priorityDistribution || []).map((item) => {
              const pct =
                totalIssues > 0 ? Math.round((item.count / totalIssues) * 100) : 0;
              const style = PRIORITY_STYLES[item.label] || PRIORITY_STYLES.Medium;
              return (
                <div key={item.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <PriorityIndicator priority={item.label} />
                    <span className="font-mono text-slate-300 tabular-nums">
                      {item.count} <span className="text-slate-500">({pct}%)</span>
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.05]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${style.bar}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#111622] p-5">
          <div className="flex items-center justify-between border-b border-white/[0.06] pb-3.5">
            <h3 className="text-sm font-semibold text-slate-100">
              Workflow Status Breakdown
            </h3>
            <span className="font-mono text-xs text-slate-400 tabular-nums">
              {summary.completedIssues ?? 0} completed
            </span>
          </div>
          <div className="mt-4 space-y-4">
            {(stats?.statusDistribution || []).map((item) => {
              const pct =
                totalIssues > 0 ? Math.round((item.count / totalIssues) * 100) : 0;
              const style = STATUS_STYLES[item.label] || STATUS_STYLES.Open;
              return (
                <div key={item.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <StatusIndicator status={item.label} />
                    <span className="font-mono text-slate-300 tabular-nums">
                      {item.count} <span className="text-slate-500">({pct}%)</span>
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.05]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${style.bar}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Recent Issues & Recent Activity */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="rounded-xl border border-white/[0.08] bg-[#111622] xl:col-span-7">
          <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4">
            <h3 className="text-sm font-semibold text-slate-100">
              Recent Issues
            </h3>
            <Link
              to="/issues"
              className="inline-flex items-center gap-1 text-xs font-medium text-violet-400 transition-colors hover:text-violet-300 whitespace-nowrap"
            >
              <span>View all</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {stats?.recentIssues?.length ? (
            <div className="divide-y divide-white/[0.06]">
              {stats.recentIssues.map((issue) => (
                <button
                  key={issue._id}
                  type="button"
                  onClick={() => navigate(`/issues/${issue._id}`)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left transition-colors hover:bg-white/[0.03]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <span className="font-mono font-medium text-slate-300">
                        {issue.issueKey}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{issue.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{issue.assignee}</span>
                    </div>
                    <p className="mt-1 truncate text-sm font-medium text-slate-100">
                      {issue.title}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <PriorityIndicator priority={issue.priority} />
                    <StatusIndicator status={issue.status} />
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No issues logged yet"
              description="Create your first bug report or seed demo issues from the backend to populate the dashboard."
              actionLabel="Create First Issue"
              onAction={() => navigate('/issues/new')}
            />
          )}
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#111622] xl:col-span-5">
          <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4">
            <h3 className="text-sm font-semibold text-slate-100">
              Recent Activity
            </h3>
            <span className="text-xs text-slate-400">Audit trail</span>
          </div>

          {stats?.recentActivity?.length ? (
            <div className="divide-y divide-white/[0.06]">
              {stats.recentActivity.map((item) => (
                <div key={item._id} className="px-5 py-3.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                    <span className="font-medium text-slate-200 truncate">
                      {item.actor}
                    </span>
                    <span className="font-mono tabular-nums whitespace-nowrap shrink-0">
                      {formatRelativeTime(item.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">
                    <span className="font-mono text-violet-300">
                      {item.issueKey}
                    </span>{' '}
                    — {item.summary}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="No activity recorded"
              description="Activity events are recorded automatically when issues are created, updated, transitioned, or deleted."
            />
          )}
        </div>
      </section>
    </div>
  );
}
