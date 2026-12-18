import {
  AlertOctagon,
  ArrowUp,
  Minus,
  ArrowDown,
} from 'lucide-react';
import { PRIORITY_STYLES } from '../utils/constants.js';

const PRIORITY_ICONS = {
  Critical: AlertOctagon,
  High: ArrowUp,
  Medium: Minus,
  Low: ArrowDown,
};

export default function PriorityIndicator({ priority }) {
  const style = PRIORITY_STYLES[priority] || PRIORITY_STYLES.Medium;
  const Icon = PRIORITY_ICONS[priority] || Minus;

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${style.text}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{priority}</span>
    </span>
  );
}
