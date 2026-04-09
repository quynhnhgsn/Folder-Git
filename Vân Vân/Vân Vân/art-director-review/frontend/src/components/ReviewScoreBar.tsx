import { motion } from 'framer-motion';

interface ReviewScoreBarProps {
  label: string;
  score: number; // 0-100
  delay?: number;
}

function getScoreColor(score: number) {
  if (score >= 70) return { bar: 'from-emerald-500 to-emerald-400', text: 'text-emerald-400' };
  if (score >= 40) return { bar: 'from-amber-500 to-amber-400', text: 'text-amber-400' };
  return { bar: 'from-red-500 to-red-400', text: 'text-red-400' };
}

export default function ReviewScoreBar({ label, score, delay = 0 }: ReviewScoreBarProps) {
  const colors = getScoreColor(score);

  return (
    <div className="space-y-1.5">
      <div className="flex justify-between items-center">
        <span className="text-sm text-slate-400">{label}</span>
        <motion.span
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: delay + 0.3 }}
          className={`text-sm font-semibold ${colors.text}`}
        >
          {score}
        </motion.span>
      </div>
      <div className="h-2 rounded-full bg-dark-bg overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${score}%` }}
          transition={{ duration: 0.8, delay, ease: 'easeOut' }}
          className={`h-full rounded-full bg-gradient-to-r ${colors.bar}`}
        />
      </div>
    </div>
  );
}
