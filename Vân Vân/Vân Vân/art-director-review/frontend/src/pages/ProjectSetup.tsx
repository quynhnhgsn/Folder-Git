import { useState, useRef, useCallback, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Save,
  Plus,
  Trash2,
  Upload,
  X,
  Palette,
  Sparkles,
  Sliders,
  FolderKanban,
  ImageIcon,
  ChevronDown,
  Info,
  Check,
} from 'lucide-react';
import type { Project } from '../api/endpoints';

// ─── Helpers ─────────────────────────────────────────────────────────
const genId = () => Math.random().toString(36).slice(2, 10);

const GENRES = ['RPG', 'FPS', 'Platformer', 'Casual', 'Strategy', 'Horror', 'Racing', 'Puzzle', 'Simulation', 'Fighting', 'MOBA', 'Battle Royale'];

const MOOD_TAGS = ['Dark', 'Light', 'Warm', 'Cold', 'Energetic', 'Calm', 'Mysterious', 'Playful', 'Serious', 'Whimsical'];

// ─── Game Art Style Presets ────────────────────────────────────────────
interface ArtStylePreset {
  name: string;
  label: string;
  description: string;
  palette: string[];
  moods: string[];
  icon: string;
  instructions: string;
}

// Sorted by current game market popularity (2024-2026)
const ART_STYLE_PRESETS: ArtStylePreset[] = [
  // ── HOT / Trending ──
  { name: 'Stylized Semi-Realistic', label: 'Stylized Realism', icon: '🎨', description: 'Arcane, Fortnite, LoL splash — painterly, exaggerated proportions, strong lighting', palette: ['#1a1a2e', '#16213e', '#0f3460', '#e94560', '#f5c542', '#a8d8ea'], moods: ['Energetic', 'Warm', 'Serious'], instructions: 'Focus on proportions (slightly stylized 1:7 head ratio). Strong silhouettes required. Painterly rendering with visible strokes, no airbrush. Directional key light with colored bounce. Characters must read clearly at thumbnail size.' },
  { name: 'Cel-Shaded / Toon', label: 'Cel-Shaded', icon: '✨', description: 'Genshin Impact, Zelda BotW, Guilty Gear — flat colors, bold outlines, clean shapes', palette: ['#2d2d44', '#46467a', '#7272ab', '#ffcb77', '#fe6d73', '#17c3b2'], moods: ['Playful', 'Energetic', 'Light'], instructions: 'Flat shading with 2-3 tone steps maximum. Clean hard-edge shadows, no gradients in shadows. Bold consistent outlines (2-3px). Bright saturated colors. Characters need strong pose readability. No photorealistic textures.' },
  { name: 'Anime / Manga', label: 'Anime', icon: '⚡', description: 'Persona, Blue Archive, Fire Emblem — large eyes, clean lines, dynamic poses', palette: ['#1a1333', '#2d1b69', '#5b2c6f', '#ff69b4', '#87ceeb', '#ffd700'], moods: ['Energetic', 'Playful', 'Warm'], instructions: 'Anime proportions — large eyes, small nose/mouth, elongated limbs. Clean consistent line weight. Flat base colors with anime-style shading (hard edge + rim light). Hair should have distinct chunks with specular highlights. Dynamic action poses encouraged. Background can be more painterly than characters.' },
  { name: 'Playrix Casual', label: 'Playrix / Casual Mobile', icon: '🏡', description: 'Gardenscapes, Homescapes, Township — bright, warm, polished 3D-rendered, cozy', palette: ['#ff8c42', '#ffd166', '#06d6a0', '#118ab2', '#ef476f', '#fef9ef'], moods: ['Playful', 'Warm', 'Light'], instructions: 'Playrix casual mobile style. Characters: cartoon proportions (1:4 to 1:5 head-to-body), large expressive eyes, rounded friendly faces, exaggerated expressions. Smooth 3D-rendered look — soft gradients, subtle ambient occlusion, warm diffuse lighting. Colors: bright saturated but not neon. Always feel inviting and cozy. Environments: highly detailed but clean. Soft drop shadows, no harsh edges. Props should look polished and "touchable". UI: rounded corners, glossy buttons. Overall mood: optimistic, family-friendly, premium casual quality.' },
  { name: 'Chibi / Cute', label: 'Chibi / Cute', icon: '🧸', description: 'MapleStory, Cookie Run, Among Us — super-deformed, round, big heads', palette: ['#fff0f5', '#ffb3d9', '#ff69b4', '#87ceeb', '#98fb98', '#ffd700'], moods: ['Playful', 'Light', 'Warm'], instructions: 'Chibi proportions (1:2 or 1:3 head-to-body ratio). Everything round and soft — no sharp angles. Big expressive eyes, minimal facial features. Bright saturated candy colors. Simple clean outlines. Minimal detail — readability over complexity. Expressions must be exaggerated and clear.' },
  { name: 'Realistic / AAA', label: 'Realistic AAA', icon: '🎬', description: 'TLOU, God of War, RDR2 — photorealistic, PBR, cinematic lighting', palette: ['#0a0a0a', '#1c1c1c', '#3a3a3a', '#8b7355', '#4a6741', '#c9b896'], moods: ['Serious', 'Dark', 'Warm'], instructions: 'Photorealistic rendering with PBR materials. Accurate human anatomy and proportions. Cinematic lighting with physically accurate falloff. High-resolution textures (4K minimum for characters). Realistic material properties — metal, cloth, skin, leather must look authentic. No stylization allowed.' },
  // ── Popular ──
  { name: 'Dark / Gothic Realism', label: 'Dark Gothic', icon: '🗡️', description: 'Dark Souls, Diablo IV, Bloodborne — dramatic lighting, desaturated', palette: ['#0d0d0d', '#1a1a1a', '#2d1b2e', '#4a0e0e', '#8b4513', '#c9a959'], moods: ['Dark', 'Mysterious', 'Serious'], instructions: 'High-detail realistic rendering. Very dark value range — most of the image should be in shadow. Dramatic single light source (warm candle/fire or cold moonlight). Desaturated palette with selective warm accents. Weathered, worn textures on everything. Characters must convey weight and presence.' },
  { name: 'Painterly / Concept Art', label: 'Painterly', icon: '🖌️', description: 'Valorant, MTG, Horizon — loose brushwork, atmospheric depth', palette: ['#1b1b2f', '#162447', '#1f4068', '#e43f5a', '#f5a623', '#b8d4e3'], moods: ['Mysterious', 'Warm', 'Serious'], instructions: 'Painterly rendering — visible confident brush strokes, especially in backgrounds. Lost and found edges (not everything sharply defined). Strong atmospheric perspective and depth. Color temperature shifts between foreground (warm) and background (cool). Focus area with high detail, periphery loosely rendered.' },
  { name: 'Pixel Art', label: 'Pixel Art', icon: '👾', description: 'Celeste, Stardew Valley, Dead Cells — retro pixel, limited palette', palette: ['#0f0f1b', '#1a1a2e', '#3f3f74', '#ff6b6b', '#4ecdc4', '#ffe66d'], moods: ['Playful', 'Warm', 'Calm'], instructions: 'Strict pixel grid alignment. No sub-pixel rendering. Limited palette per sprite (8-16 colors max). Clean outlines, no jaggies. Consistent pixel density across all assets. Dithering allowed for gradients. Standard canvas sizes: 16x16, 32x32, 64x64, 128x128.' },
  { name: 'Hand-drawn / Sketch', label: 'Hand-drawn', icon: '✏️', description: 'Hollow Knight, Cuphead, Hades — organic linework, crosshatch', palette: ['#2b2b2b', '#f5f0e1', '#d4a373', '#bc6c25', '#606c38', '#283618'], moods: ['Mysterious', 'Calm', 'Whimsical'], instructions: 'Hand-drawn organic linework with varying line weight. Texture is key — crosshatching, stippling, or watercolor wash effects. Slightly imperfect lines give character. Limited muted color palette with paper-like base tone. Strong ink outlines with softer interior detail.' },
  // ── Niche ──
  { name: 'Low Poly / Geometric', label: 'Low Poly', icon: '💎', description: 'Monument Valley, Astroneer — geometric, minimal detail', palette: ['#264653', '#2a9d8f', '#e9c46a', '#f4a261', '#e76f51', '#606c38'], moods: ['Calm', 'Light', 'Playful'], instructions: 'Geometric simplified shapes. Minimal surface detail — rely on form and color. Flat or soft gradient shading only. Strong color blocking. Environment should use large shape language. Characters have simplified anatomy with clear silhouette.' },
  { name: 'Isometric / Diorama', label: 'Isometric', icon: '🏗️', description: 'Cult of the Lamb, Two Point Hospital — tile-based, miniature worlds', palette: ['#1a1a2e', '#16213e', '#0f3460', '#53bf9d', '#f5c542', '#bd4f6c'], moods: ['Playful', 'Warm', 'Light'], instructions: 'Strict isometric projection (30 degree angle). Consistent tile grid across all assets. Top-down 3/4 view. Clean edges, props must tile seamlessly. Consistent light source (top-left). Scale consistency critical — use reference grid. Environment modular pieces must connect cleanly.' },
  { name: 'Flat / Vector', label: 'Flat / Hyper-Casual', icon: '🔷', description: 'Alto\'s Odyssey, Mini Metro — flat vector, bold colors, no shadows', palette: ['#2c3e50', '#3498db', '#e74c3c', '#f39c12', '#1abc9c', '#ecf0f1'], moods: ['Calm', 'Light', 'Playful'], instructions: 'Strictly flat — no gradients, no shadows, no textures. Bold solid colors only. Clean geometric shapes. Consistent stroke weight if outlines used. Negative space is important. Maximum simplicity — if a detail can be removed without losing meaning, remove it.' },
];

// Auto-fill guidelines when selecting a preset
const PRESET_GUIDELINES: Record<string, { proportions: string; lineStyle: string; rendering: string; colorRules: string[]; compositionRules: string[]; doNots: string[] }> = {
  'Stylized Semi-Realistic': { proportions: '1:6 Semi-Real', lineStyle: 'Varied weight', rendering: 'Painterly / Brushwork', colorRules: ['Warm undertones'], compositionRules: ['Strong silhouette', 'Clear focal point'], doNots: ['No airbrush blending'] },
  'Cel-Shaded / Toon': { proportions: '1:5 Stylized', lineStyle: 'Bold outline', rendering: 'Flat / Cel-shaded', colorRules: ['High saturation'], compositionRules: ['Strong silhouette', 'Readable at thumbnail'], doNots: ['No airbrush blending', 'No over-detail'] },
  'Anime / Manga': { proportions: '1:5 Stylized', lineStyle: 'Clean vector', rendering: 'Flat / Cel-shaded', colorRules: ['High saturation'], compositionRules: ['Dynamic diagonal'], doNots: ['No airbrush blending'] },
  'Playrix Casual': { proportions: '1:4 Cartoon', lineStyle: 'No outline', rendering: 'Soft gradient', colorRules: ['Warm undertones', 'High saturation'], compositionRules: ['Readable at thumbnail', 'Balanced negative space'], doNots: ['No over-detail'] },
  'Chibi / Cute': { proportions: '1:2 Chibi', lineStyle: 'Clean vector', rendering: 'Flat / Cel-shaded', colorRules: ['High saturation'], compositionRules: ['Readable at thumbnail'], doNots: ['No over-detail'] },
  'Realistic / AAA': { proportions: '1:7.5 Realistic', lineStyle: 'No outline', rendering: 'Realistic PBR', colorRules: ['Low saturation / Muted'], compositionRules: ['Clear focal point', 'Depth / Foreground-background'], doNots: ['No default brushes'] },
  'Dark / Gothic Realism': { proportions: '1:7.5 Realistic', lineStyle: 'No outline', rendering: 'Painterly / Brushwork', colorRules: ['Low saturation / Muted', 'Warm undertones'], compositionRules: ['Clear focal point'], doNots: ['No airbrush blending'] },
  'Painterly / Concept Art': { proportions: '1:6 Semi-Real', lineStyle: 'Sketch / Loose', rendering: 'Painterly / Brushwork', colorRules: ['Warm undertones'], compositionRules: ['Clear focal point', 'Depth / Foreground-background'], doNots: ['No default brushes'] },
  'Pixel Art': { proportions: '', lineStyle: 'Pixel-perfect', rendering: 'Pixel art', colorRules: ['Max 3 hue families'], compositionRules: ['Readable at thumbnail'], doNots: ['No airbrush blending', 'No over-detail'] },
  'Hand-drawn / Sketch': { proportions: '1:6 Semi-Real', lineStyle: 'Sketch / Loose', rendering: 'Painterly / Brushwork', colorRules: ['Low saturation / Muted'], compositionRules: ['Strong silhouette'], doNots: ['No default brushes'] },
  'Low Poly / Geometric': { proportions: '', lineStyle: 'No outline', rendering: '3D Rendered look', colorRules: ['High saturation'], compositionRules: ['Strong silhouette', 'Balanced negative space'], doNots: ['No over-detail'] },
  'Isometric / Diorama': { proportions: '', lineStyle: 'Clean vector', rendering: '3D Rendered look', colorRules: [], compositionRules: ['Readable at thumbnail'], doNots: [] },
  'Flat / Vector': { proportions: '', lineStyle: 'Clean vector', rendering: 'Flat / Cel-shaded', colorRules: ['High saturation'], compositionRules: ['Balanced negative space'], doNots: ['No over-detail', 'No airbrush blending'] },
};

const PRESET_PALETTES: Record<string, string[]> = {
  'Earth Tones': ['#5c4033', '#8b6914', '#a0522d', '#6b8e23', '#d2b48c', '#556b2f'],
  'Neon Vibrant': ['#0a0a1a', '#06b6d4', '#ec4899', '#8b5cf6', '#22d3ee', '#f43f5e'],
  'Pastel Soft': ['#fde68a', '#a7f3d0', '#c4b5fd', '#fca5a5', '#93c5fd', '#fdba74'],
  'Dark Fantasy': ['#1a0a2e', '#3d1a5c', '#6b21a8', '#9333ea', '#c084fc', '#f0abfc'],
  'Candy Pop': ['#ff6b9d', '#c44dff', '#ff6347', '#ffa500', '#ffd700', '#00e5ff'],
};

const DEFAULT_CATEGORIES = [
  { id: genId(), name: 'Character', description: 'Character concepts and sprites' },
  { id: genId(), name: 'Environment', description: 'Backgrounds and environments' },
  { id: genId(), name: 'Prop', description: 'In-game objects and props' },
  { id: genId(), name: 'UI', description: 'User interface elements' },
];

const CATEGORY_OPTIONS = ['Character', 'Environment', 'Prop', 'UI', 'Weapon', 'VFX', 'Icon', 'Concept Art', 'Texture', 'Animation Frame'];

interface LocalRefImage {
  id: string;
  file: File;
  url: string;
  category: string;
  description: string;
}

// ─── Component ───────────────────────────────────────────────────────
export default function ProjectSetup() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEdit = !!id && id !== 'new';
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── State ──────────────────────────────────────────────────────────
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [genre, setGenre] = useState('');
  const [styleName, setStyleName] = useState('');
  const [styleDescription, setStyleDescription] = useState('');
  const [colorPalette, setColorPalette] = useState<string[]>(['#06b6d4', '#8b5cf6', '#ec4899', '#22d3ee', '#f43f5e', '#fbbf24']);
  const [moodTags, setMoodTags] = useState<string[]>([]);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryDesc, setNewCategoryDesc] = useState('');
  const [refImages, setRefImages] = useState<LocalRefImage[]>([]);
  const [proportions, setProportions] = useState('');
  const [lineStyle, setLineStyle] = useState('');
  const [rendering, setRendering] = useState('');
  const [colorRules, setColorRules] = useState<string[]>([]);
  const [compositionRules, setCompositionRules] = useState<string[]>([]);
  const [doNots, setDoNots] = useState<string[]>([]);
  const [customNotes, setCustomNotes] = useState('');
  const [toast, setToast] = useState('');
  const [editingColor, setEditingColor] = useState<number | null>(null);
  const [styleDropdownOpen, setStyleDropdownOpen] = useState(false);

  // Load existing project
  useEffect(() => {
    if (!isEdit) return;
    const stored = localStorage.getItem('art-director-projects');
    if (!stored) return;
    try {
      const projects = JSON.parse(stored) as Project[];
      const p = projects.find((pr) => pr.id === id);
      if (p) {
        setName(p.name);
        setDescription(p.description);
        setGenre(p.genre);
        setStyleName(p.styleName);
        setStyleDescription(p.styleDescription);
        setColorPalette(p.colorPalette.length ? p.colorPalette : colorPalette);
        setMoodTags(p.moodTags);
        setCategories(p.categories.length ? p.categories.map(c => ({ ...c, description: c.description || '' })) : DEFAULT_CATEGORIES);
        if (p.artDirectionGuidelines) {
          setProportions(p.artDirectionGuidelines.proportions || '');
          setLineStyle(p.artDirectionGuidelines.lineStyle || '');
          setRendering(p.artDirectionGuidelines.rendering || '');
          setColorRules(p.artDirectionGuidelines.colorRules || []);
          setCompositionRules(p.artDirectionGuidelines.compositionRules || []);
          setDoNots(p.artDirectionGuidelines.doNots || []);
        }
        setCustomNotes(p.customNotes || '');
      }
    } catch { /* ignore */ }
  }, [id, isEdit]);

  // ── File drop ─────────────────────────────────────────────────────
  const handleFiles = useCallback((files: FileList | null) => {
    if (!files) return;
    const newRefs: LocalRefImage[] = Array.from(files)
      .filter((f) => f.type.startsWith('image/'))
      .map((f) => ({
        id: genId(),
        file: f,
        url: URL.createObjectURL(f),
        category: 'Character',
        description: '',
      }));
    setRefImages((prev) => [...prev, ...newRefs]);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    handleFiles(e.dataTransfer.files);
  }, [handleFiles]);

  const removeRef = (refId: string) => {
    setRefImages((prev) => {
      const img = prev.find((r) => r.id === refId);
      if (img) URL.revokeObjectURL(img.url);
      return prev.filter((r) => r.id !== refId);
    });
  };

  // ── Save ──────────────────────────────────────────────────────────
  const handleSave = () => {
    if (!name.trim()) {
      setToast('Please enter a project name');
      setTimeout(() => setToast(''), 3000);
      return;
    }

    const project: Project = {
      id: isEdit ? id! : `proj-${genId()}`,
      name: name.trim(),
      description: description.trim(),
      genre,
      styleName: styleName.trim(),
      styleDescription: styleDescription.trim(),
      colorPalette,
      moodTags,
      categories,
      artDirectionGuidelines: {
        proportions,
        lineStyle,
        rendering,
        colorRules,
        compositionRules,
        doNots,
      },
      customNotes: customNotes.trim(),
      referenceImages: refImages.map((r) => ({ id: r.id, url: r.url, category: r.category, description: r.description })),
      artworkCount: 0,
      approvedCount: 0,
      pendingCount: 0,
      averageScore: 0,
      createdAt: new Date().toISOString(),
    };

    const stored = localStorage.getItem('art-director-projects');
    let projects: Project[] = [];
    try { projects = stored ? JSON.parse(stored) : []; } catch { /* ignore */ }

    if (isEdit) {
      projects = projects.map((p) => (p.id === id ? { ...project, artworkCount: p.artworkCount, approvedCount: p.approvedCount, pendingCount: p.pendingCount, averageScore: p.averageScore, createdAt: p.createdAt } : p));
    } else {
      projects.push(project);
    }

    localStorage.setItem('art-director-projects', JSON.stringify(projects));
    setToast(isEdit ? 'Project saved!' : 'Project created!');
    setTimeout(() => {
      setToast('');
      navigate(`/projects/${project.id}`);
    }, 1200);
  };

  // ── Section wrapper ───────────────────────────────────────────────
  const Section = ({ title, icon: Icon, subtitle, children, className: extraClass }: { title: string; icon: React.ElementType; subtitle?: string; children: React.ReactNode; className?: string }) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`rounded-2xl p-6 lg:p-8 space-y-5 bg-white/[0.03] border border-white/[0.06] ${extraClass || ''}`}
    >
      <div className="flex items-center gap-3 mb-1">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-accent-cyan/20 to-accent-purple/20 flex items-center justify-center">
          <Icon size={18} className="text-accent-cyan" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-white">{title}</h2>
          {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
        </div>
      </div>
      {children}
    </motion.div>
  );

  // ── Render ────────────────────────────────────────────────────────
  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white">
          {isEdit ? 'Edit Project' : 'New Project'}
        </h1>
        <p className="text-slate-500 mt-1">
          {isEdit ? 'Update your project style rules and settings' : 'Define your art style, upload references, and configure AI review criteria'}
        </p>
      </div>

      {/* ═══ Section 1: Project Info ═══ */}
      <Section title="Project Info" icon={FolderKanban} subtitle="Basic project details" className="relative z-30 overflow-visible">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">Project Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Enchanted Realms"
              className="w-full px-4 py-3 rounded-xl bg-dark-surface/80 border border-dark-border/50 text-white placeholder:text-slate-600
                focus:outline-none focus:border-accent-cyan/50 focus:ring-1 focus:ring-accent-cyan/30 transition-all"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what this project is about..."
              rows={3}
              className="w-full px-4 py-3 rounded-xl bg-dark-surface/80 border border-dark-border/50 text-white placeholder:text-slate-600
                focus:outline-none focus:border-accent-cyan/50 focus:ring-1 focus:ring-accent-cyan/30 transition-all resize-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">Game Genre</label>
            <div className="relative">
              <select
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-dark-surface/80 border border-dark-border/50 text-white appearance-none
                  focus:outline-none focus:border-accent-cyan/50 focus:ring-1 focus:ring-accent-cyan/30 transition-all cursor-pointer"
              >
                <option value="" className="bg-dark-bg">Select genre...</option>
                {GENRES.map((g) => (
                  <option key={g} value={g} className="bg-dark-bg">{g}</option>
                ))}
              </select>
              <ChevronDown size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
            </div>
          </div>
          {/* Art Style */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">Art Style</label>
            <div className="relative" style={{ zIndex: styleDropdownOpen ? 100 : 1 }}>
              <button
                type="button"
                onClick={() => setStyleDropdownOpen(!styleDropdownOpen)}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border transition-all text-left ${
                  styleDropdownOpen
                    ? 'bg-white/[0.04] border-accent-cyan/40 ring-1 ring-accent-cyan/20'
                    : 'bg-dark-surface/80 border-dark-border/50 hover:border-white/15'
                }`}
              >
                {styleName ? (
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <span className="text-base shrink-0">{ART_STYLE_PRESETS.find(p => p.name === styleName)?.icon || '🎨'}</span>
                    <span className="text-sm font-medium text-white truncate">{ART_STYLE_PRESETS.find(p => p.name === styleName)?.label || styleName}</span>
                    <div className="flex gap-0.5 ml-auto shrink-0">
                      {colorPalette.slice(0, 5).map((c, i) => (
                        <div key={i} className="w-3.5 h-3.5 rounded-full border border-white/10" style={{ backgroundColor: c }} />
                      ))}
                    </div>
                  </div>
                ) : (
                  <span className="text-slate-500 text-sm">Chọn art style...</span>
                )}
                <motion.div animate={{ rotate: styleDropdownOpen ? 180 : 0 }} transition={{ duration: 0.2 }} className="ml-2 shrink-0">
                  <ChevronDown size={16} className="text-slate-400" />
                </motion.div>
              </button>

              <AnimatePresence>
                {styleDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -4, scaleY: 0.97 }}
                    animate={{ opacity: 1, y: 0, scaleY: 1 }}
                    exit={{ opacity: 0, y: -4, scaleY: 0.97 }}
                    transition={{ duration: 0.15 }}
                    style={{ transformOrigin: 'top' }}
                    className="absolute z-[100] left-0 right-0 mt-1.5 rounded-xl border border-white/10 bg-[#111118] backdrop-blur-xl shadow-2xl shadow-black/50 overflow-hidden max-h-[380px] overflow-y-auto"
                  >
                    {/* Custom */}
                    <button
                      type="button"
                      onClick={() => { setStyleName(''); setStyleDescription(''); setColorPalette(['#06b6d4', '#8b5cf6', '#ec4899', '#22d3ee', '#f43f5e', '#fbbf24']); setMoodTags([]); setCustomNotes(''); setProportions(''); setLineStyle(''); setRendering(''); setColorRules([]); setCompositionRules([]); setDoNots([]); setStyleDropdownOpen(false); }}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left hover:bg-white/[0.04] transition-colors border-b border-white/[0.04]"
                    >
                      <span className="text-sm w-6 text-center">✏️</span>
                      <span className="text-sm text-slate-400">Custom / Tự định nghĩa</span>
                    </button>

                    {/* Trending label */}
                    <div className="px-3.5 py-1.5 text-[10px] font-semibold text-cyan-500/70 uppercase tracking-widest bg-cyan-500/[0.03]">Trending</div>

                    {ART_STYLE_PRESETS.map((preset, idx) => {
                      const isActive = styleName === preset.name;
                      const showDivider = idx === 6 || idx === 10;
                      return (
                        <div key={preset.name}>
                          {idx === 6 && <div className="px-3.5 py-1.5 text-[10px] font-semibold text-slate-600 uppercase tracking-widest bg-white/[0.01]">Popular</div>}
                          {idx === 10 && <div className="px-3.5 py-1.5 text-[10px] font-semibold text-slate-600 uppercase tracking-widest bg-white/[0.01]">Niche</div>}
                          <button
                            type="button"
                            onClick={() => {
                              setStyleName(preset.name); setStyleDescription(preset.description); setColorPalette(preset.palette); setMoodTags(preset.moods); setCustomNotes(preset.instructions);
                              const g = PRESET_GUIDELINES[preset.name];
                              if (g) { setProportions(g.proportions); setLineStyle(g.lineStyle); setRendering(g.rendering); setColorRules(g.colorRules); setCompositionRules(g.compositionRules); setDoNots(g.doNots); }
                              setStyleDropdownOpen(false);
                            }}
                            className={`w-full flex items-center gap-2.5 px-3.5 py-2 text-left transition-colors ${
                              isActive ? 'bg-cyan-500/[0.08] border-l-2 border-l-cyan-400' : 'hover:bg-white/[0.03] border-l-2 border-l-transparent'
                            }`}
                          >
                            <span className="text-sm w-6 text-center shrink-0">{preset.icon}</span>
                            <span className={`text-sm flex-1 truncate ${isActive ? 'text-cyan-300 font-medium' : 'text-slate-300'}`}>{preset.label}</span>
                            <div className="flex gap-0.5 shrink-0">
                              {preset.palette.slice(0, 4).map((c, i) => (
                                <div key={i} className="w-2.5 h-2.5 rounded-full border border-white/10" style={{ backgroundColor: c }} />
                              ))}
                            </div>
                            {isActive && <Check size={12} className="text-cyan-400 shrink-0 ml-1" />}
                          </button>
                        </div>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>

              {styleDropdownOpen && <div className="fixed inset-0 z-[90]" onClick={() => setStyleDropdownOpen(false)} />}
            </div>

            {/* Selected style summary */}
            {styleName && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="mt-2.5 p-3 rounded-lg bg-white/[0.02] border border-white/[0.05]"
              >
                <div className="flex items-start gap-2">
                  <div className="flex gap-0.5 mt-0.5 shrink-0">
                    {colorPalette.map((c, i) => (
                      <div key={i} className="w-4 h-4 rounded border border-white/10 cursor-pointer hover:scale-125 transition-transform" style={{ backgroundColor: c }} onClick={() => setEditingColor(editingColor === i ? null : i)} title={`Click to edit: ${c}`} />
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1 ml-2">
                    {moodTags.map((m) => (
                      <span key={m} className="text-[10px] px-1.5 py-0.5 rounded bg-accent-pink/10 text-accent-pink/70">{m}</span>
                    ))}
                  </div>
                </div>
                {editingColor !== null && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-2 mt-2 pt-2 border-t border-white/[0.04]">
                    <input type="color" value={colorPalette[editingColor]} onChange={(e) => setColorPalette((prev) => prev.map((c, ci) => ci === editingColor ? e.target.value : c))} className="w-8 h-8 rounded cursor-pointer" />
                    <input type="text" value={colorPalette[editingColor]} onChange={(e) => setColorPalette((prev) => prev.map((c, ci) => ci === editingColor ? e.target.value : c))} className="w-24 px-2 py-1 rounded-lg bg-dark-surface text-white text-xs font-mono border border-dark-border/50 focus:outline-none focus:border-accent-cyan/50" />
                    <button onClick={() => setEditingColor(null)} className="text-xs text-slate-500 hover:text-white ml-auto">Done</button>
                  </motion.div>
                )}
                <p className="text-xs text-slate-500 mt-2 line-clamp-2">{styleDescription}</p>
              </motion.div>
            )}
          </div>
        </div>
      </Section>

      {/* ═══ Section 2: Reference Images ═══ */}
      <Section title="Reference Images" icon={ImageIcon} subtitle="Upload style references for AI to analyze">
        <div className="space-y-4">
          {/* Drop zone */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-dark-border/50 hover:border-accent-cyan/40 rounded-2xl p-8 text-center cursor-pointer
              transition-all duration-300 hover:bg-accent-cyan/5 group"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => handleFiles(e.target.files)}
            />
            <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-accent-cyan/10 to-accent-purple/10 flex items-center justify-center mb-3
              group-hover:from-accent-cyan/20 group-hover:to-accent-purple/20 transition-all">
              <Upload size={24} className="text-accent-cyan" />
            </div>
            <p className="text-sm text-slate-400 group-hover:text-slate-300 transition-colors">
              Drop reference images here or <span className="text-accent-cyan">browse</span>
            </p>
            <p className="text-xs text-slate-600 mt-1">PNG, JPG, WEBP - multiple files supported</p>
          </div>

          {/* Uploaded refs grid */}
          {refImages.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {refImages.map((ref) => (
                <motion.div
                  key={ref.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="rounded-xl bg-dark-surface/60 border border-dark-border/30 overflow-hidden group"
                >
                  <div className="relative aspect-[4/3] overflow-hidden">
                    <img src={ref.url} alt="" className="w-full h-full object-cover" />
                    <button
                      onClick={() => removeRef(ref.id)}
                      className="absolute top-2 right-2 w-7 h-7 rounded-lg bg-red-500/80 backdrop-blur flex items-center justify-center
                        opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500"
                    >
                      <X size={14} className="text-white" />
                    </button>
                  </div>
                  <div className="p-3 space-y-2">
                    <input
                      type="text"
                      value={ref.description}
                      onChange={(e) => setRefImages((prev) => prev.map((r) => r.id === ref.id ? { ...r, description: e.target.value } : r))}
                      placeholder="Describe this reference..."
                      className="w-full px-2.5 py-1.5 rounded-lg bg-dark-bg/50 border border-dark-border/30 text-sm text-white placeholder:text-slate-600
                        focus:outline-none focus:border-accent-cyan/40 transition-all"
                    />
                    <select
                      value={ref.category}
                      onChange={(e) => setRefImages((prev) => prev.map((r) => r.id === ref.id ? { ...r, category: e.target.value } : r))}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-dark-bg/50 border border-dark-border/30 text-sm text-slate-300 appearance-none
                        focus:outline-none focus:border-accent-cyan/40 transition-all cursor-pointer"
                    >
                      {CATEGORY_OPTIONS.map((c) => (
                        <option key={c} value={c} className="bg-dark-bg">{c}</option>
                      ))}
                    </select>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </Section>

      {/* ═══ Section 4: Asset Categories ═══ */}
      <Section title="Asset Categories" icon={FolderKanban} subtitle="Organize artwork into categories">
        <div className="space-y-3">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="flex items-center gap-3 px-4 py-3 rounded-xl bg-dark-surface/50 border border-dark-border/30"
            >
              <div className="w-2 h-2 rounded-full bg-accent-cyan" />
              <span className="text-sm font-medium text-white flex-1">{cat.name}</span>
              {cat.description && (
                <span className="text-xs text-slate-500 hidden sm:block">{cat.description}</span>
              )}
              <button
                onClick={() => setCategories((prev) => prev.filter((c) => c.id !== cat.id))}
                className="p-1 rounded-lg hover:bg-red-500/10 text-slate-600 hover:text-red-400 transition-all"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}

          {/* Add category */}
          <div className="flex flex-col sm:flex-row gap-2 pt-2">
            <input
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="Category name"
              className="flex-1 px-4 py-2.5 rounded-xl bg-dark-surface/80 border border-dark-border/50 text-white text-sm placeholder:text-slate-600
                focus:outline-none focus:border-accent-cyan/50 transition-all"
            />
            <input
              type="text"
              value={newCategoryDesc}
              onChange={(e) => setNewCategoryDesc(e.target.value)}
              placeholder="Description (optional)"
              className="flex-1 px-4 py-2.5 rounded-xl bg-dark-surface/80 border border-dark-border/50 text-white text-sm placeholder:text-slate-600
                focus:outline-none focus:border-accent-cyan/50 transition-all"
            />
            <button
              onClick={() => {
                if (!newCategoryName.trim()) return;
                setCategories((prev) => [...prev, { id: genId(), name: newCategoryName.trim(), description: newCategoryDesc.trim() || '' }]);
                setNewCategoryName('');
                setNewCategoryDesc('');
              }}
              className="px-4 py-2.5 rounded-xl bg-accent-cyan/10 text-accent-cyan border border-accent-cyan/20 text-sm font-medium
                hover:bg-accent-cyan/20 transition-all shrink-0"
            >
              <Plus size={16} />
            </button>
          </div>
        </div>
      </Section>

      {/* ═══ Section 5: Art Direction Guidelines ═══ */}
      <Section title="Art Direction Guidelines" icon={Sliders} subtitle="Define visual rules that AI will check against every artwork">
        <div className="space-y-6">

          {/* Proportions */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Proportions / Tỷ lệ</label>
            <div className="flex flex-wrap gap-2">
              {[
                { value: '1:2 Chibi', label: '1:2 Chibi', desc: 'Super-deformed, big head' },
                { value: '1:4 Cartoon', label: '1:4 Cartoon', desc: 'Casual mobile, Playrix' },
                { value: '1:5 Stylized', label: '1:5 Stylized', desc: 'Genshin, Zelda' },
                { value: '1:6 Semi-Real', label: '1:6 Semi-Real', desc: 'Arcane, Fortnite' },
                { value: '1:7.5 Realistic', label: '1:7.5 Realistic', desc: 'AAA, realistic' },
                { value: '1:8 Heroic', label: '1:8 Heroic', desc: 'Superhero, exaggerated' },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setProportions(proportions === opt.value ? '' : opt.value)}
                  className={`px-3 py-2 rounded-xl text-xs font-medium transition-all border ${
                    proportions === opt.value
                      ? 'bg-accent-cyan/15 text-accent-cyan border-accent-cyan/30'
                      : 'bg-dark-surface/40 text-slate-500 border-dark-border/30 hover:text-slate-300 hover:border-white/10'
                  }`}
                  title={opt.desc}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {proportions && (
              <p className="text-[11px] text-slate-500 mt-1.5">
                AI sẽ kiểm tra tỷ lệ head-to-body của character theo chuẩn <span className="text-accent-cyan">{proportions}</span>
              </p>
            )}
          </div>

          {/* Line Style */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Line Style / Đường nét</label>
            <div className="flex flex-wrap gap-2">
              {[
                'Bold outline', 'Thin outline', 'No outline', 'Sketch / Loose',
                'Clean vector', 'Varied weight', 'Pixel-perfect',
              ].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setLineStyle(lineStyle === opt ? '' : opt)}
                  className={`px-3 py-2 rounded-xl text-xs font-medium transition-all border ${
                    lineStyle === opt
                      ? 'bg-accent-purple/15 text-accent-purple border-accent-purple/30'
                      : 'bg-dark-surface/40 text-slate-500 border-dark-border/30 hover:text-slate-300 hover:border-white/10'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          {/* Rendering */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Rendering / Cách tô</label>
            <div className="flex flex-wrap gap-2">
              {[
                'Flat / Cel-shaded', 'Soft gradient', 'Painterly / Brushwork',
                'Realistic PBR', '3D Rendered look', 'Pixel art', 'Watercolor',
              ].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setRendering(rendering === opt ? '' : opt)}
                  className={`px-3 py-2 rounded-xl text-xs font-medium transition-all border ${
                    rendering === opt
                      ? 'bg-accent-pink/15 text-accent-pink border-accent-pink/30'
                      : 'bg-dark-surface/40 text-slate-500 border-dark-border/30 hover:text-slate-300 hover:border-white/10'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          {/* Color Rules */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Color Rules / Quy tắc màu sắc</label>
            <div className="flex flex-wrap gap-2">
              {[
                'Strict palette only', 'Warm undertones', 'Cool undertones',
                'High saturation', 'Low saturation / Muted', 'No neon colors',
                'Monochrome accent', 'Complementary contrast', 'Analogous harmony',
                'Max 3 hue families',
              ].map((rule) => (
                <button
                  key={rule}
                  type="button"
                  onClick={() => setColorRules((prev) => prev.includes(rule) ? prev.filter((r) => r !== rule) : [...prev, rule])}
                  className={`px-3 py-2 rounded-xl text-xs font-medium transition-all border ${
                    colorRules.includes(rule)
                      ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                      : 'bg-dark-surface/40 text-slate-500 border-dark-border/30 hover:text-slate-300 hover:border-white/10'
                  }`}
                >
                  {rule}
                </button>
              ))}
            </div>
          </div>

          {/* Composition Rules */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Composition / Bố cục</label>
            <div className="flex flex-wrap gap-2">
              {[
                'Clear focal point', 'Rule of thirds', 'Strong silhouette',
                'Readable at thumbnail', 'Balanced negative space',
                'Depth / Foreground-background', 'Center composition', 'Dynamic diagonal',
              ].map((rule) => (
                <button
                  key={rule}
                  type="button"
                  onClick={() => setCompositionRules((prev) => prev.includes(rule) ? prev.filter((r) => r !== rule) : [...prev, rule])}
                  className={`px-3 py-2 rounded-xl text-xs font-medium transition-all border ${
                    compositionRules.includes(rule)
                      ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                      : 'bg-dark-surface/40 text-slate-500 border-dark-border/30 hover:text-slate-300 hover:border-white/10'
                  }`}
                >
                  {rule}
                </button>
              ))}
            </div>
          </div>

          {/* Do NOT */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              <span className="text-red-400">✕</span> Do NOT / Không được làm
            </label>
            <div className="flex flex-wrap gap-2">
              {[
                'No airbrush blending', 'No photo-bash', 'No gradient mesh',
                'No pure black outlines', 'No pillow shading', 'No tangent lines',
                'No over-detail', 'No default brushes', 'No symmetry tool',
                'No AI-generated elements',
              ].map((rule) => (
                <button
                  key={rule}
                  type="button"
                  onClick={() => setDoNots((prev) => prev.includes(rule) ? prev.filter((r) => r !== rule) : [...prev, rule])}
                  className={`px-3 py-2 rounded-xl text-xs font-medium transition-all border ${
                    doNots.includes(rule)
                      ? 'bg-red-500/15 text-red-400 border-red-500/30'
                      : 'bg-dark-surface/40 text-slate-500 border-dark-border/30 hover:text-slate-300 hover:border-white/10'
                  }`}
                >
                  {rule}
                </button>
              ))}
            </div>
          </div>

          {/* Custom Notes */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">Additional Notes / Ghi chú thêm</label>
            <textarea
              value={customNotes}
              onChange={(e) => setCustomNotes(e.target.value)}
              placeholder="Thêm hướng dẫn cụ thể cho dự án này... VD: Skin tone dùng warm palette #F5C5A3. Tất cả character phải có rim light màu cyan. Background dùng atmospheric perspective..."
              rows={4}
              className="w-full px-4 py-3 rounded-xl bg-dark-surface/80 border border-dark-border/50 text-white placeholder:text-slate-600
                focus:outline-none focus:border-accent-cyan/50 focus:ring-1 focus:ring-accent-cyan/30 transition-all resize-none text-sm"
            />
            <p className="text-xs text-slate-600 mt-1.5">AI sẽ đọc tất cả guidelines phía trên + ghi chú này khi review artwork.</p>
          </div>

          {/* Summary of selected rules */}
          {(proportions || lineStyle || rendering || colorRules.length > 0 || compositionRules.length > 0 || doNots.length > 0) && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="p-4 rounded-xl bg-accent-cyan/[0.03] border border-accent-cyan/10"
            >
              <p className="text-xs font-medium text-accent-cyan mb-2">Selected Guidelines Summary</p>
              <div className="flex flex-wrap gap-1.5">
                {proportions && <span className="text-[10px] px-2 py-0.5 rounded-full bg-accent-cyan/10 text-accent-cyan border border-accent-cyan/20">{proportions}</span>}
                {lineStyle && <span className="text-[10px] px-2 py-0.5 rounded-full bg-accent-purple/10 text-accent-purple border border-accent-purple/20">{lineStyle}</span>}
                {rendering && <span className="text-[10px] px-2 py-0.5 rounded-full bg-accent-pink/10 text-accent-pink border border-accent-pink/20">{rendering}</span>}
                {colorRules.map((r) => <span key={r} className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20">{r}</span>)}
                {compositionRules.map((r) => <span key={r} className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">{r}</span>)}
                {doNots.map((r) => <span key={r} className="text-[10px] px-2 py-0.5 rounded-full bg-red-500/10 text-red-400 border border-red-500/20">{r}</span>)}
              </div>
            </motion.div>
          )}
        </div>
      </Section>

      {/* ═══ Section 6: Save ═══ */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between gap-4 pt-4"
      >
        <button
          onClick={() => navigate('/projects')}
          className="px-5 py-3 rounded-xl text-sm text-slate-400 hover:text-slate-200 hover:bg-dark-surface transition-all"
        >
          Cancel
        </button>
        <button
          onClick={handleSave}
          className="inline-flex items-center gap-2 px-8 py-3 rounded-xl text-sm font-semibold text-white
            bg-gradient-to-r from-accent-cyan via-accent-purple to-accent-pink
            hover:shadow-lg hover:shadow-accent-purple/25 transition-all duration-300
            hover:scale-[1.03] active:scale-[0.98]"
        >
          <Save size={16} />
          {isEdit ? 'Save Changes' : 'Create Project'}
        </button>
      </motion.div>

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 50, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: 50, x: '-50%' }}
            className="fixed bottom-8 left-1/2 z-50 px-6 py-3 rounded-xl glass-strong border border-accent-cyan/30
              text-sm font-medium text-white shadow-2xl shadow-accent-cyan/20"
          >
            <div className="flex items-center gap-2">
              <Sparkles size={16} className="text-accent-cyan" />
              {toast}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
