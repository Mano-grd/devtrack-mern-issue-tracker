import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { fetchIssueById, updateIssue } from '../services/issueService.js';
import { extractApiError } from '../utils/formatters.js';
import { useToast } from '../hooks/useToast.jsx';
import IssueForm from '../components/IssueForm.jsx';
import ConnectionErrorBanner from '../components/ConnectionErrorBanner.jsx';

export default function EditIssuePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [issue, setIssue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const loadIssue = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchIssueById(id);
      setIssue(data.issue);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load issue for editing'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadIssue();
  }, [loadIssue]);

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    setError(null);
    try {
      const updated = await updateIssue(id, payload);
      addToast({
        type: 'success',
        title: `Updated ${updated.issue.issueKey}`,
        message: 'Changes persisted to MongoDB.',
      });
      navigate(`/issues/${id}`);
    } catch (err) {
      const parsed = extractApiError(err, 'Failed to update issue');
      setError(parsed);
      addToast({
        type: 'error',
        title: 'Update Failed',
        message: parsed.message,
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl space-y-4" aria-busy="true">
        <div className="h-7 w-44 rounded bg-white/[0.06]" />
        <div className="h-96 rounded-xl border border-white/[0.08] bg-[#111622]" />
      </div>
    );
  }

  if (error && !issue) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Link
          to="/issues"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-slate-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to All Issues</span>
        </Link>
        <ConnectionErrorBanner error={error} onRetry={loadIssue} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          to={`/issues/${id}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 transition-colors hover:text-slate-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to {issue?.issueKey || 'Issue'}</span>
        </Link>
        <h2 className="mt-2 text-xl font-semibold tracking-tight text-slate-100">
          Edit {issue?.issueKey}
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          Modified fields are diffed and recorded in the issue activity log.
        </p>
      </div>

      {error && <ConnectionErrorBanner error={error} />}

      <div className="rounded-xl border border-white/[0.08] bg-[#111622] p-6">
        <IssueForm
          initialValues={issue}
          onSubmit={handleSubmit}
          onCancel={() => navigate(`/issues/${id}`)}
          submitLabel="Save Changes"
          submitting={submitting}
          isEdit
        />
      </div>
    </div>
  );
}
