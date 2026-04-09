import { useState, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Settings,
  ImageIcon,
  CheckCircle2,
  Clock,
  XCircle,
  Star,
  Palette,
  Upload,
  ArrowUpRight,
  Trash2,
  AlertTriangle,
  Sliders,
  Eye,
  Tag,
  Sparkles,
  FolderKanban,
} from 'lucide-react';
import type { Project } from '../api/endpoints';

// ─── Demo data ───────────────────────────────────────────────────────
const DEMO_PROJECTS: Record<string, Project> = {
  'proj-1': {
    id: 'proj-1',
    name: 'Enchanted Realms',
    description: 'A fantasy RPG with hand-painted environments and stylized characters. Epic quests, mythical creatures, and ancient magic.',
    genre: 'RPG',
    styleName: 'Stylized Semi-Realistic',
    styleDescription: 'Hand-painted textures with soft lighting and rich detail. Lush environments with atmospheric perspective.',
    colorPalette: ['#2d4a3e', '#8b6914', '#c9a84c', '#4a6741', '#7b3f3f', '#d4c5a9'],
    moodTags: ['Mysterious', 'Warm', 'Serious'],
    categories: [
      { id: 'c1', name: 'Character', description: 'Character concepts and sprites' },
      { id: 'c2', name: 'Environment', description: 'Backgrounds and environments' },
      { id: 'c3', name: 'Prop', description: 'In-game objects' },
      { id: 'c4', name: 'UI', description: 'Interface elements' },
    ],
    artDirectionGuidelines: { proportions: '1:6 Semi-Real', lineStyle: 'Varied weight', rendering: 'Painterly / Brushwork', colorRules: ['Warm undertones'], compositionRules: ['Clear focal point', 'Strong silhouette', 'Depth / Foreground-background'], doNots: ['No airbrush blending'] },
    customNotes: 'Focus on atmospheric perspective in environments. Characters should have clear silhouettes. No harsh edges on organic forms.',
    referenceImages: [],
    artworkCount: 24,
    approvedCount: 18,
    pendingCount: 4,
    averageScore: 7.8,
    createdAt: '2026-02-15T10:00:00Z',
  },
  'proj-2': {
    id: 'proj-2',
    name: 'Neon Strike',
    description: 'Fast-paced cyberpunk shooter with high-contrast neon visuals and gritty industrial environments.',
    genre: 'FPS',
    styleName: 'Neon Cyberpunk',
    styleDescription: 'High-contrast neon lighting against dark environments, chrome and holographic surfaces.',
    colorPalette: ['#0a0a1a', '#06b6d4', '#ec4899', '#8b5cf6', '#22d3ee', '#f43f5e'],
    moodTags: ['Dark', 'Energetic', 'Cold'],
    categories: [
      { id: 'c1', name: 'Character' },
      { id: 'c2', name: 'Weapon' },
      { id: 'c3', name: 'VFX' },
      { id: 'c4', name: 'UI' },
    ],
    artDirectionGuidelines: { proportions: '1:6 Semi-Real', lineStyle: 'No outline', rendering: 'Realistic PBR', colorRules: ['High saturation', 'No neon colors'], compositionRules: ['Dynamic diagonal'], doNots: ['No photo-bash'] },
    customNotes: 'All weapons must have emissive edge highlights. VFX should use additive blending feel. Characters need visible cybernetic augmentations.',
    referenceImages: [],
    artworkCount: 18,
    approvedCount: 12,
    pendingCount: 3,
    averageScore: 8.1,
    createdAt: '2026-03-01T10:00:00Z',
  },
  'proj-3': {
    id: 'proj-3',
    name: 'Tiny Village',
    description: 'Charming casual mobile game with adorable characters building a cozy village. Pastel colors and rounded shapes.',
    genre: 'Casual',
    styleName: 'Flat Cel-Shaded',
    styleDescription: 'Clean flat colors, thick outlines, rounded friendly shapes. Pastel palette with no harsh shadows.',
    colorPalette: ['#fde68a', '#a7f3d0', '#c4b5fd', '#fca5a5', '#93c5fd', '#fdba74'],
    moodTags: ['Light', 'Playful', 'Warm', 'Whimsical'],
    categories: [
      { id: 'c1', name: 'Character' },
      { id: 'c2', name: 'Environment' },
      { id: 'c3', name: 'UI' },
      { id: 'c4', name: 'Icon' },
    ],
    artDirectionGuidelines: { proportions: '1:4 Cartoon', lineStyle: 'Bold outline', rendering: 'Flat / Cel-shaded', colorRules: ['Low saturation / Muted'], compositionRules: ['Readable at thumbnail'], doNots: ['No over-detail'] },
    customNotes: 'All characters must be under 1:4 proportions (chibi). Outlines minimum 3px. No gradients on flat surfaces.',
    referenceImages: [],
    artworkCount: 12,
    approvedCount: 9,
    pendingCount: 2,
    averageScore: 7.4,
    createdAt: '2026-03-10T10:00:00Z',
  },
};

// Demo artworks
const DEMO_ARTWORKS = [
  { id: 'a1', title: 'Forest Guardian Concept', category: 'Character', status: 'APPROVED' as const, score: 8.5, artist: 'Alice Chen', date: '2026-03-28' },
  { id: 'a2', title: 'Mystic Tower Exterior', category: 'Environment', status: 'REVISION_NEEDED' as const, score: 6.2, artist: 'Bob Park', date: '2026-03-27' },
  { id: 'a3', title: 'Dragon Rider Final', category: 'Character', status: 'APPROVED' as const, score: 9.1, artist: 'Carol Wu', date: '2026-03-26' },
  { id: 'a4', title: 'Ancient Ruins BG', category: 'Environment', status: 'PENDING' as const, score: 0, artist: 'Alice Chen', date: '2026-03-25' },
  { id: 'a5', title: 'Health Potion Icon', category: 'Prop', status: 'APPROVED' as const, score: 7.8, artist: 'Dan Lee', date: '2026-03-24' },
  { id: 'a6', title: 'HUD Overlay v3', category: 'UI', status: 'REJECTED' as const, score: 4.1, artist: 'Eva Cho', date: '2026-03-23' },
  { id: 'a7', title: 'Enchanted Sword', category: 'Prop', status: 'APPROVED' as const, score: 8.0, artist: 'Dan Lee', date: '2026-03-22' },
  { id: 'a8', title: 'Village Square', category: 'Environment', status: 'PENDING' as const, score: 0, artist: 'Bob Park', date: '2026-03-21' },
];

const DEMO_ACTIVITY = [
  { id: '1', type: 'review', text: 'AI reviewed "Forest Guardian Concept" — Approved (8.5)', time: '2 hours ago' },
  { id: '2', type: 'upload', text: 'Alice Chen uploaded "Ancient Ruins BG"', time: '5 hours ago' },
  { id: '3', type: 'review', text: 'AI reviewed "Mystic Tower Exterior" — Needs Revision (6.2)', time: '1 day ago' },
  { id: '4', type: 'upload', text: 'Dan Lee uploaded "Health Potion Icon"', time: '2 days ago' },
  { id: '5', type: 'review', text: 'AI reviewed "Dragon Rider Final" — Approved (9.1)', time: '3 days ago' },
];

type Tab = 'overview' | 'artworks' | 'styleguide' | 'settings';

const TABS: { key: Tab; label: string }[] = [
  { key: 'overview', label: 'Overview' },
  { key: 'artworks', label: 'Artworks' },
  { key: 'styleguide', label: 'Style Guide' },
  { key: 'settings', label: 'Settings' },
];

export default function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [filterCategory, setFilterCategory] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Load project from localStorage or demo
  const project = useMemo<Project | null>(() => {
    const stored = localStorage.getItem('art-director-projects');
    if (stored) {
      try {
        const projects = JSON.parse(stored) as Project[];
        const found = projects.find((p) => p.id === id);
        if (found) return found;
      } catch { /* ignore */ }
    }
    return id ? DEMO_PROJECTS[id] ?? null : null;
  }, [id]);

  if (!project) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="text-center">
          <FolderKanban size={48} className="text-slate-600 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">Project not found</h2>
          <Link to="/projects" className="text-accent-cyan hover:underline text-sm">Back to Projects</Link>
        </div>
      </div>
    );
  }

  const rejectedCount = project.artworkCount - project.approvedCount - project.pendingCount;

  // Filter artworks
  const filteredArtworks = DEMO_ARTWORKS.filter((a) => {
    if (filterCategory !== 'All' && a.category !== filterCategory) return false;
    if (filterStatus !== 'All' && a.status !== filterStatus) return false;
    return true;
  });

  const handleDelete = () => {
    const stored = localStorage.getItem('art-director-projects');
    if (stored) {
      try {
        const projects = JSON.parse(stored) as Project[];
        localStorage.setItem('art-director-projects', JSON.stringify(projects.filter((p) => p.id !== id)));
      } catch { /* ignore */ }
    }
    navigate('/projects');
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'APPROVED': return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
      case 'REVISION_NEEDED': return 'text-amber-400 bg-amber-500/10 border-amber-500/20';
      case 'REJECTED': return 'text-red-400 bg-red-500/10 border-red-500/20';
      default: return 'text-slate-400 bg-slate-500/10 border-slate-500/20';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'APPROVED': return 'Approved';
      case 'REVISION_NEEDED': return 'Revision';
      case 'REJECTED': return 'Rejected';
      default: return 'Pending';
    }
  };

  const guidelines = project.artDirectionGuidelines;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Top bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link to="/projects" className="text-xs text-slate-500 hover:text-slate-400 transition-colors">Projects</Link>
            <span className="text-xs text-slate-600">/</span>
            <span className="text-xs text-slate-400">{project.name}</span>
          </div>
          <h1 className="text-3xl font-bold text-white">{project.name}</h1>
          <div className="flex items-center gap-3 mt-1">
            <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-accent-purple/15 text-accent-purple border border-accent-purple/20">
              {project.genre}
            </span>
            <span className="text-xs text-slate-500">{project.styleName}</span>
          </div>
        </div>
        <Link
          to={`/projects/${id}/setup`}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium
            bg-dark-surface/80 text-slate-300 border border-dark-border/50
            hover:text-white hover:border-accent-cyan/30 hover:bg-dark-surface transition-all"
        >
          <Settings size={16} />
          Edit Style
        </Link>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 rounded-xl bg-dark-surface/50 border border-dark-border/30 w-fit">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`relative px-5 py-2 rounded-lg text-sm font-medium transition-all duration-200
              ${activeTab === tab.key
                ? 'text-white'
                : 'text-slate-500 hover:text-slate-300'
              }`}
          >
            {activeTab === tab.key && (
              <motion.div
                layoutId="project-tab"
                className="absolute inset-0 rounded-lg bg-gradient-to-r from-accent-cyan/15 to-accent-purple/15 border border-accent-cyan/20"
                transition={{ type: 'spring', bounce: 0.2, duration: 0.5 }}
              />
            )}
            <span className="relative z-10">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* ═══ Overview Tab ═══ */}
      {activeTab === 'overview' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          {/* Stats row */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {[
              { label: 'Total Artworks', value: project.artworkCount, icon: ImageIcon, color: 'text-accent-cyan' },
              { label: 'Approved', value: project.approvedCount, icon: CheckCircle2, color: 'text-emerald-400' },
              { label: 'Pending', value: project.pendingCount, icon: Clock, color: 'text-amber-400' },
              { label: 'Rejected', value: rejectedCount, icon: XCircle, color: 'text-red-400' },
              { label: 'Avg Score', value: project.averageScore.toFixed(1), icon: Star, color: 'text-accent-purple' },
            ].map((stat, i) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06 }}
                className="glass rounded-xl p-4"
              >
                <div className="flex items-center gap-2 mb-1">
                  <stat.icon size={14} className={stat.color} />
                  <span className="text-xs text-slate-500">{stat.label}</span>
                </div>
                <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
              </motion.div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Style preview */}
            <div className="glass rounded-2xl p-6 space-y-4">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Palette size={16} className="text-accent-cyan" />
                Style Preview
              </h3>
              <div>
                <p className="text-xs text-slate-500 mb-2">Color Palette</p>
                <div className="flex gap-1.5">
                  {project.colorPalette.map((color, i) => (
                    <div
                      key={i}
                      className="w-8 h-8 rounded-lg border border-white/10"
                      style={{ backgroundColor: color }}
                      title={color}
                    />
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs text-slate-500 mb-2">Mood</p>
                <div className="flex flex-wrap gap-1.5">
                  {project.moodTags.map((tag) => (
                    <span key={tag} className="text-[10px] px-2 py-0.5 rounded-full bg-accent-pink/10 text-accent-pink/80 border border-accent-pink/15">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs text-slate-500 mb-1">Style</p>
                <p className="text-sm text-slate-300">{project.styleName}</p>
              </div>
            </div>

            {/* Activity feed */}
            <div className="lg:col-span-2 glass rounded-2xl p-6">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-4">
                <Sparkles size={16} className="text-accent-purple" />
                Recent Activity
              </h3>
              <div className="space-y-3">
                {DEMO_ACTIVITY.map((item, i) => (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.06 }}
                    className="flex items-start gap-3 p-3 rounded-xl hover:bg-dark-surface/30 transition-colors"
                  >
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                      item.type === 'review' ? 'bg-accent-purple/15' : 'bg-accent-cyan/15'
                    }`}>
                      {item.type === 'review' ? <Star size={13} className="text-accent-purple" /> : <Upload size={13} className="text-accent-cyan" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-slate-300">{item.text}</p>
                      <p className="text-xs text-slate-600 mt-0.5">{item.time}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>

          {/* Quick actions */}
          <div className="flex flex-wrap gap-3">
            <Link
              to="/upload"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium
                bg-gradient-to-r from-accent-cyan/10 to-accent-purple/10 text-accent-cyan
                border border-accent-cyan/20 hover:border-accent-cyan/40 transition-all"
            >
              <Upload size={16} />
              Upload Artwork
            </Link>
            <button
              onClick={() => setActiveTab('artworks')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium
                bg-dark-surface/60 text-slate-300 border border-dark-border/30 hover:border-accent-purple/30 hover:text-white transition-all"
            >
              <Eye size={16} />
              Review Queue
            </button>
          </div>
        </motion.div>
      )}

      {/* ═══ Artworks Tab ═══ */}
      {activeTab === 'artworks' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          {/* Filters */}
          <div className="flex flex-wrap gap-3">
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="px-4 py-2 rounded-xl bg-dark-surface/80 border border-dark-border/50 text-sm text-slate-300 appearance-none
                focus:outline-none focus:border-accent-cyan/40 cursor-pointer"
            >
              <option value="All" className="bg-dark-bg">All Categories</option>
              {project.categories.map((c) => (
                <option key={c.id} value={c.name} className="bg-dark-bg">{c.name}</option>
              ))}
            </select>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-4 py-2 rounded-xl bg-dark-surface/80 border border-dark-border/50 text-sm text-slate-300 appearance-none
                focus:outline-none focus:border-accent-cyan/40 cursor-pointer"
            >
              <option value="All" className="bg-dark-bg">All Status</option>
              <option value="APPROVED" className="bg-dark-bg">Approved</option>
              <option value="PENDING" className="bg-dark-bg">Pending</option>
              <option value="REVISION_NEEDED" className="bg-dark-bg">Revision Needed</option>
              <option value="REJECTED" className="bg-dark-bg">Rejected</option>
            </select>
          </div>

          {/* Artworks grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredArtworks.map((artwork, i) => (
              <motion.div
                key={artwork.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <Link
                  to={`/artwork/${artwork.id}`}
                  className="block glass rounded-xl overflow-hidden card-hover group"
                >
                  <div className="aspect-[4/3] bg-dark-surface/60 flex items-center justify-center">
                    <ImageIcon size={32} className="text-slate-700" />
                  </div>
                  <div className="p-4 space-y-2">
                    <h4 className="text-sm font-medium text-white truncate group-hover:text-accent-cyan transition-colors">
                      {artwork.title}
                    </h4>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-500">{artwork.category}</span>
                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${getStatusColor(artwork.status)}`}>
                        {getStatusLabel(artwork.status)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>{artwork.artist}</span>
                      {artwork.score > 0 && (
                        <span className="flex items-center gap-1">
                          <Star size={10} className="text-amber-400 fill-amber-400" />
                          <span className="font-medium text-slate-300">{artwork.score}</span>
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>

          {filteredArtworks.length === 0 && (
            <div className="text-center py-16">
              <ImageIcon size={40} className="text-slate-700 mx-auto mb-3" />
              <p className="text-slate-500 text-sm">No artworks match the current filters</p>
            </div>
          )}
        </motion.div>
      )}

      {/* ═══ Style Guide Tab ═══ */}
      {activeTab === 'styleguide' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          {/* Reference images */}
          <div className="glass rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <ImageIcon size={16} className="text-accent-cyan" />
                Reference Images
              </h3>
              <Link
                to={`/projects/${id}/setup`}
                className="text-xs text-accent-cyan hover:underline"
              >
                Upload more
              </Link>
            </div>

            {project.referenceImages.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {project.referenceImages.map((ref) => (
                  <div key={ref.id} className="rounded-xl overflow-hidden bg-dark-surface/60 border border-dark-border/30">
                    <div className="aspect-[4/3]">
                      <img src={ref.url} alt="" className="w-full h-full object-cover" />
                    </div>
                    <div className="p-2">
                      <span className="text-[10px] text-accent-cyan">{ref.category}</span>
                      {ref.description && <p className="text-xs text-slate-400 truncate">{ref.description}</p>}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-10">
                <ImageIcon size={32} className="text-slate-700 mx-auto mb-2" />
                <p className="text-slate-500 text-sm">No reference images uploaded yet</p>
                <Link to={`/projects/${id}/setup`} className="text-xs text-accent-cyan hover:underline mt-1 inline-block">
                  Add references in project setup
                </Link>
              </div>
            )}
          </div>

          {/* Style rules summary */}
          <div className="glass rounded-2xl p-6 space-y-4">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Sliders size={16} className="text-accent-purple" />
              Review Rules Summary
            </h3>

            <div className="space-y-4">
              {/* Art Direction Guidelines */}
              <div className="flex flex-wrap gap-2">
                {guidelines.proportions && (
                  <span className="text-xs px-2.5 py-1 rounded-full bg-accent-cyan/10 text-accent-cyan border border-accent-cyan/20">{guidelines.proportions}</span>
                )}
                {guidelines.lineStyle && (
                  <span className="text-xs px-2.5 py-1 rounded-full bg-accent-purple/10 text-accent-purple border border-accent-purple/20">{guidelines.lineStyle}</span>
                )}
                {guidelines.rendering && (
                  <span className="text-xs px-2.5 py-1 rounded-full bg-accent-pink/10 text-accent-pink border border-accent-pink/20">{guidelines.rendering}</span>
                )}
                {guidelines.colorRules?.map((r) => (
                  <span key={r} className="text-xs px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20">{r}</span>
                ))}
                {guidelines.compositionRules?.map((r) => (
                  <span key={r} className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">{r}</span>
                ))}
                {guidelines.doNots?.map((r) => (
                  <span key={r} className="text-xs px-2.5 py-1 rounded-full bg-red-500/10 text-red-400 border border-red-500/20">{r}</span>
                ))}
              </div>
              {project.customNotes && (
                <div>
                  <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Notes</p>
                  <p className="text-xs text-slate-400 leading-relaxed">{project.customNotes}</p>
                </div>
              )}
            </div>
          </div>

          {/* Categories */}
          <div className="glass rounded-2xl p-6 space-y-3">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Tag size={16} className="text-accent-pink" />
              Asset Categories
            </h3>
            <div className="flex flex-wrap gap-2">
              {project.categories.map((cat) => (
                <div
                  key={cat.id}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl bg-dark-surface/50 border border-dark-border/30"
                >
                  <div className="w-2 h-2 rounded-full bg-accent-cyan" />
                  <span className="text-sm text-white">{cat.name}</span>
                  {cat.description && <span className="text-xs text-slate-600 hidden sm:inline">- {cat.description}</span>}
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      )}

      {/* ═══ Settings Tab ═══ */}
      {activeTab === 'settings' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          {/* Project info */}
          <div className="glass rounded-2xl p-6 space-y-3">
            <h3 className="text-sm font-semibold text-white">Project Info</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-slate-500 text-xs mb-0.5">Name</p>
                <p className="text-white">{project.name}</p>
              </div>
              <div>
                <p className="text-slate-500 text-xs mb-0.5">Genre</p>
                <p className="text-white">{project.genre}</p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-slate-500 text-xs mb-0.5">Description</p>
                <p className="text-slate-300">{project.description}</p>
              </div>
              <div>
                <p className="text-slate-500 text-xs mb-0.5">Created</p>
                <p className="text-slate-300">{new Date(project.createdAt).toLocaleDateString()}</p>
              </div>
            </div>
            <Link
              to={`/projects/${id}/setup`}
              className="inline-flex items-center gap-2 text-sm text-accent-cyan hover:underline mt-2"
            >
              <Settings size={14} />
              Edit in Project Setup
            </Link>
          </div>

          {/* Danger zone */}
          <div className="rounded-2xl border border-red-500/20 p-6 space-y-4">
            <h3 className="text-sm font-semibold text-red-400 flex items-center gap-2">
              <AlertTriangle size={16} />
              Danger Zone
            </h3>
            <p className="text-xs text-slate-500">
              Deleting a project is permanent. All associated style rules will be removed.
            </p>
            {!showDeleteConfirm ? (
              <button
                onClick={() => setShowDeleteConfirm(true)}
                className="px-4 py-2 rounded-xl text-sm font-medium text-red-400 border border-red-500/30 hover:bg-red-500/10 transition-all"
              >
                Delete Project
              </button>
            ) : (
              <div className="flex items-center gap-3">
                <button
                  onClick={handleDelete}
                  className="px-4 py-2 rounded-xl text-sm font-medium bg-red-500/20 text-red-400 border border-red-500/30 hover:bg-red-500/30 transition-all"
                >
                  <span className="flex items-center gap-2">
                    <Trash2 size={14} />
                    Confirm Delete
                  </span>
                </button>
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="px-4 py-2 rounded-xl text-sm text-slate-400 hover:text-slate-200 transition-all"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </div>
  );
}
