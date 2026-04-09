import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertOctagon, AlertTriangle, Info, ChevronDown, Lightbulb } from 'lucide-react';

interface IssueCardProps {
  title: string;
  description: string;
  severity: 'critical' | 'warning' | 'info';
  category: string;
  suggestion?: string;
  index?: number;
}

const severityConfig = {
  critical: {
    label: 'Critical',
    color: '#ef4444',
    border: 'border-l-red-500',
    bg: 'bg-red-500/10',
    text: 'text-red-400',
    icon: AlertOctagon,
  },
  warning: {
    label: 'Warning',
    color: '#f59e0b',
    border: 'border-l-amber-500',
    bg: 'bg-amber-500/10',
    text: 'text-amber-400',
    icon: AlertTriangle,
  },
  info: {
    label: 'Info',
    color: '#3b82f6',
    border: 'border-l-blue-500',
    bg: 'bg-blue-500/10',
    text: 'text-blue-400',
    icon: Info,
  },
};

export default function IssueCard({
  title,
  description,
  severity,
  category,
  suggestion,
  index = 0,
}: IssueCardProps) {
  const [expanded, setExpanded] = useState(false);
  const config = severityConfig[severity];
  const Icon = config.icon;

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.08, duration: 0.4 }}
      className={`rounded-xl border border-white/[0.06] border-l-[3px] ${config.border} bg-white/[0.03] backdrop-blur-xl overflow-hidden`}
      style={{
        background:
          'linear-gradient(135deg, rgba(255,255,255,0.03) 0%, rgba(255,255,255,0.01) 100%)',
      }}
    >
      <div className="p-4">
        {/* Header */}
        <div className="flex items-start gap-3">
          <div
            className="mt-0.5 p-1.5 rounded-lg"
            style={{ backgroundColor: `${config.color}15` }}
          >
            <Icon size={16} style={{ color: config.color }} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider border ${config.bg} ${config.text}`}
                style={{ borderColor: `${config.color}30` }}
              >
                {config.label}
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium text-slate-400 bg-slate-500/10 border border-slate-500/20">
                {category}
              </span>
            </div>
            <h4 className="text-sm font-semibold text-white leading-snug">{title}</h4>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">{description}</p>
          </div>
        </div>

        {/* Suggestion Toggle */}
        {suggestion && (
          <div className="mt-3">
            <button
              onClick={() => setExpanded(!expanded)}
              className="flex items-center gap-1.5 text-xs font-medium text-cyan-400 hover:text-cyan-300 transition-colors group"
            >
              <Lightbulb size={13} className="group-hover:drop-shadow-[0_0_4px_rgba(6,182,212,0.5)]" />
              <span>Suggestion</span>
              <motion.span
                animate={{ rotate: expanded ? 180 : 0 }}
                transition={{ duration: 0.2 }}
              >
                <ChevronDown size={13} />
              </motion.span>
            </button>

            <AnimatePresence>
              {expanded && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.25 }}
                  className="overflow-hidden"
                >
                  <div className="mt-2 p-3 rounded-lg bg-cyan-500/5 border border-cyan-500/10">
                    <p className="text-xs text-cyan-200/80 leading-relaxed">{suggestion}</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </motion.div>
  );
}
