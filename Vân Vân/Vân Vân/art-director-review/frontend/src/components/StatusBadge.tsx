import { motion } from 'framer-motion';
import { CheckCircle2, AlertTriangle, XCircle, Clock } from 'lucide-react';

type Status = 'APPROVED' | 'REVISION_NEEDED' | 'REJECTED' | 'PENDING';

interface StatusBadgeProps {
  status: Status;
  size?: 'sm' | 'md';
}

const config: Record<Status, {
  label: string;
  bg: string;
  text: string;
  glow: string;
  icon: typeof CheckCircle2;
}> = {
  APPROVED: {
    label: 'Approved',
    bg: 'bg-emerald-500/10 border-emerald-500/30',
    text: 'text-emerald-400',
    glow: 'glow-green',
    icon: CheckCircle2,
  },
  REVISION_NEEDED: {
    label: 'Revision Needed',
    bg: 'bg-amber-500/10 border-amber-500/30',
    text: 'text-amber-400',
    glow: 'glow-yellow',
    icon: AlertTriangle,
  },
  REJECTED: {
    label: 'Rejected',
    bg: 'bg-red-500/10 border-red-500/30',
    text: 'text-red-400',
    glow: 'glow-red',
    icon: XCircle,
  },
  PENDING: {
    label: 'Pending',
    bg: 'bg-slate-500/10 border-slate-500/30',
    text: 'text-slate-400',
    glow: '',
    icon: Clock,
  },
};

export default function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
  const c = config[status] || config.PENDING;
  const Icon = c.icon;
  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-xs gap-1' : 'px-3 py-1 text-sm gap-1.5';
  const iconSize = size === 'sm' ? 12 : 14;

  return (
    <motion.span
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className={`inline-flex items-center ${sizeClasses} rounded-full border font-medium ${c.bg} ${c.text} ${c.glow}`}
    >
      <Icon size={iconSize} />
      {c.label}
    </motion.span>
  );
}
