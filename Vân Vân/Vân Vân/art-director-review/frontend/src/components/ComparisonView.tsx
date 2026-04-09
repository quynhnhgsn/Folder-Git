import { useState, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { GripVertical, ImageOff } from 'lucide-react';

interface ComparisonViewProps {
  styleGuideUrl: string;
  artworkUrl: string;
  styleGuideLabel?: string;
  artworkLabel?: string;
}

export default function ComparisonView({
  styleGuideUrl,
  artworkUrl,
  styleGuideLabel = 'Style Guide Reference',
  artworkLabel = 'Your Artwork',
}: ComparisonViewProps) {
  const [sliderPosition, setSliderPosition] = useState(50);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleMove = useCallback(
    (clientX: number) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const x = clientX - rect.left;
      const pct = Math.max(0, Math.min(100, (x / rect.width) * 100));
      setSliderPosition(pct);
    },
    []
  );

  const handleMouseDown = useCallback(() => {
    setIsDragging(true);

    const onMouseMove = (e: MouseEvent) => {
      e.preventDefault();
      handleMove(e.clientX);
    };
    const onMouseUp = () => {
      setIsDragging(false);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  }, [handleMove]);

  const handleTouchStart = useCallback(() => {
    setIsDragging(true);

    const onTouchMove = (e: TouchEvent) => {
      handleMove(e.touches[0].clientX);
    };
    const onTouchEnd = () => {
      setIsDragging(false);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
    };
    window.addEventListener('touchmove', onTouchMove);
    window.addEventListener('touchend', onTouchEnd);
  }, [handleMove]);

  const hasStyleGuide = !!styleGuideUrl;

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
      {/* Comparison Area */}
      <div
        ref={containerRef}
        className="relative w-full aspect-video overflow-hidden cursor-col-resize select-none"
      >
        {/* Bottom layer: Artwork (right side / full) */}
        <img
          src={artworkUrl}
          alt={artworkLabel}
          className="absolute inset-0 w-full h-full object-cover"
          draggable={false}
        />

        {/* Top layer: Style Guide (clipped) */}
        {hasStyleGuide ? (
          <div
            className="absolute inset-0 overflow-hidden"
            style={{ clipPath: `inset(0 ${100 - sliderPosition}% 0 0)` }}
          >
            <img
              src={styleGuideUrl}
              alt={styleGuideLabel}
              className="absolute inset-0 w-full h-full object-cover"
              draggable={false}
            />
          </div>
        ) : (
          <div
            className="absolute inset-0 flex items-center justify-center bg-slate-900/80"
            style={{ clipPath: `inset(0 ${100 - sliderPosition}% 0 0)` }}
          >
            <div className="flex flex-col items-center gap-2 text-slate-500">
              <ImageOff size={32} />
              <span className="text-sm">No style guide reference</span>
            </div>
          </div>
        )}

        {/* Slider Handle */}
        <div
          className="absolute top-0 bottom-0 z-10"
          style={{ left: `${sliderPosition}%`, transform: 'translateX(-50%)' }}
          onMouseDown={handleMouseDown}
          onTouchStart={handleTouchStart}
        >
          {/* Vertical Line */}
          <div
            className="absolute top-0 bottom-0 w-[2px] left-1/2 -translate-x-1/2 transition-colors"
            style={{
              backgroundColor: isDragging ? '#06b6d4' : 'rgba(255,255,255,0.6)',
              boxShadow: isDragging ? '0 0 10px rgba(6,182,212,0.5)' : 'none',
            }}
          />

          {/* Grip Handle */}
          <div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-10 rounded-lg flex items-center justify-center border transition-all"
            style={{
              backgroundColor: isDragging
                ? 'rgba(6,182,212,0.2)'
                : 'rgba(10,10,15,0.7)',
              borderColor: isDragging
                ? 'rgba(6,182,212,0.5)'
                : 'rgba(255,255,255,0.2)',
              boxShadow: isDragging
                ? '0 0 15px rgba(6,182,212,0.3)'
                : '0 2px 8px rgba(0,0,0,0.5)',
              backdropFilter: 'blur(8px)',
            }}
          >
            <GripVertical size={16} className="text-white/70" />
          </div>
        </div>

        {/* Corner Labels */}
        <div className="absolute top-3 left-3 z-20">
          <span className="px-2.5 py-1 rounded-md text-[11px] font-medium text-white/80 bg-black/50 backdrop-blur-sm border border-white/10">
            {styleGuideLabel}
          </span>
        </div>
        <div className="absolute top-3 right-3 z-20">
          <span className="px-2.5 py-1 rounded-md text-[11px] font-medium text-white/80 bg-black/50 backdrop-blur-sm border border-white/10">
            {artworkLabel}
          </span>
        </div>
      </div>

      {/* Bottom Labels */}
      <div className="flex justify-between px-5 py-3 border-t border-white/[0.06]">
        <span className="text-xs text-slate-500">{styleGuideLabel}</span>
        <div className="flex items-center gap-1.5 text-xs text-slate-600">
          <span className="w-6 h-px bg-gradient-to-r from-cyan-500 to-transparent" />
          Drag to compare
          <span className="w-6 h-px bg-gradient-to-l from-purple-500 to-transparent" />
        </div>
        <span className="text-xs text-slate-500">{artworkLabel}</span>
      </div>
    </motion.div>
  );
}
