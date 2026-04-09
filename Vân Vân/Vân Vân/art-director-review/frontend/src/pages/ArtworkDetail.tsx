import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ZoomIn,
  X,
  Calendar,
  User,
  FolderOpen,
  Tag,
  Sparkles,
  Send,
  MessageSquare,
  Eye,
  ArrowLeft,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { artworksApi, reviewsApi, commentsApi, Review, Comment, ReviewIssue, ReviewStrength, Project } from '../api/endpoints';
import { requestReview as requestReviewApi, ReviewRequest, ReviewResponse } from '../api/reviewApi';
import { loadArtworks, saveArtworks, GalleryArtwork } from './Gallery';
import StatusBadge from '../components/StatusBadge';
import ReviewScoreCard from '../components/ReviewScoreCard';
import IssueCard from '../components/IssueCard';
import StrengthCard from '../components/StrengthCard';
import ComparisonView from '../components/ComparisonView';
import ActionChecklist from '../components/ActionChecklist';
import StyleGuidePanel from '../components/StyleGuidePanel';
import ScoreRadar from '../components/ScoreRadar';
import LoadingSpinner from '../components/LoadingSpinner';

// ── localStorage helpers ──────────────────────────────────────────────
function loadProjects(): Project[] {
  try {
    const data = localStorage.getItem('art_director_projects');
    return data ? JSON.parse(data) : [];
  } catch { return []; }
}

/** Convert API ReviewResponse into the shape the existing UI components expect */
function mapReviewResponse(artworkId: string, resp: ReviewResponse) {
  return {
    id: `review-${Date.now()}`,
    artworkId,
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
}

/** Build a ReviewRequest payload from local data */
function buildReviewRequest(artwork: GalleryArtwork, project: Project | undefined): ReviewRequest {
  const referenceImages = project?.referenceImages
    ?.filter((r) => r.category === artwork.category)
    ?.map((r) => r.url) || [];

  return {
    artworkImage: artwork.imageUrl,
    projectContext: {
      name: project?.name || 'Unassigned',
      styleName: project?.styleName || '',
      styleDescription: project?.styleDescription || '',
      colorPalette: project?.colorPalette || [],
      moodTags: project?.moodTags || [],
      artDirectionGuidelines: project?.artDirectionGuidelines || {
        proportions: '',
        lineStyle: '',
        rendering: '',
        colorRules: [],
        compositionRules: [],
        doNots: [],
      },
      customNotes: project?.customNotes || '',
      category: artwork.category,
    },
    referenceImages: referenceImages.length > 0 ? referenceImages : undefined,
  };
}

// Demo style guide refs
const demoStyleGuideRefs = [
  { id: 'sg1', url: 'https://picsum.photos/seed/sg-char1/400/300', description: 'Character proportions reference' },
  { id: 'sg2', url: 'https://picsum.photos/seed/sg-char2/400/300', description: 'Color palette reference' },
  { id: 'sg3', url: 'https://picsum.photos/seed/sg-char3/400/300', description: 'Style tone reference' },
];

// Demo issues with severity
const demoIssues: ReviewIssue[] = [
  {
    id: 'i1',
    title: 'Leg proportions inconsistent',
    description: 'The lower leg proportions feel slightly off compared to the upper body. The shin area appears compressed relative to the style guide character proportions (1:7.5 ratio).',
    severity: 'critical',
    category: 'Style Consistency',
    suggestion: 'Extend the shin area by approximately 15% to match the established character proportion guidelines. Reference the style guide skeleton overlay for correct ratios.',
  },
  {
    id: 'i2',
    title: 'Detail loss at game camera distance',
    description: 'Some fine edge details on the bark texture and vine elements may be lost when viewed at typical game camera distances.',
    severity: 'warning',
    category: 'Game Readiness',
    suggestion: 'Simplify the micro-details on the outer silhouette edges. Focus on 3-4 major readable shapes rather than many small ones. Test by scaling the image to 128x128.',
  },
  {
    id: 'i3',
    title: 'Color saturation slightly high in shadows',
    description: 'The shadow areas have slightly oversaturated greens compared to the muted earth-tone palette in the style guide.',
    severity: 'warning',
    category: 'Color & Lighting',
    suggestion: 'Desaturate shadow tones by 10-15%. Use the style guide color picker to sample the correct shadow values.',
  },
  {
    id: 'i4',
    title: 'Consider secondary accent color',
    description: 'The design is heavily dominated by green tones. Adding a secondary color accent would improve visual variety.',
    severity: 'info',
    category: 'Color & Lighting',
    suggestion: 'Try introducing warm amber or soft gold accents on the magical elements (eyes, rune markings) to create visual contrast against the green.',
  },
];

// Demo strengths
const demoStrengths: ReviewStrength[] = [
  {
    id: 's1',
    title: 'Excellent organic shape language',
    description: 'The use of flowing, organic shapes effectively reinforces the nature theme and creates a cohesive visual identity for the character.',
    category: 'Composition',
  },
  {
    id: 's2',
    title: 'Strong silhouette readability',
    description: 'The character silhouette reads clearly at all scales, which is essential for game assets. Distinctive shape makes it instantly recognizable.',
    category: 'Game Readiness',
  },
  {
    id: 's3',
    title: 'High-quality bark textures',
    description: 'The detail work on bark textures and vine elements shows excellent technical skill. The rendering is clean and artifact-free.',
    category: 'Technical Quality',
  },
  {
    id: 's4',
    title: 'Harmonious forest palette',
    description: 'The color palette works well with the enchanted forest setting. Good value structure with clear light-to-dark gradients.',
    category: 'Color & Lighting',
  },
];

// Demo artwork data
const demoArtwork = {
  id: '1',
  title: 'Forest Guardian Concept',
  description: 'A mystical forest protector character designed for the enchanted woods biome. Combines organic and magical elements with a nature-themed color palette.',
  imageUrl: 'https://picsum.photos/seed/artwork-forest/800/600',
  thumbnailUrl: '',
  category: 'Character',
  status: 'APPROVED' as const,
  projectId: 'p1',
  projectName: 'Enchanted Realms',
  artistId: '1',
  artistName: 'Alice Chen',
  createdAt: '2026-03-30T10:00:00Z',
  updatedAt: '2026-03-30T12:00:00Z',
  review: {
    id: 'r1',
    artworkId: '1',
    overallScore: 8.2,
    verdict: 'APPROVED' as const,
    scores: { composition: 8.8, colorHarmony: 7.5, technicalExecution: 9.0, creativity: 7.8, styleConsistency: 8.0 },
    strengths: demoStrengths,
    issues: demoIssues,
    suggestions: [
      'Consider adding subtle luminescent accents to enhance the magical aspect',
      'Try a secondary color accent to break up the green dominance',
      'A few more hard-edge elements could add visual contrast',
    ],
    summary: 'A strong character concept that effectively captures the forest guardian archetype. The organic design language is well-executed with excellent texture work. Minor proportion adjustments and detail optimization needed for game-ready status.',
    createdAt: '2026-03-30T12:00:00Z',
  },
};

const demoComments: Comment[] = [
  { id: 'c1', artworkId: '1', userId: '2', userName: 'Bob Park', content: 'Love the vine details on the arms! The bark texture really sells the organic feel.', createdAt: '2026-03-30T14:00:00Z' },
  { id: 'c2', artworkId: '1', userId: '3', userName: 'Carol Wu', content: 'Agreed with the AI on the leg proportions. Maybe extend the shin area slightly?', createdAt: '2026-03-30T15:30:00Z' },
  { id: 'c3', artworkId: '1', userId: '4', userName: 'Dave Kim', content: 'The silhouette is really strong. This will read well in-game at any distance.', createdAt: '2026-03-30T16:00:00Z' },
];

export default function ArtworkDetail() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [zoomed, setZoomed] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [activeTab, setActiveTab] = useState<'overview' | 'issues' | 'comparison' | 'checklist'>('overview');

  // Load artwork from localStorage
  const [localArtwork, setLocalArtwork] = useState<GalleryArtwork | null>(null);
  const [localReview, setLocalReview] = useState<ReturnType<typeof mapReviewResponse> | null>(null);

  const reloadLocal = useCallback(() => {
    if (!id) return;
    const all = loadArtworks();
    const found = all.find((a) => a.id === id) || null;
    setLocalArtwork(found);
    // Load review from the artwork's review field (full review object stored separately)
    try {
      const reviewData = localStorage.getItem(`art_director_review_${id}`);
      if (reviewData) setLocalReview(JSON.parse(reviewData));
    } catch { /* ignore */ }
  }, [id]);

  useEffect(() => { reloadLocal(); }, [reloadLocal]);

  // Also try fetching from backend (will fail gracefully in local-only mode)
  const { data: artwork, isLoading } = useQuery({
    queryKey: ['artwork', id],
    queryFn: () => artworksApi.getById(id!).then((r) => r.data),
    enabled: !!id,
    retry: false,
  });

  const { data: comments } = useQuery({
    queryKey: ['comments', id],
    queryFn: () => commentsApi.list(id!).then((r) => r.data),
    enabled: !!id,
    retry: false,
  });

  // Real AI review mutation via proxy server
  const requestReviewMutation = useMutation({
    mutationFn: async () => {
      const art = localArtwork;
      if (!art) throw new Error('Artwork not found');
      const projects = loadProjects();
      const project = art.projectId ? projects.find((p) => p.id === art.projectId) : undefined;
      const payload = buildReviewRequest(art, project);
      const resp = await requestReviewApi(payload);
      return mapReviewResponse(art.id, resp);
    },
    onSuccess: (reviewResult) => {
      // Save review to localStorage
      localStorage.setItem(`art_director_review_${id}`, JSON.stringify(reviewResult));

      // Also update artwork status + summary in artworks list
      const all = loadArtworks();
      const idx = all.findIndex((a) => a.id === id);
      if (idx >= 0) {
        all[idx].status = reviewResult.verdict;
        all[idx].review = {
          overallScore: reviewResult.overallScore,
          verdict: reviewResult.verdict,
        };
        saveArtworks(all);
        window.dispatchEvent(new Event('artworks-updated'));
      }

      setLocalReview(reviewResult);
      reloadLocal();
      toast.success('AI Review complete!');
      queryClient.invalidateQueries({ queryKey: ['artwork', id] });
    },
    onError: (err: Error) => toast.error(err.message || 'Failed to request review'),
  });

  const addCommentMutation = useMutation({
    mutationFn: (content: string) => commentsApi.create(id!, content),
    onSuccess: () => {
      setCommentText('');
      queryClient.invalidateQueries({ queryKey: ['comments', id] });
      toast.success('Comment added');
    },
    onError: () => toast.error('Failed to add comment'),
  });

  // Use local artwork as primary, fallback to backend then demo
  const hasLocal = !!localArtwork;
  if (isLoading && !hasLocal) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  const art = localArtwork
    ? {
        ...demoArtwork,
        id: localArtwork.id,
        title: localArtwork.title,
        description: localArtwork.description,
        imageUrl: localArtwork.imageUrl,
        category: localArtwork.category,
        status: localArtwork.status as typeof demoArtwork.status,
        projectId: localArtwork.projectId,
        projectName: localArtwork.projectName,
        artistName: localArtwork.artistName,
        createdAt: localArtwork.createdAt,
        updatedAt: localArtwork.createdAt,
        review: localReview || undefined,
      }
    : artwork || demoArtwork;
  const review = localReview || (localArtwork ? undefined : art.review);
  const commentList = comments || demoComments;

  const tabs = [
    { key: 'overview' as const, label: 'Overview', icon: Eye },
    { key: 'issues' as const, label: `Issues (${review ? (review.issues as ReviewIssue[]).length : 0})`, icon: Sparkles },
    { key: 'comparison' as const, label: 'Compare', icon: ArrowLeft },
    { key: 'checklist' as const, label: 'Checklist', icon: Sparkles },
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Zoom modal */}
      <AnimatePresence>
        {zoomed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 cursor-zoom-out"
            onClick={() => setZoomed(false)}
          >
            <button className="absolute top-6 right-6 w-10 h-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors">
              <X size={20} className="text-white" />
            </button>
            <motion.img
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              src={art.imageUrl}
              alt={art.title}
              className="max-w-full max-h-full object-contain rounded-lg"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Style Guide References */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <StyleGuidePanel
          category={art.category}
          images={demoStyleGuideRefs}
        />
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Image + Review Dashboard */}
        <div className="lg:col-span-2 space-y-6">
          {/* Artwork Image */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass rounded-xl overflow-hidden"
          >
            <div
              className="relative aspect-video bg-dark-bg cursor-zoom-in group"
              onClick={() => setZoomed(true)}
            >
              {art.imageUrl ? (
                <img src={art.imageUrl} alt={art.title} className="w-full h-full object-contain" />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-dark-card to-dark-bg">
                  <div className="text-center">
                    <div className="w-20 h-20 rounded-2xl bg-white/[0.03] flex items-center justify-center mx-auto mb-3">
                      <ZoomIn size={32} className="text-slate-600" />
                    </div>
                    <p className="text-slate-500 text-sm">Artwork Preview</p>
                  </div>
                </div>
              )}
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                <ZoomIn size={32} className="text-white opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            </div>
          </motion.div>

          {/* Review Section */}
          {review ? (
            <>
              {/* Score Card */}
              <ReviewScoreCard
                overallScore={review.overallScore}
                verdict={review.verdict}
                scores={{
                  composition: review.scores.composition,
                  colorHarmony: review.scores.colorHarmony,
                  styleConsistency: review.scores.styleConsistency,
                  technicalQuality: review.scores.technicalExecution,
                  gameReadiness: review.scores.creativity,
                }}
              />

              {/* Summary */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="glass rounded-xl p-5"
              >
                <p className="text-slate-300 text-sm leading-relaxed">{review.summary}</p>
              </motion.div>

              {/* Tab Navigation */}
              <div className="flex gap-1 p-1 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                {tabs.map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-medium transition-all ${
                      activeTab === tab.key
                        ? 'bg-gradient-to-r from-cyan-500/20 to-purple-500/20 text-white border border-cyan-500/30'
                        : 'text-slate-500 hover:text-slate-300 hover:bg-white/[0.03]'
                    }`}
                  >
                    <tab.icon size={16} />
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Tab Content */}
              <AnimatePresence mode="wait">
                {activeTab === 'overview' && (
                  <motion.div
                    key="overview"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="space-y-6"
                  >
                    {/* Radar Chart */}
                    <div className="glass rounded-xl p-6 flex justify-center">
                      <ScoreRadar scores={review.scores} />
                    </div>

                    {/* Strengths */}
                    <div className="space-y-3">
                      <h3 className="text-sm font-semibold text-emerald-400 uppercase tracking-wider px-1">
                        Strengths ({(review.strengths as ReviewStrength[]).length})
                      </h3>
                      {(review.strengths as ReviewStrength[]).map((s, i) => (
                        <StrengthCard
                          key={s.id}
                          title={s.title}
                          description={s.description}
                          category={s.category}
                          index={i}
                        />
                      ))}
                    </div>

                    {/* Top Issues Preview */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between px-1">
                        <h3 className="text-sm font-semibold text-amber-400 uppercase tracking-wider">
                          Top Issues
                        </h3>
                        <button
                          onClick={() => setActiveTab('issues')}
                          className="text-xs text-accent-cyan hover:text-accent-purple transition-colors"
                        >
                          View All →
                        </button>
                      </div>
                      {(review.issues as ReviewIssue[]).slice(0, 2).map((issue, i) => (
                        <IssueCard
                          key={issue.id}
                          title={issue.title}
                          description={issue.description}
                          severity={issue.severity}
                          category={issue.category}
                          suggestion={issue.suggestion}
                          index={i}
                        />
                      ))}
                    </div>
                  </motion.div>
                )}

                {activeTab === 'issues' && (
                  <motion.div
                    key="issues"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="space-y-4"
                  >
                    {/* Issue severity legend */}
                    <div className="flex gap-4 text-xs text-slate-400">
                      <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-red-500" /> Critical
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Warning
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-blue-500" /> Info
                      </span>
                    </div>

                    {(review.issues as ReviewIssue[]).map((issue, i) => (
                      <IssueCard
                        key={issue.id}
                        title={issue.title}
                        description={issue.description}
                        severity={issue.severity}
                        category={issue.category}
                        suggestion={issue.suggestion}
                        index={i}
                      />
                    ))}
                  </motion.div>
                )}

                {activeTab === 'comparison' && (
                  <motion.div
                    key="comparison"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                  >
                    <ComparisonView
                      styleGuideUrl={demoStyleGuideRefs[0]?.url || ''}
                      artworkUrl={art.imageUrl || 'https://picsum.photos/seed/artwork-forest/800/600'}
                      styleGuideLabel="Style Guide Reference"
                      artworkLabel={art.title}
                    />
                  </motion.div>
                )}

                {activeTab === 'checklist' && (
                  <motion.div
                    key="checklist"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                  >
                    <ActionChecklist
                      items={(review.issues as ReviewIssue[]).map((issue) => ({
                        id: issue.id,
                        text: issue.title,
                        severity: issue.severity,
                        suggestion: issue.suggestion,
                      }))}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="glass rounded-xl p-8 text-center"
            >
              <div className="w-16 h-16 rounded-2xl bg-accent-purple/10 flex items-center justify-center mx-auto mb-4">
                <Sparkles size={28} className="text-accent-purple" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">No AI Review Yet</h3>
              <p className="text-slate-500 text-sm mb-4">Request an AI review to get detailed feedback on this artwork</p>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => requestReviewMutation.mutate()}
                disabled={requestReviewMutation.isPending}
                className="btn-gradient text-white font-medium px-6 py-3 rounded-xl inline-flex items-center gap-2"
              >
                {requestReviewMutation.isPending ? (
                  <LoadingSpinner size="sm" />
                ) : (
                  <>
                    <Sparkles size={18} />
                    Request AI Review
                  </>
                )}
              </motion.button>
            </motion.div>
          )}

          {/* Comments */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="glass rounded-xl p-6 space-y-5"
          >
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <MessageSquare size={20} />
              Comments ({commentList.length})
            </h2>

            <div className="space-y-4">
              {commentList.map((comment, i) => (
                <motion.div
                  key={comment.id}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 * i }}
                  className="flex gap-3"
                >
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-accent-cyan to-accent-purple flex items-center justify-center text-xs font-bold text-white shrink-0">
                    {comment.userName.charAt(0)}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-slate-200">{comment.userName}</span>
                      <span className="text-xs text-slate-600">
                        {new Date(comment.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-sm text-slate-400 mt-1">{comment.content}</p>
                  </div>
                </motion.div>
              ))}
            </div>

            <div className="flex gap-3">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Add a comment..."
                className="input-dark flex-1"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && commentText.trim()) {
                    addCommentMutation.mutate(commentText.trim());
                  }
                }}
              />
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => commentText.trim() && addCommentMutation.mutate(commentText.trim())}
                disabled={!commentText.trim() || addCommentMutation.isPending}
                className="btn-gradient text-white px-4 py-3 rounded-xl disabled:opacity-40"
              >
                <Send size={18} />
              </motion.button>
            </div>
          </motion.div>
        </div>

        {/* Right sidebar */}
        <div className="space-y-6">
          {/* Artwork Info */}
          <motion.div
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.15 }}
            className="glass rounded-xl p-6 space-y-5 sticky top-6"
          >
            <h2 className="text-xl font-bold text-white">{art.title}</h2>

            {art.description && (
              <p className="text-sm text-slate-400 leading-relaxed">{art.description}</p>
            )}

            <div className="space-y-4">
              <div className="flex items-center gap-3 text-sm">
                <User size={16} className="text-slate-500" />
                <span className="text-slate-400">Artist</span>
                <span className="text-slate-200 ml-auto font-medium">{art.artistName}</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Tag size={16} className="text-slate-500" />
                <span className="text-slate-400">Category</span>
                <span className="text-slate-200 ml-auto font-medium">{art.category}</span>
              </div>
              {art.projectName && (
                <div className="flex items-center gap-3 text-sm">
                  <FolderOpen size={16} className="text-slate-500" />
                  <span className="text-slate-400">Project</span>
                  <span className="text-slate-200 ml-auto font-medium">{art.projectName}</span>
                </div>
              )}
              <div className="flex items-center gap-3 text-sm">
                <Calendar size={16} className="text-slate-500" />
                <span className="text-slate-400">Uploaded</span>
                <span className="text-slate-200 ml-auto font-medium">
                  {new Date(art.createdAt).toLocaleDateString()}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-white/[0.06]">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-slate-400">Status</span>
              </div>
              <StatusBadge status={art.status} />
            </div>

            {/* Quick verdict */}
            {review && (
              <div className="pt-3 border-t border-white/[0.06]">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm text-slate-400">AI Score</span>
                  <span className={`text-2xl font-black ${
                    review.overallScore >= 7 ? 'text-emerald-400' :
                    review.overallScore >= 5 ? 'text-amber-400' : 'text-red-400'
                  }`}>
                    {review.overallScore}
                  </span>
                </div>
                <div className="space-y-2">
                  {[
                    { label: 'Composition', score: review.scores.composition },
                    { label: 'Color', score: review.scores.colorHarmony },
                    { label: 'Style', score: review.scores.styleConsistency },
                    { label: 'Technical', score: review.scores.technicalExecution },
                    { label: 'Creativity', score: review.scores.creativity },
                  ].map((item) => (
                    <div key={item.label} className="flex items-center gap-2">
                      <span className="text-xs text-slate-500 w-20">{item.label}</span>
                      <div className="flex-1 h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${(item.score / 10) * 100}%` }}
                          transition={{ duration: 0.8, ease: 'easeOut' }}
                          className={`h-full rounded-full ${
                            item.score >= 7 ? 'bg-emerald-500' :
                            item.score >= 5 ? 'bg-amber-500' : 'bg-red-500'
                          }`}
                        />
                      </div>
                      <span className={`text-xs font-semibold w-6 text-right ${
                        item.score >= 7 ? 'text-emerald-400' :
                        item.score >= 5 ? 'text-amber-400' : 'text-red-400'
                      }`}>
                        {item.score}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Issue count summary */}
            {review && (
              <div className="pt-3 border-t border-white/[0.06]">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5 text-xs">
                    <span className="w-2 h-2 rounded-full bg-red-500" />
                    <span className="text-slate-400">
                      {(review.issues as ReviewIssue[]).filter(i => i.severity === 'critical').length} Critical
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs">
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    <span className="text-slate-400">
                      {(review.issues as ReviewIssue[]).filter(i => i.severity === 'warning').length} Warning
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs">
                    <span className="w-2 h-2 rounded-full bg-blue-500" />
                    <span className="text-slate-400">
                      {(review.issues as ReviewIssue[]).filter(i => i.severity === 'info').length} Info
                    </span>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
