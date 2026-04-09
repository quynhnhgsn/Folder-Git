import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  Search,
  LayoutGrid,
  Layers,
  ChevronDown,
  Users,
  TreePine,
  Box,
  Sword,
  Monitor,
  Sparkles,
  Palette,
  ArrowRight,
  CheckCircle2,
  Clock,
  XCircle,
  ImagePlus,
  FolderOpen,
  Eye,
  Star,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import StatusBadge from '../components/StatusBadge';

// ── Types ──────────────────────────────────────────────────────────────
export interface GalleryArtwork {
  id: string;
  title: string;
  description: string;
  imageUrl: string;        // base64 data URL from upload
  category: string;
  status: 'PENDING' | 'APPROVED' | 'REVISION_NEEDED' | 'REJECTED';
  projectId: string;
  projectName: string;
  artistName: string;
  createdAt: string;
  review?: {
    overallScore: number;
    verdict: string;
  };
}

// ── LocalStorage helpers ───────────────────────────────────────────────
const STORAGE_KEY = 'art_director_artworks';

export function loadArtworks(): GalleryArtwork[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch { return []; }
}

export function saveArtworks(artworks: GalleryArtwork[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(artworks));
}

export function addArtwork(artwork: GalleryArtwork) {
  const list = loadArtworks();
  list.unshift(artwork);
  saveArtworks(list);
}

export function deleteArtwork(id: string) {
  const list = loadArtworks().filter((a) => a.id !== id);
  saveArtworks(list);
}

// ── Pipeline order ─────────────────────────────────────────────────────
const PIPELINE_ORDER = [
  'Character',
  'Environment',
  'Prop',
  'Weapon',
  'UI',
  'VFX',
  'Icon',
  'Concept Art',
  'Texture',
];

const categoryIcons: Record<string, React.ReactNode> = {
  Character: <Users size={18} />,
  Environment: <TreePine size={18} />,
  Prop: <Box size={18} />,
  Weapon: <Sword size={18} />,
  UI: <Monitor size={18} />,
  VFX: <Sparkles size={18} />,
  Icon: <Star size={18} />,
  'Concept Art': <Palette size={18} />,
  Texture: <Box size={18} />,
};

const categoryColors: Record<string, string> = {
  Character: 'from-cyan-500/20 to-blue-500/20 border-cyan-500/20',
  Environment: 'from-emerald-500/20 to-teal-500/20 border-emerald-500/20',
  Prop: 'from-amber-500/20 to-orange-500/20 border-amber-500/20',
  Weapon: 'from-red-500/20 to-rose-500/20 border-red-500/20',
  UI: 'from-violet-500/20 to-purple-500/20 border-violet-500/20',
  VFX: 'from-pink-500/20 to-fuchsia-500/20 border-pink-500/20',
  Icon: 'from-yellow-500/20 to-amber-500/20 border-yellow-500/20',
  'Concept Art': 'from-indigo-500/20 to-cyan-500/20 border-indigo-500/20',
  Texture: 'from-stone-500/20 to-zinc-500/20 border-stone-500/20',
};

// ── Category Group ─────────────────────────────────────────────────────
function CategoryGroup({
  categoryName,
  artworks,
  pipelineIndex,
  onDelete,
}: {
  categoryName: string;
  artworks: GalleryArtwork[];
  pipelineIndex: number;
  onDelete: (id: string) => void;
}) {
  const [isExpanded, setIsExpanded] = useState(true);

  const approved = artworks.filter((a) => a.status === 'APPROVED').length;
  const pending = artworks.filter((a) => a.status === 'PENDING').length;
  const rejected = artworks.filter((a) => a.status === 'REJECTED').length;
  const revision = artworks.filter((a) => a.status === 'REVISION_NEEDED').length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: pipelineIndex * 0.08 }}
    >
      {/* Pipeline connector line */}
      {pipelineIndex > 0 && (
        <div className="flex justify-center -mb-1">
          <div className="w-px h-6 bg-gradient-to-b from-white/10 to-white/5" />
        </div>
      )}

      {/* Header */}
      <div
        className={`rounded-xl border cursor-pointer transition-all hover:border-white/15 ${
          isExpanded ? 'rounded-b-none border-b-0' : ''
        } bg-gradient-to-r ${categoryColors[categoryName] || 'from-slate-500/10 to-slate-600/10 border-slate-500/20'}`}
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center gap-4">
            {/* Pipeline number */}
            <div className="w-8 h-8 rounded-full bg-white/[0.06] border border-white/10 flex items-center justify-center text-xs font-bold text-slate-400">
              {pipelineIndex + 1}
            </div>
            <div className="w-10 h-10 rounded-xl bg-white/[0.06] flex items-center justify-center text-white/80">
              {categoryIcons[categoryName] || <Palette size={18} />}
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h3 className="text-lg font-semibold text-white">{categoryName}</h3>
                <span className="text-xs text-slate-500 bg-white/5 rounded-full px-2.5 py-0.5">
                  {artworks.length} asset{artworks.length !== 1 ? 's' : ''}
                </span>
              </div>
              <div className="flex items-center gap-3 mt-1">
                {approved > 0 && (
                  <span className="flex items-center gap-1 text-xs text-emerald-400">
                    <CheckCircle2 size={12} /> {approved}
                  </span>
                )}
                {pending > 0 && (
                  <span className="flex items-center gap-1 text-xs text-slate-400">
                    <Clock size={12} /> {pending}
                  </span>
                )}
                {revision > 0 && (
                  <span className="flex items-center gap-1 text-xs text-amber-400">
                    <Clock size={12} /> {revision}
                  </span>
                )}
                {rejected > 0 && (
                  <span className="flex items-center gap-1 text-xs text-red-400">
                    <XCircle size={12} /> {rejected}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to={`/review/group/${encodeURIComponent(categoryName)}`}
              onClick={(e) => e.stopPropagation()}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/[0.04] border border-white/10 hover:border-cyan-400/40 text-cyan-400 text-xs font-medium transition-all"
            >
              Review All <ArrowRight size={12} />
            </Link>
            <motion.div animate={{ rotate: isExpanded ? 0 : -90 }} transition={{ duration: 0.2 }}>
              <ChevronDown size={20} className="text-slate-400" />
            </motion.div>
          </div>
        </div>
      </div>

      {/* Artwork Grid */}
      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="rounded-xl rounded-t-none border border-t-0 border-white/[0.06] bg-white/[0.01] p-5">
              {artworks.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                  {artworks.map((art, i) => (
                    <motion.div
                      key={art.id}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: i * 0.04 }}
                      className="group relative"
                    >
                      <Link to={`/artwork/${art.id}`}>
                        <div className="rounded-lg overflow-hidden bg-white/[0.02] border border-white/[0.06] hover:border-white/15 transition-all">
                          <div className="relative aspect-square overflow-hidden">
                            <img
                              src={art.imageUrl}
                              alt={art.title}
                              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                              loading="lazy"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3">
                              <div className="flex items-center gap-1.5 text-xs text-white/80">
                                <Eye size={12} /> View
                              </div>
                            </div>
                            {art.review && (
                              <div className="absolute top-2 right-2 bg-black/60 backdrop-blur-sm rounded-md px-1.5 py-0.5 flex items-center gap-1">
                                <Star size={10} className="text-amber-400 fill-amber-400" />
                                <span className={`text-xs font-bold ${
                                  art.review.overallScore >= 7 ? 'text-emerald-400' :
                                  art.review.overallScore >= 5 ? 'text-amber-400' : 'text-red-400'
                                }`}>
                                  {art.review.overallScore}
                                </span>
                              </div>
                            )}
                          </div>
                          <div className="p-2.5">
                            <p className="text-xs font-medium text-slate-300 truncate">{art.title}</p>
                            <div className="flex items-center justify-between mt-1.5">
                              <StatusBadge status={art.status} size="sm" />
                            </div>
                          </div>
                        </div>
                      </Link>
                      {/* Delete button */}
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          onDelete(art.id);
                        }}
                        className="absolute top-2 left-2 w-6 h-6 rounded-md bg-black/60 backdrop-blur-sm flex items-center justify-center text-slate-400 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all"
                      >
                        <Trash2 size={12} />
                      </button>
                    </motion.div>
                  ))}

                  {/* Upload more button */}
                  <Link to="/upload">
                    <motion.div
                      whileHover={{ scale: 1.02 }}
                      className="aspect-square rounded-lg border-2 border-dashed border-white/10 hover:border-cyan-500/30 flex flex-col items-center justify-center gap-2 text-slate-500 hover:text-cyan-400 transition-all cursor-pointer bg-white/[0.01]"
                    >
                      <ImagePlus size={24} />
                      <span className="text-xs">Add Asset</span>
                    </motion.div>
                  </Link>
                </div>
              ) : (
                <Link to="/upload">
                  <div className="flex flex-col items-center justify-center py-12 text-slate-500 hover:text-cyan-400 transition-colors cursor-pointer">
                    <ImagePlus size={32} className="mb-2" />
                    <p className="text-sm">Upload {categoryName} assets</p>
                    <p className="text-xs text-slate-600 mt-1">Drag & drop or click to upload</p>
                  </div>
                </Link>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ── Main Gallery ───────────────────────────────────────────────────────
export default function Gallery() {
  const [artworks, setArtworks] = useState<GalleryArtwork[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [viewMode, setViewMode] = useState<'pipeline' | 'grid'>('pipeline');
  const [selectedProject, setSelectedProject] = useState('All');

  // Load from localStorage
  useEffect(() => {
    setArtworks(loadArtworks());

    const handleStorage = () => setArtworks(loadArtworks());
    window.addEventListener('storage', handleStorage);
    window.addEventListener('artworks-updated', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('artworks-updated', handleStorage);
    };
  }, []);

  // Get unique projects
  const projects = Array.from(new Set(artworks.map((a) => a.projectName))).filter(Boolean);

  // Filter
  const filtered = artworks.filter((a) => {
    if (selectedProject !== 'All' && a.projectName !== selectedProject) return false;
    if (statusFilter !== 'All' && a.status !== statusFilter) return false;
    if (search && !a.title.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  // Group by pipeline order
  const pipelineGroups = PIPELINE_ORDER
    .map((cat) => ({
      category: cat,
      artworks: filtered.filter((a) => a.category === cat),
    }));

  // Also include categories not in pipeline order
  const otherCategories = Array.from(new Set(filtered.map((a) => a.category)))
    .filter((c) => !PIPELINE_ORDER.includes(c));
  otherCategories.forEach((cat) => {
    pipelineGroups.push({
      category: cat,
      artworks: filtered.filter((a) => a.category === cat),
    });
  });

  // Show all categories (even empty) in pipeline view for structure
  const visibleGroups = viewMode === 'pipeline'
    ? pipelineGroups
    : pipelineGroups.filter((g) => g.artworks.length > 0);

  const handleDelete = (id: string) => {
    deleteArtwork(id);
    setArtworks(loadArtworks());
    toast.success('Artwork deleted');
  };

  const totalCount = filtered.length;
  const approvedCount = filtered.filter((a) => a.status === 'APPROVED').length;
  const pendingCount = filtered.filter((a) => a.status === 'PENDING').length;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">Gallery</h1>
          <p className="text-slate-500 mt-1">
            {totalCount > 0
              ? `${totalCount} assets uploaded · ${approvedCount} approved · ${pendingCount} pending review`
              : 'Upload artwork to build your project gallery'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* View toggle */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-white/5 border border-white/10">
            <button
              onClick={() => setViewMode('pipeline')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                viewMode === 'pipeline'
                  ? 'bg-gradient-to-r from-cyan-500/20 to-purple-500/20 text-white border border-cyan-500/30'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              <Layers size={14} />
              Pipeline
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                viewMode === 'grid'
                  ? 'bg-gradient-to-r from-purple-500/20 to-pink-500/20 text-white border border-purple-500/30'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              <LayoutGrid size={14} />
              Grid
            </button>
          </div>

          <Link
            to="/upload"
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-purple-500 text-white text-sm font-medium hover:opacity-90 transition-opacity"
          >
            <ImagePlus size={16} />
            Upload
          </Link>
        </div>
      </div>

      {/* Filters */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-xl p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          {/* Project selector */}
          <div className="relative">
            <FolderOpen size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <select
              value={selectedProject}
              onChange={(e) => setSelectedProject(e.target.value)}
              className="input-dark pl-10 py-2.5 w-full sm:w-52 appearance-none cursor-pointer"
            >
              <option value="All">All Projects</option>
              {projects.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>

          {/* Search */}
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search assets..."
              className="input-dark pl-10 py-2.5"
            />
          </div>

          {/* Status */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input-dark py-2.5 w-full sm:w-44 appearance-none cursor-pointer"
          >
            <option value="All">All Status</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REVISION_NEEDED">Needs Revision</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>
      </motion.div>

      {/* Content */}
      {totalCount === 0 && !search && statusFilter === 'All' ? (
        /* Empty state */
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass rounded-xl p-16 text-center"
        >
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-cyan-500/10 to-purple-500/10 flex items-center justify-center mx-auto mb-5">
            <ImagePlus size={36} className="text-slate-500" />
          </div>
          <h3 className="text-xl font-semibold text-white mb-2">No artwork yet</h3>
          <p className="text-slate-500 text-sm mb-6 max-w-md mx-auto">
            Upload artwork to start building your project gallery. Assets will be organized by category following the art pipeline.
          </p>
          <Link
            to="/upload"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-purple-500 text-white font-medium hover:opacity-90 transition-opacity"
          >
            <ImagePlus size={18} />
            Upload First Artwork
          </Link>
        </motion.div>
      ) : viewMode === 'pipeline' ? (
        /* Pipeline View */
        <div className="space-y-2">
          {/* Pipeline header */}
          <div className="flex items-center gap-3 px-2 mb-4">
            <div className="h-px flex-1 bg-gradient-to-r from-cyan-500/30 via-purple-500/20 to-transparent" />
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Art Pipeline</span>
            <div className="h-px flex-1 bg-gradient-to-l from-pink-500/30 via-purple-500/20 to-transparent" />
          </div>

          {visibleGroups.map((group, i) => (
            <CategoryGroup
              key={group.category}
              categoryName={group.category}
              artworks={group.artworks}
              pipelineIndex={i}
              onDelete={handleDelete}
            />
          ))}
        </div>
      ) : (
        /* Grid View — all artworks flat */
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {filtered.map((art, i) => (
            <motion.div
              key={art.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
              className="group relative"
            >
              <Link to={`/artwork/${art.id}`}>
                <div className="rounded-lg overflow-hidden bg-white/[0.02] border border-white/[0.06] hover:border-white/15 transition-all">
                  <div className="relative aspect-square overflow-hidden">
                    <img
                      src={art.imageUrl}
                      alt={art.title}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                    {art.review && (
                      <div className="absolute top-2 right-2 bg-black/60 backdrop-blur-sm rounded-md px-1.5 py-0.5 flex items-center gap-1">
                        <Star size={10} className="text-amber-400 fill-amber-400" />
                        <span className={`text-xs font-bold ${
                          art.review.overallScore >= 7 ? 'text-emerald-400' :
                          art.review.overallScore >= 5 ? 'text-amber-400' : 'text-red-400'
                        }`}>
                          {art.review.overallScore}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="p-2.5">
                    <p className="text-xs font-medium text-slate-300 truncate">{art.title}</p>
                    <div className="flex items-center justify-between mt-1.5">
                      <StatusBadge status={art.status} size="sm" />
                      <span className="text-[10px] text-slate-600">{art.category}</span>
                    </div>
                  </div>
                </div>
              </Link>
              <button
                onClick={() => handleDelete(art.id)}
                className="absolute top-2 left-2 w-6 h-6 rounded-md bg-black/60 backdrop-blur-sm flex items-center justify-center text-slate-400 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all"
              >
                <Trash2 size={12} />
              </button>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
