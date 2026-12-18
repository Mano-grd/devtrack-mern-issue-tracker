import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Database, Server, Layers, ShieldCheck } from 'lucide-react';
import { fetchHealth } from '../services/issueService.js';
import { useAuth } from '../hooks/useAuth.jsx';
import {
  ISSUE_CATEGORIES,
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
} from '../utils/constants.js';
import StatusIndicator from '../components/StatusIndicator.jsx';
import PriorityIndicator from '../components/PriorityIndicator.jsx';

export default function SettingsPage() {
  const { user } = useAuth();
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);

  const checkHealth = useCallback(async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const data = await fetchHealth();
      setHealth(data);
    } catch {
      setFetchError(
        'Could not reach Express backend at /api/health. Verify the server process is running.'
      );
      setHealth(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  const dbConnected = Boolean(health?.database?.connected);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-100">
            System Settings &amp; Architecture
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Runtime diagnostics, database connection state, security posture, and DevTrack workflow specification.
          </p>
        </div>
        <button
          type="button"
          onClick={checkHealth}
          disabled={loading}
          className="inline-flex items-center gap-2 self-start rounded-lg border border-white/10 bg-[#111622] px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-white/[0.06] disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>Refresh Diagnostics</span>
        </button>
      </div>

      {/* Live Backend & Database Health */}
      <section className="rounded-xl border border-white/[0.08] bg-[#111622] p-6">
        <div className="flex items-center gap-2.5 border-b border-white/[0.06] pb-4">
          <Database className="h-4 w-4 text-violet-400" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-slate-100">
            Backend &amp; MongoDB Connectivity
          </h3>
        </div>

        {fetchError ? (
          <p className="mt-4 text-sm text-rose-400">{fetchError}</p>
        ) : (
          <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-white/[0.06] bg-[#0B0F17] p-3.5">
              <dt className="text-xs text-slate-400">MongoDB Status</dt>
              <dd
                className={`mt-1.5 font-mono text-sm font-semibold ${
                  dbConnected ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {loading
                  ? 'Checking...'
                  : dbConnected
                  ? 'Connected'
                  : 'Disconnected'}
              </dd>
            </div>
            <div className="rounded-lg border border-white/[0.06] bg-[#0B0F17] p-3.5">
              <dt className="text-xs text-slate-400">Database Name</dt>
              <dd className="mt-1.5 font-mono text-sm text-slate-200">
                {health?.database?.dbName || '—'}
              </dd>
            </div>
            <div className="rounded-lg border border-white/[0.06] bg-[#0B0F17] p-3.5">
              <dt className="text-xs text-slate-400">API Uptime</dt>
              <dd className="mt-1.5 font-mono text-sm text-slate-200 tabular-nums">
                {health?.uptimeSeconds !== undefined
                  ? `${health.uptimeSeconds}s`
                  : '—'}
              </dd>
            </div>
            <div className="rounded-lg border border-white/[0.06] bg-[#0B0F17] p-3.5">
              <dt className="text-xs text-slate-400">Environment</dt>
              <dd className="mt-1.5 font-mono text-sm text-slate-200">
                {health?.environment || '—'}
              </dd>
            </div>
          </dl>
        )}

        {health?.database?.error && (
          <div className="mt-4 rounded-lg border border-rose-500/25 bg-rose-950/20 p-3.5 text-xs text-rose-200">
            <span className="font-semibold">Connection Diagnostic:</span>{' '}
            {health.database.error}
          </div>
        )}
      </section>

      {/* Security & Access Control */}
      <section className="rounded-xl border border-white/[0.08] bg-[#111622] p-6">
        <div className="flex items-center gap-2.5 border-b border-white/[0.06] pb-4">
          <ShieldCheck className="h-4 w-4 text-violet-400" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-slate-100">
            Security &amp; Access Control
          </h3>
        </div>
        <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-white/[0.06] bg-[#0B0F17] p-3.5">
            <dt className="text-xs text-slate-400">Active Session</dt>
            <dd className="mt-1.5 text-sm font-medium text-slate-200">
              {user ? `${user.name} (${user.role})` : 'Unauthenticated'}
            </dd>
          </div>
          <div className="rounded-lg border border-white/[0.06] bg-[#0B0F17] p-3.5">
            <dt className="text-xs text-slate-400">Token &amp; Password Auth</dt>
            <dd className="mt-1.5 font-mono text-xs text-emerald-400">
              JWT (HS256, Memory) · bcrypt
            </dd>
          </div>
          <div className="rounded-lg border border-white/[0.06] bg-[#0B0F17] p-3.5">
            <dt className="text-xs text-slate-400">API Protections</dt>
            <dd className="mt-1.5 font-mono text-xs text-slate-300">
              Rate Limit · Helmet CSP · Strict CORS
            </dd>
          </div>
        </dl>
      </section>

      {/* Taxonomy Reference */}
      <section className="rounded-xl border border-white/[0.08] bg-[#111622] p-6">
        <div className="flex items-center gap-2.5 border-b border-white/[0.06] pb-4">
          <Layers className="h-4 w-4 text-violet-400" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-slate-100">
            Issue Schema Taxonomy
          </h3>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div>
            <h4 className="text-xs font-medium text-slate-400">
              Workflow Statuses
            </h4>
            <div className="mt-3 flex flex-wrap gap-2">
              {ISSUE_STATUSES.map((s) => (
                <StatusIndicator key={s} status={s} />
              ))}
            </div>
          </div>

          <div>
            <h4 className="text-xs font-medium text-slate-400">
              Severity Priorities
            </h4>
            <div className="mt-3 flex flex-col gap-2">
              {ISSUE_PRIORITIES.map((p) => (
                <PriorityIndicator key={p} priority={p} />
              ))}
            </div>
          </div>

          <div>
            <h4 className="text-xs font-medium text-slate-400">
              Supported Categories
            </h4>
            <p className="mt-3 text-xs leading-relaxed text-slate-300">
              {ISSUE_CATEGORIES.join(' · ')}
            </p>
          </div>
        </div>
      </section>

      {/* About & Seed Instructions */}
      <section className="rounded-xl border border-white/[0.08] bg-[#111622] p-6">
        <div className="flex items-center gap-2.5 border-b border-white/[0.06] pb-4">
          <Server className="h-4 w-4 text-violet-400" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-slate-100">
            About DevTrack — Frigga Cloud Labs Assessment
          </h3>
        </div>
        <div className="mt-4 space-y-3 text-sm leading-relaxed text-slate-300">
          <p>
            DevTrack is a full-stack MERN Issue Tracking and Bug Management
            System powered by React, Vite, Tailwind CSS, Express.js, and MongoDB
            with Mongoose. All issues, status transitions, and activity audit
            histories persist directly in MongoDB with strict schema validation
            and centralized error handling.
          </p>
          <p className="text-xs text-slate-400">
            To populate sample issues into your configured MongoDB database, run
            the explicit backend seed script:
          </p>
          <pre className="overflow-x-auto rounded-lg border border-white/10 bg-[#0B0F17] p-3 font-mono text-xs text-violet-300">
            cd server &amp;&amp; npm run seed -- --reset
          </pre>
        </div>
      </section>
    </div>
  );
}
