export const ISSUE_STATUSES = [
  'Open',
  'In Progress',
  'In Review',
  'Resolved',
  'Closed',
];

export const ISSUE_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

export const ISSUE_CATEGORIES = [
  'Bug',
  'Frontend',
  'Backend',
  'API',
  'Database',
  'Security',
  'Performance',
  'UI/UX',
  'DevOps',
  'Other',
];

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'priority_desc', label: 'Highest priority' },
  { value: 'priority_asc', label: 'Lowest priority' },
  { value: 'updated', label: 'Recently updated' },
];

export const STATUS_STYLES = {
  Open: {
    text: 'text-sky-400',
    surface: 'bg-sky-500/10 border-sky-500/20',
    bar: 'bg-sky-400',
  },
  'In Progress': {
    text: 'text-violet-400',
    surface: 'bg-violet-500/10 border-violet-500/20',
    bar: 'bg-violet-400',
  },
  'In Review': {
    text: 'text-amber-400',
    surface: 'bg-amber-500/10 border-amber-500/20',
    bar: 'bg-amber-400',
  },
  Resolved: {
    text: 'text-emerald-400',
    surface: 'bg-emerald-500/10 border-emerald-500/20',
    bar: 'bg-emerald-400',
  },
  Closed: {
    text: 'text-slate-400',
    surface: 'bg-slate-500/10 border-slate-500/20',
    bar: 'bg-slate-400',
  },
};

export const PRIORITY_STYLES = {
  Critical: {
    text: 'text-rose-400',
    surface: 'bg-rose-500/10 border-rose-500/20',
    bar: 'bg-rose-500',
  },
  High: {
    text: 'text-orange-400',
    surface: 'bg-orange-500/10 border-orange-500/20',
    bar: 'bg-orange-400',
  },
  Medium: {
    text: 'text-sky-400',
    surface: 'bg-sky-500/10 border-sky-500/20',
    bar: 'bg-sky-400',
  },
  Low: {
    text: 'text-slate-400',
    surface: 'bg-slate-500/10 border-slate-500/20',
    bar: 'bg-slate-500',
  },
};
