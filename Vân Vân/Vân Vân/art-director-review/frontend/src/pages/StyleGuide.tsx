import { useState, useCallback, useRef } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BookOpen,
  Upload,
  Plus,
  X,
  Trash2,
  Image as ImageIcon,
  Layers,
  Swords,
  TreePine,
  Joystick,
  Sparkles,
  Brush,
  Box,
  Monitor,
  Shapes,
  Search,
} from 'lucide-react';

// ---- Types ----
interface StyleImage {
  id: string;
  url: string;
  category: string;
  description?: string;
  fileName?: string;
}

// ---- Constants ----
const defaultCategories = [
  'All',
  'Character',
  'Environment',
  'Prop',
  'Weapon',
  'UI',
  'VFX',
  'Concept Art',
  'Texture',
];

const categoryIcons: Record<string, React.ReactNode> = {
  All: <Layers size={14} />,
  Character: <Joystick size={14} />,
  Environment: <TreePine size={14} />,
  Prop: <Box size={14} />,
  Weapon: <Swords size={14} />,
  UI: <Monitor size={14} />,
  VFX: <Sparkles size={14} />,
  'Concept Art': <Brush size={14} />,
  Texture: <Shapes size={14} />,
};

// ---- Demo Data ----
function buildDemoImages(): StyleImage[] {
  return [
    // Character (3)
    {
      id: 'demo-char-1',
      url: 'https://picsum.photos/seed/char1/600/400',
      category: 'Character',
      description: 'Hero proportions reference - athletic build, stylized anatomy with exaggerated shoulders',
    },
    {
      id: 'demo-char-2',
      url: 'https://picsum.photos/seed/char2/600/400',
      category: 'Character',
      description: 'Facial expression sheet - semi-realistic style with cel-shading undertones',
    },
    {
      id: 'demo-char-3',
      url: 'https://picsum.photos/seed/char3/600/400',
      category: 'Character',
      description: 'Armor design language - layered plates with organic vine motifs and glowing runes',
    },
    // Environment (3)
    {
      id: 'demo-env-1',
      url: 'https://picsum.photos/seed/env1/600/400',
      category: 'Environment',
      description: 'Enchanted forest color key - bioluminescent flora with volumetric fog',
    },
    {
      id: 'demo-env-2',
      url: 'https://picsum.photos/seed/env2/600/400',
      category: 'Environment',
      description: 'Ancient ruins architecture - weathered stone with organic overgrowth patterns',
    },
    {
      id: 'demo-env-3',
      url: 'https://picsum.photos/seed/env3/600/400',
      category: 'Environment',
      description: 'Sky and atmosphere reference - dramatic cloud formations with warm-to-cool gradient',
    },
    // UI (2)
    {
      id: 'demo-ui-1',
      url: 'https://picsum.photos/seed/ui1/600/400',
      category: 'UI',
      description: 'HUD frame design - vine-wrapped borders with gemstone status indicators',
    },
    {
      id: 'demo-ui-2',
      url: 'https://picsum.photos/seed/ui2/600/400',
      category: 'UI',
      description: 'Menu layout reference - translucent panels with particle background effects',
    },
  ];
}

// ---- Component ----
export default function StyleGuide() {
  const [categories, setCategories] = useState<string[]>(defaultCategories);
  const [activeCategory, setActiveCategory] = useState('All');
  const [images, setImages] = useState<StyleImage[]>(buildDemoImages);
  const [zoomedImage, setZoomedImage] = useState<StyleImage | null>(null);
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const newCatInputRef = useRef<HTMLInputElement>(null);

  // ---- Category management ----
  const handleAddCategory = () => {
    const name = newCategoryName.trim();
    if (!name || categories.includes(name)) return;
    setCategories((prev) => [...prev.slice(0, -0), name, ...prev.slice(prev.length)]);
    // Insert before the end so "All" stays first
    setCategories((prev) => {
      const withoutAll = prev.filter((c) => c !== 'All' && c !== name);
      return ['All', ...withoutAll, name];
    });
    setNewCategoryName('');
    setShowAddCategory(false);
    setActiveCategory(name);
  };

  // ---- Upload per category ----
  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      const target = activeCategory === 'All' ? 'Concept Art' : activeCategory;
      const newImages: StyleImage[] = acceptedFiles.map((file) => ({
        id: `upload-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        url: URL.createObjectURL(file),
        category: target,
        fileName: file.name,
        description: file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' '),
      }));
      setImages((prev) => [...prev, ...newImages]);
    },
    [activeCategory]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.bmp', '.tiff'] },
    multiple: true,
  });

  // ---- Delete ----
  const deleteImage = (id: string) => {
    setImages((prev) => {
      const img = prev.find((i) => i.id === id);
      if (img && img.url.startsWith('blob:')) URL.revokeObjectURL(img.url);
      return prev.filter((i) => i.id !== id);
    });
  };

  // ---- Filtering & grouping ----
  const filtered = activeCategory === 'All' ? images : images.filter((img) => img.category === activeCategory);

  const grouped = filtered.reduce<Record<string, StyleImage[]>>((acc, img) => {
    (acc[img.category] = acc[img.category] || []).push(img);
    return acc;
  }, {});

  // Sorted category keys matching tab order
  const sortedGroups = Object.keys(grouped).sort((a, b) => {
    const ai = categories.indexOf(a);
    const bi = categories.indexOf(b);
    return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
  });

  return (
    <>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* ===== Header ===== */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div>
            <h1 className="text-3xl font-bold text-white flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-accent-cyan/20 to-accent-purple/20 flex items-center justify-center border border-accent-purple/20">
                <BookOpen size={22} className="text-accent-purple" />
              </div>
              Style Guide
            </h1>
            <p className="text-slate-500 mt-1">Reference images and art direction guidelines</p>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ImageIcon size={14} />
            {images.length} total reference{images.length !== 1 ? 's' : ''}
          </div>
        </motion.div>

        {/* ===== Category Tabs ===== */}
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="flex flex-wrap items-center gap-2"
        >
          {categories.map((cat) => {
            const isActive = activeCategory === cat;
            const count = cat === 'All' ? images.length : images.filter((i) => i.category === cat).length;
            return (
              <motion.button
                key={cat}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setActiveCategory(cat)}
                className={`relative px-4 py-2 rounded-xl text-sm font-medium transition-all duration-300 flex items-center gap-1.5
                  ${
                    isActive
                      ? 'text-white border border-accent-purple/40'
                      : 'text-slate-400 border border-dark-border hover:text-slate-200 hover:border-dark-border/80'
                  }`}
                style={
                  isActive
                    ? {
                        background: 'linear-gradient(135deg, rgba(139,92,246,0.15) 0%, rgba(6,182,212,0.08) 100%)',
                        boxShadow: '0 0 20px rgba(139,92,246,0.1)',
                      }
                    : {
                        background: 'rgba(18,18,26,0.6)',
                      }
                }
              >
                {categoryIcons[cat] || <Shapes size={14} />}
                {cat}
                {count > 0 && (
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                      isActive ? 'bg-accent-purple/20 text-accent-purple' : 'bg-dark-border/60 text-slate-500'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </motion.button>
            );
          })}

          {/* Add Category button */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              setShowAddCategory(true);
              setTimeout(() => newCatInputRef.current?.focus(), 100);
            }}
            className="px-3 py-2 rounded-xl text-sm font-medium text-accent-cyan border border-dashed border-accent-cyan/30 hover:border-accent-cyan/60 hover:bg-accent-cyan/5 transition-all duration-200 flex items-center gap-1.5"
          >
            <Plus size={14} />
            Add Category
          </motion.button>
        </motion.div>

        {/* ===== Upload Zone (per selected category) ===== */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <div
            {...getRootProps()}
            className={`relative rounded-xl border-2 border-dashed cursor-pointer transition-all duration-300 p-8 text-center
              ${
                isDragActive
                  ? 'border-accent-purple bg-accent-purple/5'
                  : 'border-dark-border/60 hover:border-accent-cyan/40 hover:bg-dark-card/30'
              }`}
            style={{
              background: isDragActive
                ? 'linear-gradient(135deg, rgba(139,92,246,0.06) 0%, rgba(6,182,212,0.04) 100%)'
                : undefined,
              boxShadow: isDragActive ? '0 0 40px rgba(139,92,246,0.08)' : undefined,
            }}
          >
            <input {...getInputProps()} />
            <motion.div
              animate={isDragActive ? { scale: 1.04, y: -3 } : { scale: 1, y: 0 }}
              className="flex flex-col items-center gap-3"
            >
              <div
                className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all duration-300 ${
                  isDragActive ? 'bg-accent-purple/15' : 'bg-dark-surface border border-dark-border/40'
                }`}
              >
                <Upload
                  size={24}
                  className={isDragActive ? 'text-accent-purple' : 'text-slate-500'}
                />
              </div>
              <div>
                <p className="text-slate-300 font-medium">
                  {isDragActive
                    ? 'Drop images here'
                    : `Drag & drop reference images for "${activeCategory === 'All' ? 'Concept Art' : activeCategory}"`}
                </p>
                <p className="text-slate-500 text-sm mt-1">
                  Upload multiple images at once (PNG, JPG, WebP, GIF)
                </p>
              </div>
            </motion.div>

            {isDragActive && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="absolute inset-0 rounded-xl pointer-events-none"
                style={{
                  background: 'radial-gradient(circle at center, rgba(139,92,246,0.06) 0%, transparent 70%)',
                }}
              />
            )}
          </div>
        </motion.div>

        {/* ===== Image Grid by Category ===== */}
        {sortedGroups.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-xl p-16 text-center border border-dark-border/40"
            style={{
              background: 'linear-gradient(135deg, rgba(18,18,26,0.5) 0%, rgba(10,10,15,0.6) 100%)',
              backdropFilter: 'blur(12px)',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.02)',
            }}
          >
            <div className="w-16 h-16 rounded-2xl bg-dark-surface flex items-center justify-center mx-auto mb-4 border border-dark-border/30">
              <BookOpen size={28} className="text-slate-600" />
            </div>
            <h3 className="text-lg font-semibold text-slate-300">No references yet</h3>
            <p className="text-slate-500 mt-2 max-w-md mx-auto">
              Upload style guide images to get started. Drag and drop images above or click the upload area.
            </p>
          </motion.div>
        ) : (
          sortedGroups.map((cat, groupIdx) => {
            const imgs = grouped[cat];
            return (
              <motion.div
                key={cat}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.08 + groupIdx * 0.05 }}
                className="space-y-4"
              >
                {/* Section header */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-1 h-6 rounded-full bg-gradient-to-b from-accent-cyan to-accent-purple" />
                    <div className="flex items-center gap-2">
                      <span className="text-slate-400">
                        {categoryIcons[cat] || <Shapes size={16} />}
                      </span>
                      <h2 className="text-lg font-semibold text-white">{cat}</h2>
                    </div>
                    <span className="text-xs text-slate-500 bg-dark-surface/80 px-2 py-0.5 rounded-full border border-dark-border/40">
                      {imgs.length} image{imgs.length !== 1 ? 's' : ''}
                    </span>
                  </div>
                </div>

                {/* 4-column grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {imgs.map((img, i) => (
                    <motion.div
                      key={img.id}
                      initial={{ opacity: 0, scale: 0.93 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: i * 0.04, duration: 0.3 }}
                      whileHover={{ y: -4 }}
                      className="group relative rounded-xl overflow-hidden border border-dark-border/40 hover:border-accent-cyan/25 transition-all duration-300"
                      style={{
                        background: 'linear-gradient(135deg, rgba(18,18,26,0.6) 0%, rgba(10,10,15,0.7) 100%)',
                        backdropFilter: 'blur(8px)',
                        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.02)',
                      }}
                    >
                      {/* Image */}
                      <div
                        className="relative aspect-square bg-dark-bg overflow-hidden cursor-pointer"
                        onClick={() => setZoomedImage(img)}
                      >
                        <img
                          src={img.url}
                          alt={img.description || `${cat} reference`}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          loading="lazy"
                        />

                        {/* Hover description overlay */}
                        <div className="absolute inset-0 bg-gradient-to-t from-dark-bg/95 via-dark-bg/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-4">
                          <p className="text-sm text-slate-200 leading-relaxed line-clamp-3">
                            {img.description}
                          </p>
                        </div>

                        {/* Gradient glow on hover */}
                        <div
                          className="absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                          style={{
                            background:
                              'linear-gradient(135deg, rgba(6,182,212,0.06) 0%, transparent 50%, rgba(139,92,246,0.06) 100%)',
                          }}
                        />

                        {/* Search icon on hover */}
                        <div className="absolute top-3 left-3 w-8 h-8 rounded-lg bg-dark-bg/70 backdrop-blur-sm border border-dark-border/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                          <Search size={14} className="text-slate-300" />
                        </div>
                      </div>

                      {/* Footer */}
                      <div className="p-3 flex items-center justify-between gap-2">
                        <p className="text-xs text-slate-500 truncate flex-1">
                          {img.description || img.fileName || 'Reference image'}
                        </p>

                        {/* Delete button */}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteImage(img.id);
                          }}
                          className="flex-shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-slate-600 hover:text-red-400 hover:bg-red-500/10 transition-all duration-200 opacity-0 group-hover:opacity-100"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            );
          })
        )}
      </div>

      {/* ===== Add Category Modal ===== */}
      <AnimatePresence>
        {showAddCategory && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-6"
            onClick={() => setShowAddCategory(false)}
          >
            <div className="absolute inset-0 bg-dark-bg/80 backdrop-blur-md" />
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
              className="relative z-10 w-full max-w-md rounded-2xl border border-dark-border/60 p-6"
              style={{
                background: 'linear-gradient(135deg, rgba(18,18,26,0.95) 0%, rgba(10,10,15,0.98) 100%)',
                backdropFilter: 'blur(20px)',
                boxShadow:
                  '0 0 60px rgba(6,182,212,0.06), 0 0 120px rgba(139,92,246,0.04), 0 25px 50px rgba(0,0,0,0.5)',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                  <Plus size={18} className="text-accent-cyan" />
                  Add Category
                </h3>
                <button
                  onClick={() => setShowAddCategory(false)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-300 hover:bg-dark-surface transition-all"
                >
                  <X size={16} />
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAddCategory();
                }}
                className="space-y-4"
              >
                <div>
                  <label className="block text-sm text-slate-400 mb-2">Category Name</label>
                  <input
                    ref={newCatInputRef}
                    type="text"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="e.g., Animation, Lighting, Matte Painting..."
                    className="w-full px-4 py-3 rounded-xl bg-dark-bg border border-dark-border/60 text-slate-200 placeholder-slate-600 focus:outline-none focus:border-accent-purple/50 focus:ring-1 focus:ring-accent-purple/20 transition-all duration-200 text-sm"
                  />
                </div>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setShowAddCategory(false)}
                    className="flex-1 px-4 py-2.5 rounded-xl text-sm font-medium text-slate-400 border border-dark-border hover:text-slate-200 hover:border-dark-border/80 transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!newCategoryName.trim()}
                    className="flex-1 px-4 py-2.5 rounded-xl text-sm font-medium text-white disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                    style={{
                      background: newCategoryName.trim()
                        ? 'linear-gradient(135deg, #06b6d4, #8b5cf6)'
                        : undefined,
                      backgroundColor: newCategoryName.trim() ? undefined : 'rgba(30,30,46,0.6)',
                    }}
                  >
                    Create Category
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===== Zoom Modal ===== */}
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
            <div className="absolute inset-0 bg-dark-bg/92 backdrop-blur-lg" />

            <motion.div
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.85, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
              className="relative z-10 max-w-5xl max-h-[90vh] w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className="rounded-2xl overflow-hidden border border-dark-border/50"
                style={{
                  boxShadow:
                    '0 0 80px rgba(6,182,212,0.08), 0 0 160px rgba(139,92,246,0.04), 0 30px 60px rgba(0,0,0,0.5)',
                }}
              >
                <img
                  src={zoomedImage.url}
                  alt={zoomedImage.description || 'Reference image'}
                  className="w-full max-h-[78vh] object-contain bg-dark-bg"
                />
                {zoomedImage.description && (
                  <div
                    className="border-t border-dark-border/40 px-6 py-4"
                    style={{
                      background: 'linear-gradient(135deg, rgba(18,18,26,0.9) 0%, rgba(10,10,15,0.95) 100%)',
                      backdropFilter: 'blur(12px)',
                    }}
                  >
                    <p className="text-sm text-slate-300 leading-relaxed">{zoomedImage.description}</p>
                    <p className="text-xs text-slate-600 mt-1">{zoomedImage.category}</p>
                  </div>
                )}
              </div>

              <button
                onClick={() => setZoomedImage(null)}
                className="absolute -top-3 -right-3 w-10 h-10 rounded-full border border-dark-border flex items-center justify-center hover:bg-red-500/20 hover:border-red-500/40 transition-all duration-200"
                style={{
                  background: 'linear-gradient(135deg, rgba(18,18,26,0.95) 0%, rgba(10,10,15,1) 100%)',
                  boxShadow: '0 4px 20px rgba(0,0,0,0.4)',
                }}
              >
                <X size={18} className="text-slate-300" />
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
