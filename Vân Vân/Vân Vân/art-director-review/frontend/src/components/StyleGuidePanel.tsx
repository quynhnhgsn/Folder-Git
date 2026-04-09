import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Palette, X, ChevronLeft, ChevronRight } from 'lucide-react';

interface StyleGuidePanelProps {
  category: string;
  images: Array<{ id: string; url: string; description?: string }>;
  compact?: boolean;
}

export default function StyleGuidePanel({ category, images, compact = false }: StyleGuidePanelProps) {
  const [zoomedImage, setZoomedImage] = useState<{ url: string; description?: string } | null>(null);
  const [scrollRef, setScrollRef] = useState<HTMLDivElement | null>(null);

  const scroll = (direction: 'left' | 'right') => {
    if (!scrollRef) return;
    const amount = compact ? 160 : 260;
    scrollRef.scrollBy({ left: direction === 'left' ? -amount : amount, behavior: 'smooth' });
  };

  if (images.length === 0) return null;

  return (
    <>
      <div
        className={`relative rounded-xl border border-dark-border/60 overflow-hidden ${
          compact
            ? 'bg-dark-card/60 backdrop-blur-md p-3'
            : 'bg-dark-card/40 backdrop-blur-xl p-5'
        }`}
        style={{
          background: compact
            ? 'linear-gradient(135deg, rgba(18,18,26,0.7) 0%, rgba(10,10,15,0.8) 100%)'
            : 'linear-gradient(135deg, rgba(18,18,26,0.5) 0%, rgba(10,10,15,0.6) 100%)',
          boxShadow: '0 4px 30px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.03)',
        }}
      >
        {/* Category label */}
        <div className={`flex items-center gap-2 ${compact ? 'mb-2' : 'mb-4'}`}>
          <div
            className={`flex items-center justify-center rounded-lg bg-accent-purple/10 ${
              compact ? 'w-6 h-6' : 'w-8 h-8'
            }`}
          >
            <Palette size={compact ? 12 : 16} className="text-accent-purple" />
          </div>
          <span className={`font-semibold text-slate-200 ${compact ? 'text-xs' : 'text-sm'}`}>
            {category}
          </span>
          <span className={`text-slate-500 ${compact ? 'text-[10px]' : 'text-xs'}`}>
            {images.length} reference{images.length !== 1 ? 's' : ''}
          </span>
        </div>

        {/* Scrollable row */}
        <div className="relative group">
          {/* Left scroll button */}
          {images.length > (compact ? 3 : 2) && (
            <button
              onClick={() => scroll('left')}
              className="absolute left-0 top-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-full bg-dark-bg/90 border border-dark-border/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 hover:border-accent-cyan/40"
            >
              <ChevronLeft size={14} className="text-slate-300" />
            </button>
          )}

          <div
            ref={setScrollRef}
            className="flex gap-3 overflow-x-auto scrollbar-hide pb-1"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            {images.map((img, i) => (
              <motion.div
                key={img.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.06, duration: 0.3 }}
                className={`relative flex-shrink-0 rounded-lg overflow-hidden cursor-pointer group/img border border-dark-border/40 hover:border-accent-cyan/30 transition-all duration-300 ${
                  compact ? 'w-[120px] h-[80px]' : 'w-[220px] h-[150px]'
                }`}
                onClick={() => setZoomedImage({ url: img.url, description: img.description })}
              >
                <img
                  src={img.url}
                  alt={img.description || `${category} reference`}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover/img:scale-110"
                  loading="lazy"
                />

                {/* Hover description overlay */}
                {img.description && (
                  <div className="absolute inset-0 bg-gradient-to-t from-dark-bg/95 via-dark-bg/50 to-transparent opacity-0 group-hover/img:opacity-100 transition-opacity duration-300 flex items-end">
                    <p
                      className={`text-slate-200 leading-snug ${
                        compact ? 'text-[9px] p-1.5' : 'text-xs p-3'
                      }`}
                    >
                      {img.description}
                    </p>
                  </div>
                )}

                {/* Subtle gradient shine */}
                <div
                  className="absolute inset-0 pointer-events-none opacity-0 group-hover/img:opacity-100 transition-opacity duration-500"
                  style={{
                    background:
                      'linear-gradient(135deg, rgba(6,182,212,0.08) 0%, transparent 50%, rgba(139,92,246,0.08) 100%)',
                  }}
                />
              </motion.div>
            ))}
          </div>

          {/* Right scroll button */}
          {images.length > (compact ? 3 : 2) && (
            <button
              onClick={() => scroll('right')}
              className="absolute right-0 top-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-full bg-dark-bg/90 border border-dark-border/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 hover:border-accent-cyan/40"
            >
              <ChevronRight size={14} className="text-slate-300" />
            </button>
          )}
        </div>
      </div>

      {/* Zoom modal */}
      <AnimatePresence>
        {zoomedImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-6"
            onClick={() => setZoomedImage(null)}
          >
            {/* Dark overlay */}
            <div className="absolute inset-0 bg-dark-bg/90 backdrop-blur-md" />

            {/* Image container */}
            <motion.div
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.85, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
              className="relative z-10 max-w-4xl max-h-[85vh] w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className="rounded-2xl overflow-hidden border border-dark-border/50"
                style={{
                  boxShadow:
                    '0 0 60px rgba(6,182,212,0.1), 0 0 120px rgba(139,92,246,0.05), 0 25px 50px rgba(0,0,0,0.5)',
                }}
              >
                <img
                  src={zoomedImage.url}
                  alt={zoomedImage.description || 'Reference image'}
                  className="w-full max-h-[75vh] object-contain bg-dark-bg"
                />
                {zoomedImage.description && (
                  <div className="bg-dark-card/90 backdrop-blur-sm border-t border-dark-border/40 px-5 py-3">
                    <p className="text-sm text-slate-300 leading-relaxed">{zoomedImage.description}</p>
                  </div>
                )}
              </div>

              {/* Close button */}
              <button
                onClick={() => setZoomedImage(null)}
                className="absolute -top-3 -right-3 w-9 h-9 rounded-full bg-dark-card border border-dark-border flex items-center justify-center hover:bg-red-500/20 hover:border-red-500/40 transition-all duration-200 shadow-lg"
              >
                <X size={16} className="text-slate-300" />
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
