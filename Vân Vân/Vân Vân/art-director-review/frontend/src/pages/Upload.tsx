import { useState, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Sparkles, FolderOpen, Eye, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import UploadZone from '../components/UploadZone';
import StyleGuidePanel from '../components/StyleGuidePanel';
import { addArtwork, loadArtworks, saveArtworks, GalleryArtwork } from './Gallery';
import { Project } from '../api/endpoints';
import { requestReview as requestReviewApi, ReviewRequest } from '../api/reviewApi';

// Load projects from localStorage
function loadProjects(): Project[] {
  try {
    const data = localStorage.getItem('art_director_projects');
    return data ? JSON.parse(data) : [];
  } catch { return []; }
}

const DEFAULT_CATEGORIES = ['Character', 'Environment', 'Prop', 'Weapon', 'UI', 'VFX', 'Icon', 'Concept Art', 'Texture'];

export default function Upload() {
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Character');
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [requestReview, setRequestReview] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const [projects, setProjects] = useState<Project[]>([]);

  useEffect(() => {
    setProjects(loadProjects());
  }, []);

  const selectedProject = projects.find((p) => p.id === selectedProjectId);
  const categories = selectedProject?.categories?.map((c) => c.name) || DEFAULT_CATEGORIES;

  // Style guide refs from selected project
  const styleGuideRefs = selectedProject?.referenceImages
    ?.filter((r) => r.category === category)
    ?.map((r) => ({ id: r.id, url: r.url, description: r.description })) || [];

  const handleFileDrop = useCallback((droppedFile: File) => {
    setFile(droppedFile);
    const reader = new FileReader();
    reader.onload = () => setPreview(reader.result as string);
    reader.readAsDataURL(droppedFile);
    if (!title) {
      setTitle(droppedFile.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' '));
    }
  }, [title]);

  const clearFile = () => {
    setFile(null);
    setPreview(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !preview) {
      toast.error('Please select an artwork file');
      return;
    }
    if (!title.trim()) {
      toast.error('Please enter a title');
      return;
    }

    setIsUploading(true);

    // Save to localStorage
    const artwork: GalleryArtwork = {
      id: `art-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: title.trim(),
      description: description.trim(),
      imageUrl: preview,
      category,
      status: 'PENDING',
      projectId: selectedProjectId || '',
      projectName: selectedProject?.name || 'Unassigned',
      artistName: 'Art Director',
      createdAt: new Date().toISOString(),
    };

    setTimeout(async () => {
      addArtwork(artwork);
      window.dispatchEvent(new Event('artworks-updated'));

      if (requestReview && preview) {
        // Trigger AI review in background, then navigate to detail page
        toast.success('Artwork uploaded! Requesting AI review...');
        try {
          const referenceImages = selectedProject?.referenceImages
            ?.filter((r) => r.category === category)
            ?.map((r) => r.url) || [];

          const payload: ReviewRequest = {
            artworkImage: preview,
            projectContext: {
              name: selectedProject?.name || 'Unassigned',
              styleName: selectedProject?.styleName || '',
              styleDescription: selectedProject?.styleDescription || '',
              colorPalette: selectedProject?.colorPalette || [],
              moodTags: selectedProject?.moodTags || [],
              artDirectionGuidelines: selectedProject?.artDirectionGuidelines || {
                proportions: '',
                lineStyle: '',
                rendering: '',
                colorRules: [],
                compositionRules: [],
                doNots: [],
              },
              customNotes: selectedProject?.customNotes || '',
              category,
            },
            referenceImages: referenceImages.length > 0 ? referenceImages : undefined,
          };

          const resp = await requestReviewApi(payload);

          // Save review result to localStorage
          const reviewResult = {
            id: `review-${Date.now()}`,
            artworkId: artwork.id,
            overallScore: resp.overallScore,
            verdict: resp.verdict,
            scores: {
              composition: resp.scores.composition,
              colorHarmony: resp.scores.colorLighting,
              technicalExecution: resp.scores.technicalQuality,
              creativity: resp.scores.gameReadiness,
              styleConsistency: resp.scores.styleConsistency,
            },
            strengths: resp.strengths.map((s, i) => ({
              id: `s${i}`,
              title: s.title,
              description: s.description,
              category: s.category,
            })),
            issues: resp.issues.map((iss, i) => ({
              id: `i${i}`,
              title: iss.title,
              description: iss.description,
              severity: iss.severity,
              category: iss.category,
              suggestion: iss.suggestion,
            })),
            suggestions: resp.issues.map((iss) => iss.suggestion).filter(Boolean),
            summary: resp.summary,
            createdAt: new Date().toISOString(),
          };

          localStorage.setItem(`art_director_review_${artwork.id}`, JSON.stringify(reviewResult));

          // Update artwork status in list
          const all = loadArtworks();
          const idx = all.findIndex((a) => a.id === artwork.id);
          if (idx >= 0) {
            all[idx].status = resp.verdict;
            all[idx].review = {
              overallScore: resp.overallScore,
              verdict: resp.verdict,
            };
            saveArtworks(all);
            window.dispatchEvent(new Event('artworks-updated'));
          }

          toast.success('AI Review complete!');
        } catch {
          // Review failed but upload succeeded -- don't break the flow
          toast.error('AI review failed. You can retry from the artwork page.');
        }
        setIsUploading(false);
        navigate(`/artwork/${artwork.id}`);
      } else {
        setIsUploading(false);
        toast.success('Artwork uploaded!');
        navigate('/gallery');
      }
    }, 500);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white">Upload Artwork</h1>
        <p className="text-slate-500 mt-1">Add artwork to your project gallery for AI review</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Project selector — FIRST */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass rounded-xl p-5"
        >
          <label className="flex items-center gap-2 text-sm font-medium text-slate-300 mb-3">
            <FolderOpen size={16} className="text-accent-cyan" />
            Select Project
          </label>
          <select
            value={selectedProjectId}
            onChange={(e) => {
              setSelectedProjectId(e.target.value);
              setCategory('Character');
            }}
            className="input-dark appearance-none cursor-pointer text-base"
          >
            <option value="">— No project (standalone) —</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          {projects.length === 0 && (
            <p className="text-xs text-slate-600 mt-2">
              No projects yet.{' '}
              <a href="/projects/new" className="text-accent-cyan hover:underline">Create a project</a>{' '}
              to organize your artwork.
            </p>
          )}
          {selectedProject && (
            <div className="flex items-center gap-2 mt-3">
              {selectedProject.colorPalette?.slice(0, 6).map((color, i) => (
                <div
                  key={i}
                  className="w-5 h-5 rounded-full border border-white/10"
                  style={{ backgroundColor: color }}
                  title={color}
                />
              ))}
              {selectedProject.styleName && (
                <span className="text-xs text-slate-500 ml-2">{selectedProject.styleName}</span>
              )}
            </div>
          )}
        </motion.div>

        {/* Drop zone */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <UploadZone onFileDrop={handleFileDrop} preview={preview} onClear={clearFile} />
        </motion.div>

        {/* Form fields */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass rounded-xl p-6 space-y-5"
        >
          {/* Title */}
          <div>
            <label className="block text-sm text-slate-400 mb-2">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter artwork title"
              className="input-dark"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm text-slate-400 mb-2">Description (optional)</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe your artwork, techniques used, context..."
              rows={3}
              className="input-dark resize-none"
            />
          </div>

          {/* Category */}
          <div>
            <label className="block text-sm text-slate-400 mb-2">Asset Category</label>
            <div className="flex flex-wrap gap-2">
              {categories.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategory(c)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                    category === c
                      ? 'bg-gradient-to-r from-cyan-500/20 to-purple-500/20 text-white border border-cyan-500/30'
                      : 'bg-white/[0.03] text-slate-500 border border-white/[0.06] hover:text-slate-300 hover:border-white/10'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* Style Guide Reference from project */}
          <AnimatePresence mode="wait">
            {styleGuideRefs.length > 0 && (
              <motion.div
                key={`${selectedProjectId}-${category}`}
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3 }}
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Eye size={14} className="text-accent-cyan" />
                    <span className="text-xs font-medium text-slate-400">
                      AI will compare your artwork against these project references
                    </span>
                  </div>
                  <StyleGuidePanel category={`${category} References`} images={styleGuideRefs} compact />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* AI Review toggle */}
          <div className="flex items-center justify-between p-4 rounded-xl bg-white/[0.02] border border-white/[0.06]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-accent-purple/10 flex items-center justify-center">
                <Sparkles size={20} className="text-accent-purple" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-200">Request AI Review</p>
                <p className="text-xs text-slate-500">Get instant AI Art Director feedback</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setRequestReview(!requestReview)}
              className={`relative w-12 h-7 rounded-full transition-colors duration-300 ${
                requestReview ? 'bg-accent-purple' : 'bg-white/10'
              }`}
            >
              <motion.div
                animate={{ x: requestReview ? 22 : 2 }}
                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                className="absolute top-1 w-5 h-5 rounded-full bg-white shadow-md"
              />
            </button>
          </div>
        </motion.div>

        {/* Submit */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
          <motion.button
            type="submit"
            disabled={isUploading || !file}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
            className="w-full bg-gradient-to-r from-cyan-500 to-purple-500 text-white font-semibold py-4 rounded-xl flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed text-lg hover:opacity-90 transition-opacity"
          >
            {isUploading ? (
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
                className="w-5 h-5 rounded-full border-2 border-white/30 border-t-white"
              />
            ) : (
              <>
                <Send size={20} />
                Upload Artwork
              </>
            )}
          </motion.button>
        </motion.div>

        {/* Upload hint */}
        {file && (
          <div className="flex items-center gap-2 text-xs text-slate-600 justify-center">
            <CheckCircle2 size={12} />
            <span>Artwork will be saved to {selectedProject?.name || 'Gallery'} → {category}</span>
          </div>
        )}
      </form>
    </div>
  );
}
