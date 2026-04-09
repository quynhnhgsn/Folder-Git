import { useState, useMemo } from 'react';
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion';
import { ChevronDown, Lightbulb, ClipboardCheck } from 'lucide-react';

interface ActionChecklistProps {
  items: Array<{
    id: string;
    text: string;
    severity: 'critical' | 'warning' | 'info';
    suggestion: string;
  }>;
}

const severityOrder = { critical: 0, warning: 1, info: 2 };

const severityDot: Record<string, string> = {
  critical: '#ef4444',
  warning: '#f59e0b',
  info: '#3b82f6',
};

function getProgressColor(pct: number): string {
  if (pct > 80) return '#10b981';
  if (pct >= 50) return '#f59e0b';
  return '#ef4444';
}

export default function ActionChecklist({ items }: ActionChecklistProps) {
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const sorted = useMemo(
    () => [...items].sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]),
    [items]
  );

  const total = items.length;
  const done = checked.size;
  const pct = total > 0 ? (done / total) * 100 : 0;
  const progressColor = getProgressColor(pct);

  const toggle = (id: string) => {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="rounded-2xl border border-white/[0.06] bg-white/[0.03] backdrop-blur-xl overflow-hidden"
      style={{
        background:
          'linear-gradient(135deg, rgba(255,255,255,0.03) 0%, rgba(255,255,255,0.01) 100%)',
      }}
    >
      {/* Header */}
      <div className="px-5 pt-5 pb-4">
        <div className="flex items-center gap-2.5 mb-4">
          <div className="p-1.5 rounded-lg bg-gradient-to-br from-cyan-500/20 to-purple-500/20 border border-white/[0.06]">
            <ClipboardCheck size={16} className="text-cyan-400" />
          </div>
          <h3 className="text-sm font-semibold text-white tracking-wide">Action Checklist</h3>
          <span className="ml-auto text-xs text-slate-400">
            Fixed {done}/{total} issues
          </span>
        </div>

        {/* Progress Bar */}
        <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
          <motion.div
            className="h-full rounded-full"
            style={{ backgroundColor: progressColor }}
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
          />
        </div>
      </div>

      {/* Divider */}
      <div className="h-px bg-gradient-to-r from-transparent via-white/[0.06] to-transparent" />

      {/* Items */}
      <div className="p-3">
        <LayoutGroup>
          {sorted.map((item, i) => {
            const isChecked = checked.has(item.id);
            const isExpanded = expandedId === item.id;

            return (
              <motion.div
                layout
                key={item.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05, duration: 0.3 }}
                className="mb-1.5 last:mb-0"
              >
                <div
                  className={`rounded-lg border transition-all ${
                    isChecked
                      ? 'bg-white/[0.01] border-white/[0.04]'
                      : 'bg-white/[0.02] border-white/[0.06] hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="flex items-start gap-3 p-3">
                    {/* Custom Checkbox */}
                    <button
                      onClick={() => toggle(item.id)}
                      className="mt-0.5 flex-shrink-0"
                    >
                      <div
                        className={`w-[18px] h-[18px] rounded border-[1.5px] flex items-center justify-center transition-all ${
                          isChecked
                            ? 'bg-emerald-500/20 border-emerald-500'
                            : 'border-white/20 hover:border-white/40'
                        }`}
                      >
                        <motion.svg
                          viewBox="0 0 12 12"
                          className="w-3 h-3"
                          initial={false}
                        >
                          <motion.path
                            d="M2 6L5 9L10 3"
                            fill="none"
                            stroke="#10b981"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            initial={{ pathLength: 0, opacity: 0 }}
                            animate={{
                              pathLength: isChecked ? 1 : 0,
                              opacity: isChecked ? 1 : 0,
                            }}
                            transition={{ duration: 0.2 }}
                          />
                        </motion.svg>
                      </div>
                    </button>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        {/* Severity Dot */}
                        <span
                          className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                          style={{ backgroundColor: severityDot[item.severity] }}
                        />
                        <span
                          className={`text-sm leading-snug transition-all ${
                            isChecked
                              ? 'text-slate-600 line-through'
                              : 'text-slate-200'
                          }`}
                        >
                          {item.text}
                        </span>
                      </div>

                      {/* Suggestion Toggle */}
                      {item.suggestion && (
                        <button
                          onClick={() => setExpandedId(isExpanded ? null : item.id)}
                          className="flex items-center gap-1 mt-1.5 text-[11px] text-cyan-500 hover:text-cyan-400 transition-colors"
                        >
                          <Lightbulb size={11} />
                          <span>How to fix</span>
                          <motion.span
                            animate={{ rotate: isExpanded ? 180 : 0 }}
                            transition={{ duration: 0.2 }}
                          >
                            <ChevronDown size={11} />
                          </motion.span>
                        </button>
                      )}

                      <AnimatePresence>
                        {isExpanded && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="overflow-hidden"
                          >
                            <div className="mt-2 p-2.5 rounded-md bg-cyan-500/5 border border-cyan-500/10">
                              <p className="text-[11px] text-cyan-200/70 leading-relaxed">
                                {item.suggestion}
                              </p>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </LayoutGroup>
      </div>
    </motion.div>
  );
}
