import { motion } from 'framer-motion';
import { CheckCircle2 } from 'lucide-react';

interface StrengthCardProps {
  title: string;
  description: string;
  category: string;
  index?: number;
}

export default function StrengthCard({ title, description, category, index = 0 }: StrengthCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.08, duration: 0.4 }}
      className="rounded-xl border border-white/[0.06] border-l-[3px] border-l-emerald-500 bg-white/[0.03] backdrop-blur-xl overflow-hidden"
      style={{
        background:
          'linear-gradient(135deg, rgba(255,255,255,0.03) 0%, rgba(255,255,255,0.01) 100%)',
      }}
    >
      <div className="p-4">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 p-1.5 rounded-lg bg-emerald-500/10">
            <CheckCircle2 size={16} className="text-emerald-400" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium text-slate-400 bg-slate-500/10 border border-slate-500/20">
                {category}
              </span>
            </div>
            <h4 className="text-sm font-semibold text-white leading-snug">{title}</h4>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">{description}</p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
