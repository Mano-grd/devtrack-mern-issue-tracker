import {
  CircleDot,
  Clock,
  Eye,
  CheckCircle2,
  Archive,
} from 'lucide-react';
import { STATUS_STYLES } from '../utils/constants.js';

const STATUS_ICONS = {
  Open: CircleDot,
  'In Progress': Clock,
  'In Review': Eye,
  Resolved: CheckCircle2,
  Closed: Archive,
};

export default function StatusIndicator({ status }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.Open;
  const Icon = STATUS_ICONS[status] || CircleDot;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap shrink-0 ${style.surface} ${style.text}`}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
