import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { createIssue } from '../services/issueService.js';
import { extractApiError } from '../utils/formatters.js';
import { useToast } from '../hooks/useToast.jsx';
import IssueForm from '../components/IssueForm.jsx';
import ConnectionErrorBanner from '../components/ConnectionErrorBanner.jsx';

export default function CreateIssuePage() {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState(null);

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    setApiError(null);
    try {
      const created = await createIssue(payload);
      addToast({
        type: 'success',
        title: `Created ${created.issueKey}`,
        message: 'Issue persisted to MongoDB.',
      });
      navigate(`/issues/${created._id}`);
    } catch (err) {
      const parsed = extractApiError(err, 'Failed to create issue');
      setApiError(parsed);
      addToast({
        type: 'error',
        title: 'Create Issue Failed',
        message: parsed.message,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Link
            to="/issues"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 transition-colors hover:text-slate-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to All Issues</span>
          </Link>
          <h2 className="mt-2 text-xl font-semibold tracking-tight text-slate-100">
            Report New Issue
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Provide clear reproduction details, priority, and ownership for triage.
          </p>
        </div>
      </div>

      {apiError && <ConnectionErrorBanner error={apiError} />}

      <div className="rounded-xl border border-white/[0.08] bg-[#111622] p-6">
        <IssueForm
          onSubmit={handleSubmit}
          onCancel={() => navigate('/issues')}
          submitLabel="Create Issue"
          submitting={submitting}
        />
      </div>
    </div>
  );
}
