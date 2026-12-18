export function formatDateTime(dateInput) {
  if (!dateInput) return '—';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatShortDate(dateInput) {
  if (!dateInput) return '—';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function formatRelativeTime(dateInput) {
  if (!dateInput) return '—';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '—';

  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSeconds < 60) return 'Just now';
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return formatShortDate(dateInput);
}

export function extractApiError(error, fallbackMessage = 'Request failed') {
  if (error?.response?.data) {
    const data = error.response.data;
    return {
      message: data.error || fallbackMessage,
      details: Array.isArray(data.details) ? data.details : [],
      status: error.response.status,
      isDbUnavailable:
        error.response.status === 503 || data.code === 'DB_UNAVAILABLE',
    };
  }

  if (error?.request) {
    return {
      message:
        'Unable to reach the DevTrack API server. Verify the Express backend is running.',
      details: [],
      status: 0,
      isDbUnavailable: false,
    };
  }

  return {
    message: error?.message || fallbackMessage,
    details: [],
    status: 0,
    isDbUnavailable: false,
  };
}
