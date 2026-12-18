import { DatabaseZap, RefreshCw } from 'lucide-react';

export default function ConnectionErrorBanner({ error, onRetry, retrying = false }) {
  if (!error) return null;

  return (
    <div
      role="alert"
      className="rounded-xl border border-rose-500/30 bg-rose-950/25 p-5"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-rose-500/25 bg-rose-500/10 text-rose-400">
            <DatabaseZap className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-rose-200">
              {error.isDbUnavailable
                ? 'MongoDB Connection Required'
                : 'API Connection Error'}
            </h2>
            <p className="mt-1 text-sm text-rose-200/80">{error.message}</p>
            {error.isDbUnavailable && (
              <p className="mt-2 text-xs text-slate-400">
                DevTrack persists all issues and activity logs exclusively in MongoDB. Set{' '}
                <code className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-slate-200">
                  MONGODB_URI
                </code>{' '}
                in your environment or{' '}
                <code className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-slate-200">
                  server/.env
                </code>{' '}
                and ensure your MongoDB instance or Atlas cluster is reachable.
              </p>
            )}
          </div>
        </div>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            disabled={retrying}
            className="inline-flex items-center gap-2 self-start rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-xs font-medium text-slate-100 transition-colors hover:bg-white/10 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${retrying ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{retrying ? 'Retrying...' : 'Retry Connection'}</span>
          </button>
        )}
      </div>
    </div>
  );
}
