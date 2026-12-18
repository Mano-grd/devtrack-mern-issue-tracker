import { useState } from 'react';
import {
  ISSUE_CATEGORIES,
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
} from '../utils/constants.js';
import { useAuth } from '../hooks/useAuth.jsx';

export default function IssueForm({
  initialValues,
  onSubmit,
  onCancel,
  submitLabel = 'Save Issue',
  submitting = false,
  isEdit = false,
}) {
  const { user } = useAuth();
  const verifiedReporter = isEdit
    ? initialValues?.reporter || user?.name || 'Authenticated User'
    : user?.name || 'Authenticated User';

  const [values, setValues] = useState({
    title: initialValues?.title || '',
    description: initialValues?.description || '',
    status: initialValues?.status || 'Open',
    priority: initialValues?.priority || 'Medium',
    category: initialValues?.category || 'Bug',
    assignee:
      initialValues?.assignee === 'Unassigned'
        ? ''
        : initialValues?.assignee || '',
    resolutionNotes: initialValues?.resolutionNotes || '',
  });

  const [errors, setErrors] = useState({});

  const validate = () => {
    const nextErrors = {};
    const trimmedTitle = values.title.trim();
    const trimmedDesc = values.description.trim();

    if (trimmedTitle.length < 3) {
      nextErrors.title = 'Title must be at least 3 characters.';
    } else if (trimmedTitle.length > 140) {
      nextErrors.title = 'Title cannot exceed 140 characters.';
    }

    if (trimmedDesc.length < 10) {
      nextErrors.description = 'Description must be at least 10 characters.';
    } else if (trimmedDesc.length > 5000) {
      nextErrors.description = 'Description cannot exceed 5000 characters.';
    }

    if (values.assignee.trim().length > 80) {
      nextErrors.assignee = 'Assignee name cannot exceed 80 characters.';
    }

    if (values.resolutionNotes.trim().length > 2000) {
      nextErrors.resolutionNotes =
        'Resolution notes cannot exceed 2000 characters.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleChange = (field) => (event) => {
    const val = event.target.value;
    setValues((prev) => ({ ...prev, [field]: val }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!validate()) return;
    onSubmit({
      title: values.title.trim(),
      description: values.description.trim(),
      status: values.status,
      priority: values.priority,
      category: values.category,
      assignee: values.assignee.trim() || 'Unassigned',
      resolutionNotes: values.resolutionNotes.trim(),
    });
  };

  const inputBase =
    'mt-1.5 w-full rounded-lg border border-white/10 bg-[#0B0F17] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500';

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <div>
        <label
          htmlFor="issue-title"
          className="block text-sm font-medium text-slate-200"
        >
          Issue Title <span className="text-rose-400">*</span>
        </label>
        <input
          id="issue-title"
          name="title"
          type="text"
          value={values.title}
          onChange={handleChange('title')}
          placeholder="Concise summary of the defect or task"
          maxLength={140}
          className={inputBase}
        />
        {errors.title && (
          <p className="mt-1.5 text-xs text-rose-400">{errors.title}</p>
        )}
      </div>

      <div>
        <label
          htmlFor="issue-description"
          className="block text-sm font-medium text-slate-200"
        >
          Description &amp; Reproduction Steps{' '}
          <span className="text-rose-400">*</span>
        </label>
        <textarea
          id="issue-description"
          name="description"
          rows={5}
          value={values.description}
          onChange={handleChange('description')}
          placeholder="Describe expected vs. actual behavior, environment, and reproduction steps..."
          maxLength={5000}
          className={inputBase}
        />
        {errors.description && (
          <p className="mt-1.5 text-xs text-rose-400">{errors.description}</p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <div>
          <label
            htmlFor="issue-status"
            className="block text-sm font-medium text-slate-200"
          >
            Status
          </label>
          <select
            id="issue-status"
            name="status"
            value={values.status}
            onChange={handleChange('status')}
            className={inputBase}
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
            htmlFor="issue-priority"
            className="block text-sm font-medium text-slate-200"
          >
            Priority
          </label>
          <select
            id="issue-priority"
            name="priority"
            value={values.priority}
            onChange={handleChange('priority')}
            className={inputBase}
          >
            {ISSUE_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="issue-category"
            className="block text-sm font-medium text-slate-200"
          >
            Category
          </label>
          <select
            id="issue-category"
            name="category"
            value={values.category}
            onChange={handleChange('category')}
            className={inputBase}
          >
            {ISSUE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label
            htmlFor="issue-reporter"
            className="block text-sm font-medium text-slate-200"
          >
            Reporter{' '}
            <span className="font-normal text-xs text-slate-400">
              (Verified Identity)
            </span>
          </label>
          <input
            id="issue-reporter"
            name="reporter"
            type="text"
            value={verifiedReporter}
            readOnly
            disabled
            className={`${inputBase} cursor-not-allowed bg-[#0B0F17]/60 text-slate-400`}
          />
          <p className="mt-1 text-[11px] text-slate-500">
            Derived automatically from your authenticated account.
          </p>
        </div>

        <div>
          <label
            htmlFor="issue-assignee"
            className="block text-sm font-medium text-slate-200"
          >
            Assignee
          </label>
          <input
            id="issue-assignee"
            name="assignee"
            type="text"
            value={values.assignee}
            onChange={handleChange('assignee')}
            placeholder="Leave blank for Unassigned"
            maxLength={80}
            className={inputBase}
          />
          {errors.assignee && (
            <p className="mt-1.5 text-xs text-rose-400">{errors.assignee}</p>
          )}
        </div>
      </div>

      <div>
        <label
          htmlFor="issue-resolution"
          className="block text-sm font-medium text-slate-200"
        >
          Resolution Notes {isEdit ? '' : '(Optional)'}
        </label>
        <textarea
          id="issue-resolution"
          name="resolutionNotes"
          rows={3}
          value={values.resolutionNotes}
          onChange={handleChange('resolutionNotes')}
          placeholder="Document root cause, mitigation, or verification details..."
          maxLength={2000}
          className={inputBase}
        />
        {errors.resolutionNotes && (
          <p className="mt-1.5 text-xs text-rose-400">
            {errors.resolutionNotes}
          </p>
        )}
      </div>

      <div className="flex items-center justify-end gap-3 border-t border-white/[0.08] pt-5">
        <button
          type="button"
          onClick={onCancel}
          disabled={submitting}
          className="rounded-lg border border-white/10 bg-white/[0.03] px-4 py-2 text-sm font-medium text-slate-200 transition-colors hover:bg-white/[0.07] disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-violet-600 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-violet-500 disabled:opacity-60 whitespace-nowrap shrink-0"
        >
          {submitting ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
