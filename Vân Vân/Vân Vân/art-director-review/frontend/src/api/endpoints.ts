import apiClient from './client';

// ─── Types ───────────────────────────────────────────────────────────
export interface User {
  id: string;
  name: string;
  email: string;
  role: 'artist' | 'lead' | 'director' | 'admin';
  avatar?: string;
}

export interface Artwork {
  id: string;
  title: string;
  description?: string;
  imageUrl: string;
  thumbnailUrl?: string;
  category: string;
  status: 'PENDING' | 'APPROVED' | 'REVISION_NEEDED' | 'REJECTED';
  projectId?: string;
  projectName?: string;
  artistId: string;
  artistName: string;
  createdAt: string;
  updatedAt: string;
  review?: Review;
}

export interface ReviewScore {
  composition: number;
  colorHarmony: number;
  technicalExecution: number;
  creativity: number;
  styleConsistency: number;
}

export interface ReviewIssue {
  id: string;
  title: string;
  description: string;
  severity: 'critical' | 'warning' | 'info';
  category: string;
  suggestion: string;
}

export interface ReviewStrength {
  id: string;
  title: string;
  description: string;
  category: string;
}

export interface Review {
  id: string;
  artworkId: string;
  overallScore: number;
  verdict: 'APPROVED' | 'REVISION_NEEDED' | 'REJECTED';
  scores: ReviewScore;
  strengths: string[];
  issues: string[];
  suggestions: string[];
  summary: string;
  createdAt: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  genre: string;
  styleName: string;
  styleDescription: string;
  colorPalette: string[];
  moodTags: string[];
  categories: Array<{ id: string; name: string; description?: string }>;
  artDirectionGuidelines: {
    proportions: string;
    lineStyle: string;
    rendering: string;
    colorRules: string[];
    compositionRules: string[];
    doNots: string[];
  };
  customNotes: string;
  referenceImages: Array<{ id: string; url: string; category: string; description?: string }>;
  artworkCount: number;
  approvedCount: number;
  pendingCount: number;
  averageScore: number;
  createdAt: string;
}

export interface StyleGuideImage {
  id: string;
  imageUrl: string;
  category: string;
  description?: string;
  uploadedBy: string;
  createdAt: string;
}

export interface DashboardStats {
  totalArtworks: number;
  approved: number;
  pendingReview: number;
  averageScore: number;
  recentReviews: (Review & { artworkTitle: string; artworkThumbnail: string })[];
  recentUploads: Artwork[];
}

export interface Comment {
  id: string;
  artworkId: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  content: string;
  createdAt: string;
}

// ─── Auth ────────────────────────────────────────────────────────────
export const authApi = {
  login: (email: string, password: string) =>
    apiClient.post<{ token: string; user: User }>('/auth/login', { email, password }),

  register: (data: { name: string; email: string; password: string; role: string }) =>
    apiClient.post<{ token: string; user: User }>('/auth/register', data),

  me: () => apiClient.get<User>('/auth/me'),
};

// ─── Artworks ────────────────────────────────────────────────────────
export const artworksApi = {
  list: (params?: {
    category?: string;
    status?: string;
    search?: string;
    sort?: string;
    page?: number;
    limit?: number;
  }) => apiClient.get<{ artworks: Artwork[]; total: number }>('/artworks', { params }),

  getById: (id: string) => apiClient.get<Artwork>(`/artworks/${id}`),

  upload: (formData: FormData) =>
    apiClient.post<Artwork>('/artworks', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  delete: (id: string) => apiClient.delete(`/artworks/${id}`),

  updateStatus: (id: string, status: string) =>
    apiClient.patch<Artwork>(`/artworks/${id}/status`, { status }),
};

// ─── Reviews ─────────────────────────────────────────────────────────
export const reviewsApi = {
  getByArtwork: (artworkId: string) =>
    apiClient.get<Review>(`/artworks/${artworkId}/review`),

  requestReview: (artworkId: string) =>
    apiClient.post<Review>(`/artworks/${artworkId}/review`),

  requestGroupReview: (category: string) =>
    apiClient.post(`/reviews/group/${category}`),
};

// ─── Style Guide ─────────────────────────────────────────────────────
export const styleGuideApi = {
  list: (category?: string) =>
    apiClient.get<StyleGuideImage[]>('/style-guide', { params: { category } }),

  upload: (formData: FormData) =>
    apiClient.post<StyleGuideImage>('/style-guide', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  delete: (id: string) => apiClient.delete(`/style-guide/${id}`),
};

// ─── Projects ────────────────────────────────────────────────────────
export const projectsApi = {
  list: () => apiClient.get<Project[]>('/projects'),

  getById: (id: string) => apiClient.get<Project>(`/projects/${id}`),

  create: (data: { name: string; description?: string }) =>
    apiClient.post<Project>('/projects', data),
};

// ─── Dashboard ───────────────────────────────────────────────────────
export const dashboardApi = {
  getStats: () => apiClient.get<DashboardStats>('/dashboard/stats'),
};

// ─── Comments ────────────────────────────────────────────────────────
export const commentsApi = {
  list: (artworkId: string) =>
    apiClient.get<Comment[]>(`/artworks/${artworkId}/comments`),

  create: (artworkId: string, content: string) =>
    apiClient.post<Comment>(`/artworks/${artworkId}/comments`, { content }),

  delete: (artworkId: string, commentId: string) =>
    apiClient.delete(`/artworks/${artworkId}/comments/${commentId}`),
};
