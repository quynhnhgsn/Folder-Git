import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Eye, Star } from 'lucide-react';
import StatusBadge from './StatusBadge';
import type { Artwork } from '../api/endpoints';

interface ArtworkCardProps {
  artwork: Artwork;
  index?: number;
}

function getScoreColor(score: number) {
  if (score >= 70) return 'text-emerald-400';
  if (score >= 40) return 'text-amber-400';
  return 'text-red-400';
}

export default function ArtworkCard({ artwork, index = 0 }: ArtworkCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.05 }}
      whileHover={{ y: -4 }}
      className="group"
    >
      <Link to={`/artwork/${artwork.id}`}>
        <div className="glass rounded-xl overflow-hidden card-hover">
          {/* Image */}
          <div className="relative aspect-[4/3] overflow-hidden bg-dark-bg">
            <img
              src={artwork.thumbnailUrl || artwork.imageUrl}
              alt={artwork.title}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              loading="lazy"
            />
            {/* Overlay on hover */}
            <div className="absolute inset-0 bg-gradient-to-t from-dark-bg/90 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-4">
              <div className="flex items-center gap-2 text-sm text-slate-300">
                <Eye size={16} />
                <span>View Details</span>
              </div>
            </div>
            {/* Score badge */}
            {artwork.review && (
              <div className="absolute top-3 right-3">
                <div className="glass-strong rounded-lg px-2.5 py-1 flex items-center gap-1.5">
                  <Star size={14} className="text-amber-400 fill-amber-400" />
                  <span className={`text-sm font-bold ${getScoreColor(artwork.review.overallScore)}`}>
                    {artwork.review.overallScore}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Info */}
          <div className="p-4 space-y-3">
            <div>
              <h3 className="text-slate-200 font-semibold text-sm truncate group-hover:text-white transition-colors">
                {artwork.title}
              </h3>
              <p className="text-slate-500 text-xs mt-0.5">
                by {artwork.artistName}
              </p>
            </div>
            <div className="flex items-center justify-between">
              <StatusBadge status={artwork.status} size="sm" />
              <span className="text-xs text-slate-500">
                {artwork.category}
              </span>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
