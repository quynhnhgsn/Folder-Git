import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Star,
  CheckCircle2,
  Clock,
  XCircle,
  AlertTriangle,
  Sparkles,
  Shield,
  Eye,
  ChevronRight,
  Image as ImageIcon,
} from 'lucide-react';
import type { Artwork, ReviewIssue, ReviewStrength } from '../api/endpoints';

// ── Demo review data per category ────────────────────────────────────

interface ExtendedArtwork extends Artwork {
  reviewDetail?: {
    strengths: ReviewStrength[];
    issues: ReviewIssue[];
    gameReadyScore: number;
  };
}

function buildCategoryData(): Record<string, ExtendedArtwork[]> {
  const makeArtwork = (
    id: string,
    title: string,
    category: string,
    artist: string,
    status: Artwork['status'],
    scores: { composition: number; colorHarmony: number; technicalExecution: number; creativity: number; styleConsistency: number },
    overall: number,
    verdict: 'APPROVED' | 'REVISION_NEEDED' | 'REJECTED',
    gameReady: number,
    strengths: ReviewStrength[],
    issues: ReviewIssue[],
  ): ExtendedArtwork => ({
    id,
    title,
    description: '',
    imageUrl: `https://picsum.photos/seed/${id}/600/450`,
    thumbnailUrl: `https://picsum.photos/seed/${id}/400/300`,
    category,
    status,
    artistId: id,
    artistName: artist,
    createdAt: '2026-03-30T10:00:00Z',
    updatedAt: '',
    review: {
      id: `rev-${id}`,
      artworkId: id,
      overallScore: overall,
      verdict,
      scores,
      strengths: strengths.map((s) => s.title),
      issues: issues.map((i) => i.title),
      suggestions: [],
      summary: `Review for ${title}`,
      createdAt: '2026-03-30T10:00:00Z',
    },
    reviewDetail: { strengths, issues, gameReadyScore: gameReady },
  });

  return {
    Character: [
      makeArtwork('c1', 'Forest Guardian Concept', 'Character', 'Alice Chen', 'APPROVED',
        { composition: 88, colorHarmony: 82, technicalExecution: 90, creativity: 78, styleConsistency: 85 }, 85, 'APPROVED', 82,
        [
          { id: 's1', title: 'Strong silhouette', description: 'Clearly readable silhouette from all angles', category: 'Design' },
          { id: 's2', title: 'Material definition', description: 'Excellent material differentiation between cloth and metal', category: 'Technical' },
        ],
        [
          { id: 'i1', title: 'Face detail lacking', description: 'Facial features need more refinement at close range', severity: 'warning', category: 'Detail', suggestion: 'Add a secondary detail pass on the face' },
        ],
      ),
      makeArtwork('c2', 'Dragon Rider Sheet', 'Character', 'Carol Wu', 'APPROVED',
        { composition: 92, colorHarmony: 88, technicalExecution: 95, creativity: 90, styleConsistency: 89 }, 91, 'APPROVED', 94,
        [
          { id: 's3', title: 'Exceptional anatomy', description: 'Correct anatomy with dynamic pose', category: 'Technical' },
          { id: 's4', title: 'Color storytelling', description: 'Color palette reinforces character narrative', category: 'Art Direction' },
        ],
        [],
      ),
      makeArtwork('c3', 'Paladin Armor Set', 'Character', 'Dave Kim', 'REVISION_NEEDED',
        { composition: 62, colorHarmony: 50, technicalExecution: 60, creativity: 55, styleConsistency: 63 }, 58, 'REVISION_NEEDED', 45,
        [
          { id: 's5', title: 'Interesting shapes', description: 'Unique shoulder pad design language', category: 'Design' },
        ],
        [
          { id: 'i2', title: 'Style inconsistency', description: 'Armor style mixes medieval and sci-fi without clear intent', severity: 'critical', category: 'Art Direction', suggestion: 'Commit to one style direction, reference the style guide' },
          { id: 'i3', title: 'Color saturation', description: 'Overall palette too saturated compared to project style', severity: 'warning', category: 'Color', suggestion: 'Desaturate by 20-30% and add more neutral tones' },
        ],
      ),
      makeArtwork('c4', 'Rogue Assassin Design', 'Character', 'Eve Liu', 'PENDING',
        { composition: 75, colorHarmony: 70, technicalExecution: 72, creativity: 80, styleConsistency: 68 }, 73, 'REVISION_NEEDED', 60,
        [
          { id: 's6', title: 'Dynamic pose', description: 'Action pose conveys character personality well', category: 'Design' },
        ],
        [
          { id: 'i4', title: 'Proportion issues', description: 'Arms slightly too long relative to torso', severity: 'warning', category: 'Technical', suggestion: 'Use the character proportion guide sheet for reference' },
        ],
      ),
    ],
    Environment: [
      makeArtwork('e1', 'Mystic Tower Environment', 'Environment', 'Bob Park', 'REVISION_NEEDED',
        { composition: 70, colorHarmony: 55, technicalExecution: 65, creativity: 60, styleConsistency: 58 }, 62, 'REVISION_NEEDED', 50,
        [
          { id: 's7', title: 'Atmospheric depth', description: 'Good use of fog layers for depth', category: 'Composition' },
        ],
        [
          { id: 'i5', title: 'Lighting direction', description: 'Multiple light sources conflict creating confusion', severity: 'critical', category: 'Lighting', suggestion: 'Establish one primary light source' },
          { id: 'i6', title: 'Scale reference', description: 'No clear scale reference for the tower height', severity: 'warning', category: 'Design', suggestion: 'Add human-scale elements near the base' },
        ],
      ),
      makeArtwork('e2', 'Ancient Ruins Scene', 'Environment', 'Alice Chen', 'PENDING',
        { composition: 78, colorHarmony: 75, technicalExecution: 70, creativity: 82, styleConsistency: 73 }, 76, 'APPROVED', 65,
        [
          { id: 's8', title: 'Storytelling elements', description: 'Environmental storytelling through decayed details', category: 'Design' },
          { id: 's9', title: 'Vegetation variety', description: 'Good variety in plant types and coverage', category: 'Detail' },
        ],
        [
          { id: 'i7', title: 'Ground plane', description: 'Ground texture repetition visible in large areas', severity: 'info', category: 'Technical', suggestion: 'Add breakup with debris and ground cover variation' },
        ],
      ),
      makeArtwork('e3', 'Crystal Cavern', 'Environment', 'Carol Wu', 'APPROVED',
        { composition: 86, colorHarmony: 90, technicalExecution: 84, creativity: 88, styleConsistency: 82 }, 86, 'APPROVED', 80,
        [
          { id: 's10', title: 'Light refraction', description: 'Beautiful crystal light refraction effects', category: 'Lighting' },
          { id: 's11', title: 'Color harmony', description: 'Stunning color palette with complementary gem tones', category: 'Color' },
        ],
        [],
      ),
      makeArtwork('e4', 'Desert Outpost', 'Environment', 'Dave Kim', 'APPROVED',
        { composition: 80, colorHarmony: 77, technicalExecution: 82, creativity: 74, styleConsistency: 79 }, 78, 'APPROVED', 75,
        [
          { id: 's12', title: 'Sand rendering', description: 'Realistic sand dune shapes and wind patterns', category: 'Technical' },
        ],
        [
          { id: 'i8', title: 'Sky interest', description: 'Sky area lacks visual interest', severity: 'info', category: 'Composition', suggestion: 'Consider adding cloud formations or celestial elements' },
        ],
      ),
    ],
    Prop: [
      makeArtwork('p1', 'Magic Staff Prop', 'Prop', 'Dave Kim', 'APPROVED',
        { composition: 80, colorHarmony: 72, technicalExecution: 78, creativity: 74, styleConsistency: 76 }, 76, 'APPROVED', 85,
        [
          { id: 's13', title: 'Clear readability', description: 'Staff silhouette readable at game zoom level', category: 'Design' },
        ],
        [
          { id: 'i9', title: 'Gem detail', description: 'Gemstone at top lacks internal glow detail', severity: 'info', category: 'Detail', suggestion: 'Add subsurface scattering reference for the gem' },
        ],
      ),
      makeArtwork('p2', 'Treasure Chest', 'Prop', 'Alice Chen', 'APPROVED',
        { composition: 84, colorHarmony: 80, technicalExecution: 86, creativity: 70, styleConsistency: 88 }, 82, 'APPROVED', 90,
        [
          { id: 's14', title: 'Style match', description: 'Perfectly matches the established prop style guide', category: 'Art Direction' },
          { id: 's15', title: 'Game-ready design', description: 'Optimized for in-game rendering constraints', category: 'Technical' },
        ],
        [],
      ),
      makeArtwork('p3', 'Alchemist Flask Set', 'Prop', 'Bob Park', 'REVISION_NEEDED',
        { composition: 65, colorHarmony: 60, technicalExecution: 68, creativity: 72, styleConsistency: 55 }, 64, 'REVISION_NEEDED', 50,
        [
          { id: 's16', title: 'Creative liquid effects', description: 'Imaginative glowing liquid variations', category: 'Design' },
        ],
        [
          { id: 'i10', title: 'Glass material', description: 'Glass material does not match the project style', severity: 'critical', category: 'Art Direction', suggestion: 'Reference the material guide for glass rendering style' },
          { id: 'i11', title: 'Cork detail', description: 'Cork stoppers lack texture detail', severity: 'warning', category: 'Detail', suggestion: 'Add grain and wear detail to cork materials' },
        ],
      ),
      makeArtwork('p4', 'Ancient Scroll', 'Prop', 'Eve Liu', 'APPROVED',
        { composition: 78, colorHarmony: 82, technicalExecution: 76, creativity: 80, styleConsistency: 84 }, 80, 'APPROVED', 88,
        [
          { id: 's17', title: 'Aged paper look', description: 'Convincing aged parchment with appropriate wear', category: 'Technical' },
        ],
        [],
      ),
    ],
    Weapon: [
      makeArtwork('w1', 'Crystal Sword Design', 'Weapon', 'Alice Chen', 'APPROVED',
        { composition: 90, colorHarmony: 85, technicalExecution: 92, creativity: 86, styleConsistency: 87 }, 88, 'APPROVED', 92,
        [
          { id: 's18', title: 'Iconic design', description: 'Instantly recognizable and memorable silhouette', category: 'Design' },
          { id: 's19', title: 'Material rendering', description: 'Crystal material excellently rendered with light interaction', category: 'Technical' },
        ],
        [],
      ),
      makeArtwork('w2', 'Shadow Dagger', 'Weapon', 'Eve Liu', 'APPROVED',
        { composition: 82, colorHarmony: 78, technicalExecution: 80, creativity: 84, styleConsistency: 81 }, 81, 'APPROVED', 85,
        [
          { id: 's20', title: 'Narrative design', description: 'Design tells a story through engravings and wear', category: 'Design' },
        ],
        [
          { id: 'i12', title: 'Blade edge', description: 'Blade edge definition could be sharper', severity: 'info', category: 'Detail', suggestion: 'Add a bright edge highlight along the cutting edge' },
        ],
      ),
      makeArtwork('w3', 'War Hammer', 'Weapon', 'Bob Park', 'REJECTED',
        { composition: 45, colorHarmony: 38, technicalExecution: 42, creativity: 50, styleConsistency: 35 }, 42, 'REJECTED', 30,
        [],
        [
          { id: 'i13', title: 'Off-style', description: 'Design completely deviates from project art direction', severity: 'critical', category: 'Art Direction', suggestion: 'Review the weapon style guide and redesign from scratch' },
          { id: 'i14', title: 'Proportions wrong', description: 'Handle-to-head ratio unrealistic and ungainly', severity: 'critical', category: 'Design', suggestion: 'Reference real-world war hammers for proportion guide' },
          { id: 'i15', title: 'Flat rendering', description: 'Lacking depth and material definition', severity: 'warning', category: 'Technical', suggestion: 'Study the lighting setup used in approved weapon concepts' },
        ],
      ),
      makeArtwork('w4', 'Elven Longbow', 'Weapon', 'Carol Wu', 'PENDING',
        { composition: 80, colorHarmony: 85, technicalExecution: 78, creativity: 82, styleConsistency: 80 }, 81, 'APPROVED', 78,
        [
          { id: 's21', title: 'Organic integration', description: 'Wood and vine elements blend organically', category: 'Design' },
          { id: 's22', title: 'Elegant proportions', description: 'Graceful curves consistent with elven aesthetic', category: 'Art Direction' },
        ],
        [
          { id: 'i16', title: 'String detail', description: 'Bowstring could use more material definition', severity: 'info', category: 'Detail', suggestion: 'Add subtle glow or enchantment effect to the string' },
        ],
      ),
    ],
    UI: [
      makeArtwork('u1', 'Health Bar UI Design', 'UI', 'Bob Park', 'APPROVED',
        { composition: 85, colorHarmony: 80, technicalExecution: 84, creativity: 78, styleConsistency: 83 }, 82, 'APPROVED', 95,
        [
          { id: 's23', title: 'Clear readability', description: 'Health value instantly readable during gameplay', category: 'UX' },
          { id: 's24', title: 'Style integration', description: 'Fits perfectly with established UI framework', category: 'Art Direction' },
        ],
        [],
      ),
      makeArtwork('u2', 'Inventory UI Mockup', 'UI', 'Carol Wu', 'APPROVED',
        { composition: 82, colorHarmony: 76, technicalExecution: 80, creativity: 75, styleConsistency: 81 }, 79, 'APPROVED', 88,
        [
          { id: 's25', title: 'Grid layout clarity', description: 'Clear item grid with good spacing', category: 'UX' },
        ],
        [
          { id: 'i17', title: 'Tooltip design', description: 'Item tooltips need more visual hierarchy', severity: 'warning', category: 'UX', suggestion: 'Add rarity color borders and clearer stat sections' },
        ],
      ),
      makeArtwork('u3', 'Minimap Widget', 'UI', 'Alice Chen', 'PENDING',
        { composition: 70, colorHarmony: 68, technicalExecution: 72, creativity: 65, styleConsistency: 74 }, 70, 'REVISION_NEEDED', 72,
        [
          { id: 's26', title: 'Compact design', description: 'Efficiently uses minimal screen space', category: 'UX' },
        ],
        [
          { id: 'i18', title: 'Icon readability', description: 'Map icons too small at 1080p resolution', severity: 'critical', category: 'UX', suggestion: 'Increase icon size by 40% and test at target resolution' },
          { id: 'i19', title: 'Border contrast', description: 'Minimap border blends with game backgrounds', severity: 'warning', category: 'Design', suggestion: 'Add a subtle dark vignette around the minimap edge' },
        ],
      ),
      makeArtwork('u4', 'Dialog Box System', 'UI', 'Dave Kim', 'APPROVED',
        { composition: 88, colorHarmony: 84, technicalExecution: 86, creativity: 80, styleConsistency: 90 }, 86, 'APPROVED', 92,
        [
          { id: 's27', title: 'Consistent framework', description: 'Reusable dialog system matching all UI patterns', category: 'Art Direction' },
          { id: 's28', title: 'Animation ready', description: 'Clear states for open/close animation', category: 'Technical' },
        ],
        [],
      ),
    ],
    VFX: [
      makeArtwork('v1', 'Fire VFX Particle System', 'VFX', 'Eve Liu', 'REJECTED',
        { composition: 40, colorHarmony: 30, technicalExecution: 38, creativity: 32, styleConsistency: 35 }, 35, 'REJECTED', 20,
        [],
        [
          { id: 'i20', title: 'Performance impact', description: 'Particle count far exceeds budget', severity: 'critical', category: 'Technical', suggestion: 'Reduce particle count by 60% and use larger particles with alpha' },
          { id: 'i21', title: 'Color mismatch', description: 'Fire color does not match the project palette', severity: 'critical', category: 'Art Direction', suggestion: 'Use the stylized fire reference sheet from the style guide' },
          { id: 'i22', title: 'No falloff', description: 'Embers lack distance falloff causing visual noise', severity: 'warning', category: 'Design', suggestion: 'Add distance-based alpha fade and size reduction' },
        ],
      ),
      makeArtwork('v2', 'Explosion VFX Sheet', 'VFX', 'Eve Liu', 'PENDING',
        { composition: 68, colorHarmony: 65, technicalExecution: 70, creativity: 72, styleConsistency: 60 }, 67, 'REVISION_NEEDED', 55,
        [
          { id: 's29', title: 'Energy feel', description: 'Good sense of explosive energy in the timing', category: 'Design' },
        ],
        [
          { id: 'i23', title: 'Frame consistency', description: 'Sprite frames have inconsistent brightness', severity: 'warning', category: 'Technical', suggestion: 'Normalize brightness across all sprite frames' },
        ],
      ),
      makeArtwork('v3', 'Healing Aura Effect', 'VFX', 'Carol Wu', 'APPROVED',
        { composition: 84, colorHarmony: 88, technicalExecution: 80, creativity: 86, styleConsistency: 82 }, 84, 'APPROVED', 78,
        [
          { id: 's30', title: 'Soothing aesthetic', description: 'Visual language clearly communicates healing', category: 'Design' },
          { id: 's31', title: 'Color palette', description: 'Green-gold palette matches established healing VFX', category: 'Art Direction' },
        ],
        [],
      ),
      makeArtwork('v4', 'Lightning Strike', 'VFX', 'Bob Park', 'APPROVED',
        { composition: 80, colorHarmony: 76, technicalExecution: 82, creativity: 78, styleConsistency: 80 }, 79, 'APPROVED', 82,
        [
          { id: 's32', title: 'Impact feel', description: 'Strong visual impact at point of contact', category: 'Design' },
        ],
        [
          { id: 'i24', title: 'Branching pattern', description: 'Lightning branches look too uniform', severity: 'info', category: 'Design', suggestion: 'Add randomness variation to branch angles and thickness' },
        ],
      ),
    ],
    'Concept Art': [
      makeArtwork('ca1', 'Enchanted Forest Concept', 'Concept Art', 'Carol Wu', 'PENDING',
        { composition: 82, colorHarmony: 86, technicalExecution: 78, creativity: 90, styleConsistency: 80 }, 83, 'APPROVED', 70,
        [
          { id: 's33', title: 'Mood excellence', description: 'Perfectly captures the intended magical atmosphere', category: 'Art Direction' },
          { id: 's34', title: 'Color storytelling', description: 'Color temperature shift guides the eye through the scene', category: 'Color' },
        ],
        [
          { id: 'i25', title: 'Foreground detail', description: 'Foreground elements need more definition', severity: 'info', category: 'Detail', suggestion: 'Add detail pass on foreground plants and rocks' },
        ],
      ),
      makeArtwork('ca2', 'Volcanic Fortress Concept', 'Concept Art', 'Alice Chen', 'APPROVED',
        { composition: 90, colorHarmony: 88, technicalExecution: 85, creativity: 92, styleConsistency: 86 }, 88, 'APPROVED', 75,
        [
          { id: 's35', title: 'Epic scale', description: 'Tremendous sense of scale and grandeur', category: 'Composition' },
          { id: 's36', title: 'Lava rendering', description: 'Lava flow rendering is visually compelling', category: 'Technical' },
        ],
        [],
      ),
      makeArtwork('ca3', 'Underwater City Concept', 'Concept Art', 'Bob Park', 'REVISION_NEEDED',
        { composition: 65, colorHarmony: 70, technicalExecution: 60, creativity: 75, styleConsistency: 58 }, 66, 'REVISION_NEEDED', 45,
        [
          { id: 's37', title: 'Creative concept', description: 'Unique take on underwater architecture', category: 'Design' },
        ],
        [
          { id: 'i26', title: 'Water depth cues', description: 'Lack of underwater depth cues makes scene feel flat', severity: 'critical', category: 'Composition', suggestion: 'Add caustic light patterns and particulate density variation' },
          { id: 'i27', title: 'Architectural clarity', description: 'Building forms hard to read against background', severity: 'warning', category: 'Design', suggestion: 'Increase value contrast between structures and water' },
        ],
      ),
      makeArtwork('ca4', 'Sky Pirates Concept', 'Concept Art', 'Dave Kim', 'APPROVED',
        { composition: 86, colorHarmony: 82, technicalExecution: 84, creativity: 88, styleConsistency: 85 }, 85, 'APPROVED', 72,
        [
          { id: 's38', title: 'Narrative richness', description: 'Scene tells a complete story at a glance', category: 'Design' },
          { id: 's39', title: 'Cloud rendering', description: 'Beautiful volumetric cloud treatment', category: 'Technical' },
        ],
        [
          { id: 'i28', title: 'Ship detail', description: 'Airship hull details inconsistent port vs starboard', severity: 'info', category: 'Detail', suggestion: 'Mirror and refine the hull detail on both sides' },
        ],
      ),
    ],
  };
}

const allCategoryData = buildCategoryData();

const styleGuideRefs = [
  { id: 'sg1', url: 'https://picsum.photos/seed/styleguide1/300/200', label: 'Color Palette Reference' },
  { id: 'sg2', url: 'https://picsum.photos/seed/styleguide2/300/200', label: 'Lighting Guide' },
  { id: 'sg3', url: 'https://picsum.photos/seed/styleguide3/300/200', label: 'Material Standards' },
  { id: 'sg4', url: 'https://picsum.photos/seed/styleguide4/300/200', label: 'Shape Language' },
];

function getScoreColor(score: number): string {
  if (score >= 70) return 'text-emerald-400';
  if (score >= 50) return 'text-amber-400';
  return 'text-red-400';
}

function getScoreBg(score: number): string {
  if (score >= 70) return 'bg-emerald-500/10 border-emerald-500/20';
  if (score >= 50) return 'bg-amber-500/10 border-amber-500/20';
  return 'bg-red-500/10 border-red-500/20';
}

function getScoreCellClass(score: number): string {
  if (score >= 70) return 'text-emerald-400 bg-emerald-500/10';
  if (score >= 50) return 'text-amber-400 bg-amber-500/10';
  return 'text-red-400 bg-red-500/10';
}

function getVerdictBadge(verdict: string) {
  switch (verdict) {
    case 'APPROVED':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
          <CheckCircle2 size={12} /> Approved
        </span>
      );
    case 'REVISION_NEEDED':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20">
          <AlertTriangle size={12} /> Revision
        </span>
      );
    case 'REJECTED':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-red-500/10 text-red-400 border border-red-500/20">
          <XCircle size={12} /> Rejected
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-500/10 text-slate-400 border border-slate-500/20">
          <Clock size={12} /> Pending
        </span>
      );
  }
}

function getSeverityColor(severity: string) {
  switch (severity) {
    case 'critical': return 'text-red-400 bg-red-500/10 border-red-500/20';
    case 'warning': return 'text-amber-400 bg-amber-500/10 border-amber-500/20';
    default: return 'text-blue-400 bg-blue-500/10 border-blue-500/20';
  }
}

export default function GroupReview() {
  const { category } = useParams<{ category: string }>();
  const decodedCategory = decodeURIComponent(category || '');
  const artworks: ExtendedArtwork[] = allCategoryData[decodedCategory] || [];
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedArtwork = artworks.find((a) => a.id === selectedId) || null;

  return (
    <div className="max-w-[1600px] mx-auto space-y-6">
      {/* Back navigation + Title */}
      <div className="flex items-center gap-4">
        <Link
          to="/gallery"
          className="flex items-center justify-center w-10 h-10 rounded-xl glass border border-white/10 hover:border-cyan-500/30 transition-all duration-300 text-slate-400 hover:text-cyan-400"
        >
          <ArrowLeft size={18} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-white">Group Review</h1>
          <p className="text-slate-500 text-sm">
            Reviewing {artworks.length} artworks in <span className="text-cyan-400 font-medium">{decodedCategory}</span>
          </p>
        </div>
      </div>

      {/* Style Guide References */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="glass rounded-xl p-5 border border-white/5"
      >
        <div className="flex items-center gap-2 mb-4">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500/20 to-purple-500/20 flex items-center justify-center">
            <ImageIcon size={16} className="text-cyan-400" />
          </div>
          <h2 className="text-sm font-semibold text-white">
            Style Guide — <span className="bg-gradient-to-r from-cyan-400 to-purple-400 bg-clip-text text-transparent">{decodedCategory}</span>
          </h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {styleGuideRefs.map((ref) => (
            <div key={ref.id} className="group relative rounded-lg overflow-hidden border border-white/5 hover:border-cyan-500/30 transition-all duration-300">
              <div className="aspect-[3/2] bg-dark-bg">
                <img src={ref.url} alt={ref.label} className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity duration-300" />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent flex items-end p-2">
                <span className="text-[10px] text-slate-300 font-medium">{ref.label}</span>
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Split Layout: Artwork Grid + Review Panel */}
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Left: Artwork Grid (60%) */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="lg:w-[60%]"
        >
          <div className="glass rounded-xl p-5 border border-white/5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-slate-300">Artworks</h3>
              <span className="text-xs text-slate-500">{artworks.length} items</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {artworks.map((artwork, i) => (
                <motion.div
                  key={artwork.id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: i * 0.05 }}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setSelectedId(artwork.id === selectedId ? null : artwork.id)}
                  className={`relative cursor-pointer rounded-xl overflow-hidden border-2 transition-all duration-300 ${
                    selectedId === artwork.id
                      ? 'border-transparent shadow-lg shadow-cyan-500/20'
                      : 'border-transparent hover:border-white/10'
                  }`}
                  style={
                    selectedId === artwork.id
                      ? { borderImage: 'linear-gradient(135deg, #06b6d4, #8b5cf6) 1' }
                      : undefined
                  }
                >
                  {/* Gradient border overlay for selected */}
                  {selectedId === artwork.id && (
                    <div className="absolute inset-0 rounded-xl pointer-events-none z-10"
                      style={{
                        background: 'linear-gradient(135deg, rgba(6,182,212,0.15), rgba(139,92,246,0.15))',
                      }}
                    />
                  )}
                  <div className="relative bg-dark-bg/50 backdrop-blur-sm">
                    {/* Image */}
                    <div className="aspect-[4/3] overflow-hidden bg-dark-bg">
                      <img
                        src={artwork.thumbnailUrl || artwork.imageUrl}
                        alt={artwork.title}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    </div>
                    {/* Info bar */}
                    <div className="p-3 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h4 className="text-sm font-semibold text-white truncate">{artwork.title}</h4>
                          <p className="text-xs text-slate-500">{artwork.artistName}</p>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          {artwork.review && (
                            <div className={`flex items-center gap-1 px-2 py-0.5 rounded-md border text-xs font-bold ${getScoreBg(artwork.review.overallScore)}`}>
                              <Star size={10} className="text-amber-400 fill-amber-400" />
                              <span className={getScoreColor(artwork.review.overallScore)}>
                                {artwork.review.overallScore}
                              </span>
                            </div>
                          )}
                          {artwork.review && getVerdictBadge(artwork.review.verdict)}
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Right: Review Detail Panel (40%) */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
          className="lg:w-[40%]"
        >
          <div className="glass rounded-xl border border-white/5 sticky top-6">
            <AnimatePresence mode="wait">
              {selectedArtwork && selectedArtwork.review ? (
                <motion.div
                  key={selectedArtwork.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.25 }}
                  className="p-5 space-y-5"
                >
                  {/* Header */}
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-lg font-bold text-white">{selectedArtwork.title}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">by {selectedArtwork.artistName}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-base font-bold ${getScoreBg(selectedArtwork.review.overallScore)}`}>
                        <Star size={16} className="text-amber-400 fill-amber-400" />
                        <span className={getScoreColor(selectedArtwork.review.overallScore)}>
                          {selectedArtwork.review.overallScore}
                        </span>
                      </div>
                      {getVerdictBadge(selectedArtwork.review.verdict)}
                    </div>
                  </div>

                  {/* Score Breakdown */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Score Breakdown</h4>
                    <div className="space-y-2">
                      {Object.entries(selectedArtwork.review.scores).map(([key, value]) => {
                        const label = key.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase());
                        return (
                          <div key={key} className="flex items-center gap-3">
                            <span className="text-xs text-slate-400 w-32 flex-shrink-0">{label}</span>
                            <div className="flex-1 h-2 rounded-full bg-white/5 overflow-hidden">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${value}%` }}
                                transition={{ duration: 0.6, ease: 'easeOut' }}
                                className={`h-full rounded-full ${
                                  value >= 70 ? 'bg-gradient-to-r from-emerald-500 to-emerald-400' :
                                  value >= 50 ? 'bg-gradient-to-r from-amber-500 to-amber-400' :
                                  'bg-gradient-to-r from-red-500 to-red-400'
                                }`}
                              />
                            </div>
                            <span className={`text-xs font-bold w-8 text-right ${getScoreColor(value)}`}>{value}</span>
                          </div>
                        );
                      })}
                      {selectedArtwork.reviewDetail && (
                        <div className="flex items-center gap-3 pt-1 border-t border-white/5">
                          <span className="text-xs text-slate-400 w-32 flex-shrink-0 font-medium">Game Ready</span>
                          <div className="flex-1 h-2 rounded-full bg-white/5 overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${selectedArtwork.reviewDetail.gameReadyScore}%` }}
                              transition={{ duration: 0.6, ease: 'easeOut' }}
                              className={`h-full rounded-full ${
                                selectedArtwork.reviewDetail.gameReadyScore >= 70 ? 'bg-gradient-to-r from-cyan-500 to-blue-400' :
                                selectedArtwork.reviewDetail.gameReadyScore >= 50 ? 'bg-gradient-to-r from-amber-500 to-amber-400' :
                                'bg-gradient-to-r from-red-500 to-red-400'
                              }`}
                            />
                          </div>
                          <span className={`text-xs font-bold w-8 text-right ${getScoreColor(selectedArtwork.reviewDetail.gameReadyScore)}`}>
                            {selectedArtwork.reviewDetail.gameReadyScore}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Strengths */}
                  {selectedArtwork.reviewDetail && selectedArtwork.reviewDetail.strengths.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-xs font-semibold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                        <Sparkles size={12} /> Strengths
                      </h4>
                      <div className="space-y-2">
                        {selectedArtwork.reviewDetail.strengths.map((s) => (
                          <div key={s.id} className="p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/10">
                            <div className="flex items-start gap-2">
                              <CheckCircle2 size={14} className="text-emerald-400 mt-0.5 flex-shrink-0" />
                              <div>
                                <p className="text-sm font-medium text-emerald-300">{s.title}</p>
                                <p className="text-xs text-slate-400 mt-0.5">{s.description}</p>
                                <span className="text-[10px] text-slate-500 mt-1 inline-block">{s.category}</span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Issues */}
                  {selectedArtwork.reviewDetail && selectedArtwork.reviewDetail.issues.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-xs font-semibold text-red-400 uppercase tracking-wider flex items-center gap-1.5">
                        <Shield size={12} /> Issues
                      </h4>
                      <div className="space-y-2">
                        {selectedArtwork.reviewDetail.issues.map((issue) => (
                          <div key={issue.id} className={`p-3 rounded-lg border ${getSeverityColor(issue.severity).replace('text-', 'border-').replace(/bg-\S+/, '').trim()} bg-white/[0.02]`}>
                            <div className="flex items-start gap-2">
                              <AlertTriangle size={14} className={`mt-0.5 flex-shrink-0 ${
                                issue.severity === 'critical' ? 'text-red-400' :
                                issue.severity === 'warning' ? 'text-amber-400' : 'text-blue-400'
                              }`} />
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <p className="text-sm font-medium text-slate-200">{issue.title}</p>
                                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full border font-medium ${getSeverityColor(issue.severity)}`}>
                                    {issue.severity}
                                  </span>
                                </div>
                                <p className="text-xs text-slate-400 mt-0.5">{issue.description}</p>
                                {issue.suggestion && (
                                  <div className="mt-2 flex items-start gap-1.5">
                                    <ChevronRight size={12} className="text-cyan-400 mt-0.5 flex-shrink-0" />
                                    <p className="text-xs text-cyan-400/80">{issue.suggestion}</p>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </motion.div>
              ) : (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="p-16 text-center"
                >
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-500/10 to-purple-500/10 flex items-center justify-center mx-auto mb-4">
                    <Eye size={24} className="text-slate-500" />
                  </div>
                  <h3 className="text-sm font-semibold text-slate-400">No Artwork Selected</h3>
                  <p className="text-xs text-slate-500 mt-1">Click an artwork to view its review</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </div>

      {/* Summary Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.3 }}
        className="glass rounded-xl border border-white/5 overflow-hidden"
      >
        <div className="p-5 border-b border-white/5">
          <h3 className="text-sm font-semibold text-white">Category Summary</h3>
          <p className="text-xs text-slate-500 mt-0.5">{decodedCategory} artworks score breakdown</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-white/[0.02]">
                <th className="text-left text-xs font-semibold text-slate-400 uppercase tracking-wider px-5 py-3">Artwork</th>
                <th className="text-center text-xs font-semibold text-slate-400 uppercase tracking-wider px-3 py-3">Composition</th>
                <th className="text-center text-xs font-semibold text-slate-400 uppercase tracking-wider px-3 py-3">Color</th>
                <th className="text-center text-xs font-semibold text-slate-400 uppercase tracking-wider px-3 py-3">Style</th>
                <th className="text-center text-xs font-semibold text-slate-400 uppercase tracking-wider px-3 py-3">Technical</th>
                <th className="text-center text-xs font-semibold text-slate-400 uppercase tracking-wider px-3 py-3">Game Ready</th>
                <th className="text-center text-xs font-semibold text-slate-400 uppercase tracking-wider px-3 py-3">Overall</th>
                <th className="text-center text-xs font-semibold text-slate-400 uppercase tracking-wider px-3 py-3">Verdict</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {artworks.map((artwork) => (
                <tr
                  key={artwork.id}
                  className={`transition-colors duration-200 hover:bg-white/[0.02] cursor-pointer ${
                    selectedId === artwork.id ? 'bg-cyan-500/5' : ''
                  }`}
                  onClick={() => setSelectedId(artwork.id === selectedId ? null : artwork.id)}
                >
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg overflow-hidden bg-dark-bg flex-shrink-0">
                        <img src={artwork.thumbnailUrl || artwork.imageUrl} alt="" className="w-full h-full object-cover" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white truncate">{artwork.title}</p>
                        <p className="text-[10px] text-slate-500">{artwork.artistName}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3 text-center">
                    {artwork.review ? (
                      <span className={`inline-block px-2 py-0.5 rounded text-xs font-bold ${getScoreCellClass(artwork.review.scores.composition)}`}>
                        {artwork.review.scores.composition}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-600">--</span>
                    )}
                  </td>
                  <td className="px-3 py-3 text-center">
                    {artwork.review ? (
                      <span className={`inline-block px-2 py-0.5 rounded text-xs font-bold ${getScoreCellClass(artwork.review.scores.colorHarmony)}`}>
                        {artwork.review.scores.colorHarmony}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-600">--</span>
                    )}
                  </td>
                  <td className="px-3 py-3 text-center">
                    {artwork.review ? (
                      <span className={`inline-block px-2 py-0.5 rounded text-xs font-bold ${getScoreCellClass(artwork.review.scores.styleConsistency)}`}>
                        {artwork.review.scores.styleConsistency}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-600">--</span>
                    )}
                  </td>
                  <td className="px-3 py-3 text-center">
                    {artwork.review ? (
                      <span className={`inline-block px-2 py-0.5 rounded text-xs font-bold ${getScoreCellClass(artwork.review.scores.technicalExecution)}`}>
                        {artwork.review.scores.technicalExecution}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-600">--</span>
                    )}
                  </td>
                  <td className="px-3 py-3 text-center">
                    {artwork.reviewDetail ? (
                      <span className={`inline-block px-2 py-0.5 rounded text-xs font-bold ${getScoreCellClass(artwork.reviewDetail.gameReadyScore)}`}>
                        {artwork.reviewDetail.gameReadyScore}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-600">--</span>
                    )}
                  </td>
                  <td className="px-3 py-3 text-center">
                    {artwork.review ? (
                      <span className={`inline-block px-2.5 py-0.5 rounded text-xs font-bold ${getScoreCellClass(artwork.review.overallScore)}`}>
                        {artwork.review.overallScore}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-600">--</span>
                    )}
                  </td>
                  <td className="px-3 py-3 text-center">
                    {artwork.review ? getVerdictBadge(artwork.review.verdict) : getVerdictBadge('PENDING')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>
    </div>
  );
}
