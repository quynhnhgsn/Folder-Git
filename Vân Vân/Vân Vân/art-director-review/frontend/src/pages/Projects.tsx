import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Plus,
  FolderKanban,
  Settings,
  ArrowUpRight,
  ImageIcon,
  CheckCircle2,
  Clock,
  Star,
  Sparkles,
} from 'lucide-react';
import type { Project } from '../api/endpoints';

const DEMO_PROJECTS: Project[] = [
  {
    id: 'proj-1',
    name: 'Enchanted Realms',
    description: 'A fantasy RPG with hand-painted environments and stylized characters. Epic quests, mythical creatures, and ancient magic.',
    genre: 'RPG',
    styleName: 'Stylized Semi-Realistic',
    styleDescription: 'Hand-painted textures with soft lighting and rich detail.',
    colorPalette: ['#2d4a3e', '#8b6914', '#c9a84c', '#4a6741', '#7b3f3f', '#d4c5a9'],
    moodTags: ['Mysterious', 'Warm', 'Serious'],
    categories: [
      { id: 'c1', name: 'Character' },
      { id: 'c2', name: 'Environment' },
      { id: 'c3', name: 'Prop' },
      { id: 'c4', name: 'UI' },
    ],
    artDirectionGuidelines: { proportions: '1:6 Semi-Real', lineStyle: 'Varied weight', rendering: 'Painterly / Brushwork', colorRules: ['Warm undertones'], compositionRules: ['Clear focal point', 'Strong silhouette'], doNots: ['No airbrush blending'] },
    customNotes: '',
    referenceImages: [],
    artworkCount: 24,
    approvedCount: 18,
    pendingCount: 4,
    averageScore: 7.8,
    createdAt: '2026-02-15T10:00:00Z',
  },
  {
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
    customNotes: '',
    referenceImages: [],
    artworkCount: 18,
    approvedCount: 12,
    pendingCount: 3,
    averageScore: 8.1,
    createdAt: '2026-03-01T10:00:00Z',
  },
  {
    id: 'proj-3',
    name: 'Tiny Village',
    description: 'Charming casual mobile game with adorable characters building a cozy village. Pastel colors and rounded shapes.',
    genre: 'Casual',
    styleName: 'Flat Cel-Shaded',
    styleDescription: 'Clean flat colors, thick outlines, rounded friendly shapes. Pastel palette.',
    colorPalette: ['#fde68a', '#a7f3d0', '#c4b5fd', '#fca5a5', '#93c5fd', '#fdba74'],
    moodTags: ['Light', 'Playful', 'Warm', 'Whimsical'],
    categories: [
      { id: 'c1', name: 'Character' },
      { id: 'c2', name: 'Environment' },
      { id: 'c3', name: 'UI' },
      { id: 'c4', name: 'Icon' },
    ],
    artDirectionGuidelines: { proportions: '1:4 Cartoon', lineStyle: 'Bold outline', rendering: 'Flat / Cel-shaded', colorRules: ['Low saturation / Muted'], compositionRules: ['Readable at thumbnail'], doNots: ['No over-detail'] },
    customNotes: '',
    referenceImages: [],
    artworkCount: 12,
    approvedCount: 9,
    pendingCount: 2,
    averageScore: 7.4,
    createdAt: '2026-03-10T10:00:00Z',
  },
];

export default function Projects() {
  const [projects] = useState<Project[]>(() => {
    const stored = localStorage.getItem('art-director-projects');
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as Project[];
        return parsed.length > 0 ? parsed : DEMO_PROJECTS;
      } catch { return DEMO_PROJECTS; }
    }
    return DEMO_PROJECTS;
  });

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">My Projects</h1>
          <p className="text-slate-500 mt-1">Manage your art direction projects and style rules</p>
        </div>
        <Link
          to="/projects/new"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white
            bg-gradient-to-r from-accent-cyan via-accent-purple to-accent-pink
            hover:shadow-lg hover:shadow-accent-purple/25 transition-all duration-300
            hover:scale-[1.03] active:scale-[0.98]"
        >
          <Plus size={18} />
          New Project
        </Link>
      </div>

      {/* Project grid */}
      {projects.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {projects.map((project, i) => (
            <motion.div
              key={project.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="glass rounded-2xl overflow-hidden card-hover group"
            >
              {/* Color palette strip */}
              <div className="h-1.5 flex">
                {project.colorPalette.map((color, ci) => (
                  <div
                    key={ci}
                    className="flex-1"
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>

              <div className="p-6 space-y-4">
                {/* Title row */}
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-accent-purple/15 text-accent-purple border border-accent-purple/20">
                        {project.genre}
                      </span>
                      <span className="text-xs text-slate-600">
                        {project.styleName}
                      </span>
                    </div>
                    <h3 className="text-xl font-bold text-white group-hover:text-accent-cyan transition-colors truncate">
                      {project.name}
                    </h3>
                    <p className="text-sm text-slate-400 mt-1 line-clamp-2">
                      {project.description}
                    </p>
                  </div>
                  <Link
                    to={`/projects/${project.id}/setup`}
                    className="p-2 rounded-lg hover:bg-dark-surface text-slate-500 hover:text-slate-300 transition-all shrink-0 ml-2"
                    title="Settings"
                  >
                    <Settings size={18} />
                  </Link>
                </div>

                {/* Stats row */}
                <div className="flex items-center gap-4 text-xs">
                  <div className="flex items-center gap-1.5 text-slate-400">
                    <ImageIcon size={14} className="text-accent-cyan" />
                    <span className="font-medium text-slate-300">{project.artworkCount}</span> artworks
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-400">
                    <CheckCircle2 size={14} className="text-emerald-400" />
                    <span className="font-medium text-emerald-400">{project.approvedCount}</span> approved
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-400">
                    <Clock size={14} className="text-amber-400" />
                    <span className="font-medium text-amber-400">{project.pendingCount}</span> pending
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-400">
                    <Star size={14} className="text-accent-purple fill-accent-purple" />
                    <span className="font-medium text-accent-purple">{project.averageScore.toFixed(1)}</span>
                  </div>
                </div>

                {/* Category pills */}
                <div className="flex flex-wrap gap-1.5">
                  {project.categories.map((cat) => (
                    <span
                      key={cat.id}
                      className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-dark-surface/80 text-slate-400 border border-dark-border/40"
                    >
                      {cat.name}
                    </span>
                  ))}
                </div>

                {/* Color palette preview */}
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-slate-600 uppercase tracking-wider">Palette</span>
                  <div className="flex gap-1">
                    {project.colorPalette.slice(0, 6).map((color, ci) => (
                      <div
                        key={ci}
                        className="w-5 h-5 rounded-md border border-white/10 shadow-sm"
                        style={{ backgroundColor: color }}
                        title={color}
                      />
                    ))}
                  </div>
                </div>

                {/* Mood tags */}
                {project.moodTags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {project.moodTags.map((tag) => (
                      <span
                        key={tag}
                        className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-accent-pink/10 text-accent-pink/80 border border-accent-pink/15"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                {/* Open button */}
                <div className="pt-2 flex items-center gap-3">
                  <Link
                    to={`/projects/${project.id}`}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium
                      bg-gradient-to-r from-accent-cyan/10 to-accent-purple/10
                      text-accent-cyan hover:text-white
                      border border-accent-cyan/20 hover:border-accent-cyan/40
                      hover:shadow-lg hover:shadow-accent-cyan/10
                      transition-all duration-300"
                  >
                    Open Project
                    <ArrowUpRight size={15} />
                  </Link>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass rounded-2xl p-16 text-center"
        >
          <div className="w-20 h-20 mx-auto rounded-2xl bg-gradient-to-br from-accent-cyan/20 via-accent-purple/20 to-accent-pink/20 flex items-center justify-center mb-6">
            <Sparkles size={32} className="text-accent-purple" />
          </div>
          <h3 className="text-xl font-bold text-white mb-2">Create your first project</h3>
          <p className="text-slate-500 max-w-md mx-auto mb-6">
            Create your first project to start reviewing artwork. Define your art style, upload references, and let AI review based on your rules.
          </p>
          <Link
            to="/projects/new"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white
              bg-gradient-to-r from-accent-cyan via-accent-purple to-accent-pink
              hover:shadow-lg hover:shadow-accent-purple/25 transition-all duration-300"
          >
            <Plus size={18} />
            Create Your First Project
          </Link>
        </motion.div>
      )}
    </div>
  );
}
