import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <p className="font-mono text-sm font-semibold text-violet-400">404</p>
      <h2 className="mt-2 text-2xl font-semibold text-slate-100">
        Page Not Found
      </h2>
      <p className="mt-2 max-w-md text-sm text-slate-400">
        The requested route does not exist in DevTrack.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-violet-500"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Return to Dashboard</span>
      </Link>
    </div>
  );
}
