import { useEffect, useRef } from 'react';
import { motion, useMotionValue, useTransform, animate } from 'framer-motion';
import { Target, Palette, Link, Settings, Gamepad2, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';

interface ReviewScoreCardProps {
  overallScore: number;
  verdict: 'APPROVED' | 'REVISION_NEEDED' | 'REJECTED';
  scores: {
    composition: number;
    colorHarmony: number;
    styleConsistency: number;
    technicalQuality: number;
    gameReadiness: number;
  };
}

const verdictConfig = {
  APPROVED: {
    label: 'Approved',
    color: '#10b981',
    bg: 'bg-emerald-500/10 border-emerald-500/30',
    text: 'text-emerald-400',
    shadow: '0 0 20px rgba(16,185,129,0.3), 0 0 60px rgba(16,185,129,0.1)',
    icon: CheckCircle2,
  },
  REVISION_NEEDED: {
    label: 'Revision Needed',
    color: '#f59e0b',
    bg: 'bg-amber-500/10 border-amber-500/30',
    text: 'text-amber-400',
    shadow: '0 0 20px rgba(245,158,11,0.3), 0 0 60px rgba(245,158,11,0.1)',
    icon: AlertTriangle,
  },
  REJECTED: {
    label: 'Rejected',
    color: '#ef4444',
    bg: 'bg-red-500/10 border-red-500/30',
    text: 'text-red-400',
    shadow: '0 0 20px rgba(239,68,68,0.3), 0 0 60px rgba(239,68,68,0.1)',
    icon: XCircle,
  },
};

const categoryConfig = [
  { key: 'composition' as const, label: 'Composition', icon: Target, color: '#06b6d4' },
  { key: 'colorHarmony' as const, label: 'Color & Lighting', icon: Palette, color: '#8b5cf6' },
  { key: 'styleConsistency' as const, label: 'Style Consistency', icon: Link, color: '#ec4899' },
  { key: 'technicalQuality' as const, label: 'Technical Quality', icon: Settings, color: '#f59e0b' },
  { key: 'gameReadiness' as const, label: 'Game Readiness', icon: Gamepad2, color: '#10b981' },
];

function getScoreColor(score: number): string {
  if (score >= 7) return '#10b981';
  if (score >= 5) return '#f59e0b';
  return '#ef4444';
}

function AnimatedCounter({ value }: { value: number }) {
  const motionVal = useMotionValue(0);
  const rounded = useTransform(motionVal, (v) => v.toFixed(1));
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const controls = animate(motionVal, value, {
      duration: 1.5,
      ease: 'easeOut',
    });
    const unsubscribe = rounded.on('change', (v) => {
      if (ref.current) ref.current.textContent = v;
    });
    return () => {
      controls.stop();
      unsubscribe();
    };
  }, [value, motionVal, rounded]);

  return <span ref={ref}>0</span>;
}

function MiniDonut({
  score,
  color,
  icon: Icon,
  label,
  delay,
}: {
  score: number;
  color: string;
  icon: typeof Target;
  label: string;
  delay: number;
}) {
  const radius = 28;
  const circumference = 2 * Math.PI * radius;
  const progress = (score / 10) * circumference;
  const scoreColor = getScoreColor(score);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.5 }}
      className="flex flex-col items-center gap-1.5"
    >
      <div className="relative w-[72px] h-[72px]">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 64 64">
          <circle
            cx="32"
            cy="32"
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.06)"
            strokeWidth="5"
          />
          <motion.circle
            cx="32"
            cy="32"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: circumference - progress }}
            transition={{ delay: delay + 0.2, duration: 1, ease: 'easeOut' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <Icon size={14} style={{ color }} className="mb-0.5" />
          <span className="text-xs font-bold" style={{ color: scoreColor }}>
            {score.toFixed(1)}
          </span>
        </div>
      </div>
      <span className="text-[10px] text-slate-400 text-center leading-tight max-w-[72px]">
        {label}
      </span>
    </motion.div>
  );
}

export default function ReviewScoreCard({ overallScore, verdict, scores }: ReviewScoreCardProps) {
  const vc = verdictConfig[verdict];
  const VerdictIcon = vc.icon;
  const overallColor = getScoreColor(overallScore);

  const outerRadius = 54;
  const outerCircumference = 2 * Math.PI * outerRadius;
  const outerProgress = (overallScore / 10) * outerCircumference;

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="rounded-2xl border border-white/[0.06] bg-white/[0.03] backdrop-blur-xl p-6 shadow-2xl"
      style={{
        background:
          'linear-gradient(135deg, rgba(255,255,255,0.03) 0%, rgba(255,255,255,0.01) 100%)',
      }}
    >
      {/* Overall Score */}
      <div className="flex flex-col items-center mb-6">
        <div className="relative w-[140px] h-[140px] mb-3">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
            <circle
              cx="60"
              cy="60"
              r={outerRadius}
              fill="none"
              stroke="rgba(255,255,255,0.05)"
              strokeWidth="7"
            />
            <motion.circle
              cx="60"
              cy="60"
              r={outerRadius}
              fill="none"
              stroke={overallColor}
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={outerCircumference}
              initial={{ strokeDashoffset: outerCircumference }}
              animate={{ strokeDashoffset: outerCircumference - outerProgress }}
              transition={{ duration: 1.5, ease: 'easeOut' }}
              style={{
                filter: `drop-shadow(0 0 8px ${overallColor}50)`,
              }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-4xl font-bold text-white tracking-tight">
              <AnimatedCounter value={overallScore} />
            </span>
            <span className="text-[11px] text-slate-500 uppercase tracking-widest">Score</span>
          </div>
        </div>

        {/* Verdict Badge */}
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.5, type: 'spring', stiffness: 200 }}
          className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border font-medium text-sm ${vc.bg} ${vc.text}`}
          style={{ boxShadow: vc.shadow }}
        >
          <VerdictIcon size={15} />
          {vc.label}
        </motion.div>
      </div>

      {/* Divider */}
      <div className="h-px bg-gradient-to-r from-transparent via-white/10 to-transparent mb-5" />

      {/* Category Donuts */}
      <div className="flex justify-center gap-4 flex-wrap">
        {categoryConfig.map((cat, i) => (
          <MiniDonut
            key={cat.key}
            score={scores[cat.key]}
            color={cat.color}
            icon={cat.icon}
            label={cat.label}
            delay={0.3 + i * 0.1}
          />
        ))}
      </div>
    </motion.div>
  );
}
