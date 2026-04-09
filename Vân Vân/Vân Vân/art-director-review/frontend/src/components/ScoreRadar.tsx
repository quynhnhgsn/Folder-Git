import { motion } from 'framer-motion';

interface ScoreRadarProps {
  scores: {
    composition: number;
    colorHarmony: number;
    technicalExecution: number;
    creativity: number;
    styleConsistency: number;
  };
  size?: number;
}

const labels = [
  { key: 'composition', label: 'Composition' },
  { key: 'colorHarmony', label: 'Color' },
  { key: 'technicalExecution', label: 'Technical' },
  { key: 'creativity', label: 'Creativity' },
  { key: 'styleConsistency', label: 'Style' },
];

export default function ScoreRadar({ scores, size = 220 }: ScoreRadarProps) {
  const cx = size / 2;
  const cy = size / 2;
  const maxR = size / 2 - 30;
  const levels = [0.25, 0.5, 0.75, 1];
  const angleStep = (2 * Math.PI) / 5;
  const startAngle = -Math.PI / 2;

  function getPoint(index: number, value: number) {
    const angle = startAngle + index * angleStep;
    const r = (value / 100) * maxR;
    return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
  }

  function getLabelPos(index: number) {
    const angle = startAngle + index * angleStep;
    const r = maxR + 18;
    return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
  }

  const dataPoints = labels.map((l, i) =>
    getPoint(i, scores[l.key as keyof typeof scores])
  );
  const pathData = dataPoints.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ') + ' Z';

  return (
    <svg width={size} height={size} className="mx-auto">
      <defs>
        <linearGradient id="radarGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.3" />
          <stop offset="50%" stopColor="#8b5cf6" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#ec4899" stopOpacity="0.3" />
        </linearGradient>
        <linearGradient id="radarStroke" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#06b6d4" />
          <stop offset="50%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#ec4899" />
        </linearGradient>
      </defs>

      {/* Grid levels */}
      {levels.map((level) => {
        const points = labels
          .map((_, i) => {
            const p = getPoint(i, level * 100);
            return `${p.x},${p.y}`;
          })
          .join(' ');
        return (
          <polygon
            key={level}
            points={points}
            fill="none"
            stroke="#1e1e2e"
            strokeWidth="1"
          />
        );
      })}

      {/* Axes */}
      {labels.map((_, i) => {
        const p = getPoint(i, 100);
        return (
          <line key={i} x1={cx} y1={cy} x2={p.x} y2={p.y} stroke="#1e1e2e" strokeWidth="1" />
        );
      })}

      {/* Data polygon */}
      <motion.path
        d={pathData}
        fill="url(#radarGrad)"
        stroke="url(#radarStroke)"
        strokeWidth="2"
        initial={{ opacity: 0, scale: 0.5 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        style={{ transformOrigin: `${cx}px ${cy}px` }}
      />

      {/* Data points */}
      {dataPoints.map((p, i) => (
        <motion.circle
          key={i}
          cx={p.x}
          cy={p.y}
          r="4"
          fill="#8b5cf6"
          stroke="#12121a"
          strokeWidth="2"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 + i * 0.1 }}
        />
      ))}

      {/* Labels */}
      {labels.map((l, i) => {
        const pos = getLabelPos(i);
        return (
          <text
            key={l.key}
            x={pos.x}
            y={pos.y}
            textAnchor="middle"
            dominantBaseline="middle"
            className="fill-slate-400 text-[10px] font-medium"
          >
            {l.label}
          </text>
        );
      })}
    </svg>
  );
}
