import { getApiKey } from '../pages/Settings';

const API_URL = 'http://localhost:3001';

export interface ReviewRequest {
  artworkImage: string; // base64 data URL
  projectContext: {
    name: string;
    styleName: string;
    styleDescription: string;
    colorPalette: string[];
    moodTags: string[];
    artDirectionGuidelines: {
      proportions: string;
      lineStyle: string;
      rendering: string;
      colorRules: string[];
      compositionRules: string[];
      doNots: string[];
    };
    customNotes: string;
    category: string;
  };
  referenceImages?: string[];
}

export interface ReviewResponse {
  overallScore: number;
  verdict: 'APPROVED' | 'REVISION_NEEDED' | 'REJECTED';
  scores: {
    composition: number;
    colorLighting: number;
    styleConsistency: number;
    technicalQuality: number;
    gameReadiness: number;
  };
  issues: Array<{
    title: string;
    description: string;
    severity: 'critical' | 'warning' | 'info';
    category: string;
    suggestion: string;
  }>;
  strengths: Array<{
    title: string;
    description: string;
    category: string;
  }>;
  summary: string;
}

export async function requestReview(data: ReviewRequest): Promise<ReviewResponse> {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error('No API key configured. Go to Settings to add your Claude API key.');
  }

  const res = await fetch(`${API_URL}/api/review`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...data, apiKey }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Review failed' }));
    throw new Error(err.message || 'Review failed');
  }
  return res.json();
}
