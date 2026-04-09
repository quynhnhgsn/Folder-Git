import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  ImageIcon,
  CheckCircle2,
  Clock,
  TrendingUp,
  Star,
  ArrowUpRight,
} from 'lucide-react';
import { dashboardApi } from '../api/endpoints';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';
import ReviewScoreBar from '../components/ReviewScoreBar';

const statCards = [
  { key: 'totalArtworks', label: 'Total Artworks', icon: ImageIcon, color: 'text-accent-cyan', glow: 'glow-cyan' },
  { key: 'approved', label: 'Approved', icon: CheckCircle2, color: 'text-emerald-400', glow: 'glow-green' },
  { key: 'pendingReview', label: 'Pending Review', icon: Clock, color: 'text-amber-400', glow: 'glow-yellow' },
  { key: 'averageScore', label: 'Average Score', icon: TrendingUp, color: 'text-accent-purple', glow: 'glow-purple' },
];

export default function Dashboard() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => dashboardApi.getStats().then((r) => r.data),
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  // Fallback demo data when API is unavailable
  const stats = data || {
    totalArtworks: 47,
    approved: 32,
    pendingReview: 8,
    averageScore: 74,
    recentReviews: [
      {
        id: '1', artworkId: '1', overallScore: 85, verdict: 'APPROVED' as const,
        artworkTitle: 'Forest Guardian Concept', artworkThumbnail: '',
        scores: { composition: 88, colorHarmony: 82, technicalExecution: 90, creativity: 78, styleConsistency: 85 },
        strengths: [], issues: [], suggestions: [], summary: '', createdAt: '2026-03-30T10:00:00Z',
      },
      {
        id: '2', artworkId: '2', overallScore: 62, verdict: 'REVISION_NEEDED' as const,
        artworkTitle: 'Mystic Tower Environment', artworkThumbnail: '',
        scores: { composition: 70, colorHarmony: 55, technicalExecution: 65, creativity: 60, styleConsistency: 58 },
        strengths: [], issues: [], suggestions: [], summary: '', createdAt: '2026-03-29T14:00:00Z',
      },
      {
        id: '3', artworkId: '3', overallScore: 91, verdict: 'APPROVED' as const,
        artworkTitle: 'Dragon Rider Character', artworkThumbnail: '',
        scores: { composition: 92, colorHarmony: 88, technicalExecution: 95, creativity: 90, styleConsistency: 89 },
        strengths: [], issues: [], suggestions: [], summary: '', createdAt: '2026-03-28T09:00:00Z',
      },
    ],
    recentUploads: [
      { id: '1', title: 'Forest Guardian', imageUrl: '', thumbnailUrl: '', category: 'Character', status: 'APPROVED' as const, artistId: '1', artistName: 'Alice Chen', createdAt: '2026-03-30T10:00:00Z', updatedAt: '' },
      { id: '2', title: 'Mystic Tower', imageUrl: '', thumbnailUrl: '', category: 'Environment', status: 'REVISION_NEEDED' as const, artistId: '2', artistName: 'Bob Park', createdAt: '2026-03-29T14:00:00Z', updatedAt: '' },
      { id: '3', title: 'Dragon Rider', imageUrl: '', thumbnailUrl: '', category: 'Character', status: 'APPROVED' as const, artistId: '3', artistName: 'Carol Wu', createdAt: '2026-03-28T09:00:00Z', updatedAt: '' },
      { id: '4', title: 'Ancient Ruins', imageUrl: '', thumbnailUrl: '', category: 'Environment', status: 'PENDING' as const, artistId: '1', artistName: 'Alice Chen', createdAt: '2026-03-27T16:00:00Z', updatedAt: '' },
    ],
  };

  function getScoreColor(score: number) {
    if (score >= 70) return 'text-emerald-400';
    if (score >= 40) return 'text-amber-400';
    return 'text-red-400';
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white">Dashboard</h1>
        <p className="text-slate-500 mt-1">Overview of your art review pipeline</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card, i) => {
          const value = stats[card.key as keyof typeof stats];
          return (
            <motion.div
              key={card.key}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className="glass rounded-xl p-5 card-hover"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-slate-500">{card.label}</p>
                  <motion.p
                    initial={{ scale: 0.5 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: i * 0.08 + 0.2, type: 'spring' }}
                    className={`text-3xl font-bold mt-1 ${card.color}`}
                  >
                    {typeof value === 'number' ? value : 0}
                  </motion.p>
                </div>
                <div className={`w-10 h-10 rounded-xl bg-dark-surface flex items-center justify-center`}>
                  <card.icon size={20} className={card.color} />
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Recent reviews */}
        <div className="lg:col-span-3 glass rounded-xl p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-semibold text-white">Recent Reviews</h2>
            <Link to="/gallery" className="text-sm text-accent-purple hover:text-accent-cyan transition-colors flex items-center gap-1">
              View all <ArrowUpRight size={14} />
            </Link>
          </div>
          <div className="space-y-4">
            {stats.recentReviews?.length ? (
              stats.recentReviews.map((review, i) => (
                <motion.div
                  key={review.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 + i * 0.1 }}
                >
                  <Link
                    to={`/artwork/${review.artworkId}`}
                    className="flex items-center gap-4 p-3 rounded-xl hover:bg-dark-surface/50 transition-colors group"
                  >
                    {/* Thumbnail placeholder */}
                    <div className="w-12 h-12 rounded-lg bg-dark-surface flex items-center justify-center shrink-0 overflow-hidden">
                      {review.artworkThumbnail ? (
                        <img src={review.artworkThumbnail} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <ImageIcon size={18} className="text-slate-600" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-200 truncate group-hover:text-white transition-colors">
                        {review.artworkTitle}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {new Date(review.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1">
                        <Star size={14} className="text-amber-400 fill-amber-400" />
                        <span className={`text-sm font-bold ${getScoreColor(review.overallScore)}`}>
                          {review.overallScore}
                        </span>
                      </div>
                      <StatusBadge status={review.verdict} size="sm" />
                    </div>
                  </Link>
                </motion.div>
              ))
            ) : (
              <p className="text-slate-500 text-sm text-center py-8">No reviews yet</p>
            )}
          </div>
        </div>

        {/* Recent uploads */}
        <div className="lg:col-span-2 glass rounded-xl p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-semibold text-white">Recent Uploads</h2>
            <Link to="/upload" className="text-sm text-accent-purple hover:text-accent-cyan transition-colors flex items-center gap-1">
              Upload <ArrowUpRight size={14} />
            </Link>
          </div>
          <div className="space-y-3">
            {stats.recentUploads?.length ? (
              stats.recentUploads.map((artwork, i) => (
                <motion.div
                  key={artwork.id}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 + i * 0.1 }}
                >
                  <Link
                    to={`/artwork/${artwork.id}`}
                    className="flex items-center gap-3 p-3 rounded-xl hover:bg-dark-surface/50 transition-colors group"
                  >
                    <div className="w-10 h-10 rounded-lg bg-dark-surface flex items-center justify-center shrink-0 overflow-hidden">
                      {artwork.thumbnailUrl ? (
                        <img src={artwork.thumbnailUrl} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <ImageIcon size={16} className="text-slate-600" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-slate-200 truncate group-hover:text-white transition-colors">
                        {artwork.title}
                      </p>
                      <p className="text-xs text-slate-500">{artwork.category}</p>
                    </div>
                    <StatusBadge status={artwork.status} size="sm" />
                  </Link>
                </motion.div>
              ))
            ) : (
              <p className="text-slate-500 text-sm text-center py-8">No uploads yet</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
