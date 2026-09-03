import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:6868';
const API_URL = `${API_BASE}/api/v1/tarot-ai`;
const AUTH_TOKEN_KEY = 'auth_token';

/**
 * FastAPI validation errors return `detail` as an array of objects (not a
 * string). Reading that straight into React state and rendering `{error}`
 * throws "Objects are not valid as a React child" and white-screens the UI.
 * This normalizes any error shape to a safe string for display.
 */
export function extractErrorMessage(err: any, fallback: string): string {
  const detail = err?.response?.data?.detail;
  return typeof detail === 'string' ? detail : fallback;
}

/**
 * Resolve local asset paths (e.g. /uploads/... or /images/...) to an absolute
 * URL by prepending the API base. External URLs (http/https) are returned as-is.
 * This is needed in dev where Vite (port 3000) and FastAPI (port 6868) are
 * separate servers — the browser must fetch static assets from the backend.
 */
export function resolveAssetUrl(url: string | null | undefined): string {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('//')) {
    return url;
  }
  // Local asset path served by the backend (/uploads/, /images/)
  return `${API_BASE}${url}`;
}

class APIClient {
  constructor() {
    this.client = axios.create({
      baseURL: API_URL,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      }
    });

    // Forward the browser's IANA timezone on every request so the backend
    // can compute "today" against the user's local midnight (fixes
    // daily-card / numerology / today's-journey reset bugs in non-UTC tz).
    this.client.interceptors.request.use((config) => {
      try {
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
        if (tz) {
          config.headers['X-Timezone'] = tz;
        }
      } catch {
        // Intl may be unavailable in old browsers — ignore.
      }
      return config;
    });
  }

  // Helper to get auth headers
  private getAuthHeaders() {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    return token ? { 'Authorization': `Bearer ${token}` } : {};
  }

  async get<T = any>(endpoint: string): Promise<T> {
    try {
      const response = await this.client.get(endpoint, {
        headers: this.getAuthHeaders()
      });
      return response.data;
    } catch (error: any) {
      if (error.response?.status === 401) {
        this.handleExpiredToken();
      }
      throw error;
    }
  }

  async post<T = any>(endpoint: string, data: any): Promise<T> {
    try {
      const response = await this.client.post(endpoint, data, {
        headers: this.getAuthHeaders()
      });
      return response.data;
    } catch (error: any) {
      if (error.response?.status === 401) {
        this.handleExpiredToken();
      }
      throw error;
    }
  }

  async put<T = any>(endpoint: string, data: any): Promise<T> {
    try {
      const response = await this.client.put(endpoint, data, {
        headers: this.getAuthHeaders()
      });
      return response.data;
    } catch (error: any) {
      if (error.response?.status === 401) {
        this.handleExpiredToken();
      }
      throw error;
    }
  }

  async delete<T = any>(endpoint: string): Promise<T> {
    try {
      const response = await this.client.delete(endpoint, {
        headers: this.getAuthHeaders()
      });
      return response.data;
    } catch (error: any) {
      if (error.response?.status === 401) {
        this.handleExpiredToken();
      }
      throw error;
    }
  }

  async upload<T = any>(endpoint: string, formData: FormData): Promise<T> {
    try {
      const response = await this.client.post(endpoint, formData, {
        headers: {
          ...this.getAuthHeaders(),
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error: any) {
      if (error.response?.status === 401) {
        this.handleExpiredToken();
      }
      throw error;
    }
  }

  // Numerology endpoints
  async getNumerologyProfile() {
    return this.get('/numerology/profile');
  }

  async createNumerologyProfile(data: { full_name: string; birth_date: string }) {
    return this.post('/numerology/profile', data);
  }

  async getTodayReading() {
    return this.get('/numerology/reading/today');
  }

  async getFullNumerology() {
    return this.get('/numerology/full');
  }

  async trackNumerologyAction(data: {
    reading_id: number;
    action_type: string;
    action_context: string;
  }) {
    return this.post('/numerology/action', data);
  }

  // Compatibility endpoints
  async calculateCompatibility(data: {
    relationship_type: string;
    their_birth_date: string;
    language?: string;
  }) {
    return this.post('/numerology/compatibility', data);
  }

  async getCompatibilityHistory(limit: number = 10, offset: number = 0) {
    return this.get(`/numerology/compatibility/history?limit=${limit}&offset=${offset}`);
  }

  async getCompatibilityById(readingId: number) {
    return this.get(`/numerology/compatibility/${readingId}`);
  }

  async deleteCompatibility(readingId: number) {
    const response = await this.client.delete(`/numerology/compatibility/${readingId}`, {
      headers: this.getAuthHeaders()
    });
    return response.data;
  }

  async createCompatibilityShareLink(readingId: number): Promise<{
    share_token: string;
    share_url: string;
    expires_at: string;
  }> {
    return this.post(`/numerology/compatibility/${readingId}/share`, {});
  }

  async getSharedCompatibility(shareToken: string) {
    return this.get(`/numerology/compatibility/share/${shareToken}`);
  }

  // Articles (public)
  async getArticles(params?: {
    lang?: 'vi' | 'en';
    category?: string;
    featured?: boolean;
    limit?: number;
    offset?: number;
  }) {
    const search = new URLSearchParams();
    if (params?.lang) search.set('lang', params.lang);
    if (params?.category) search.set('category', params.category);
    if (typeof params?.featured === 'boolean') search.set('featured', String(params.featured));
    if (typeof params?.limit === 'number') search.set('limit', String(params.limit));
    if (typeof params?.offset === 'number') search.set('offset', String(params.offset));

    const query = search.toString();
    return this.get(`/articles${query ? `?${query}` : ''}`);
  }

  async getArticleBySlug(slug: string, lang: 'vi' | 'en' = 'vi') {
    return this.get(`/articles/${slug}?lang=${lang}`);
  }

  // Articles (admin)
  async adminListArticles() {
    return this.get('/admin/articles');
  }

  async adminCreateArticle(data: any) {
    return this.post('/admin/articles', data);
  }

  async adminUpdateArticle(articleId: number, data: any) {
    return this.put(`/admin/articles/${articleId}`, data);
  }

  async adminDeleteArticle(articleId: number) {
    return this.delete(`/admin/articles/${articleId}`);
  }

  async adminUploadArticleImage(file: File): Promise<{ image_url: string }> {
    const formData = new FormData();
    formData.append('file', file);
    return this.upload('/admin/articles/upload-image', formData);
  }

  async adminGenerateArticle(data: {
    template: string;
    keywords: string;
    category: string;
    target_language: 'vi' | 'en' | 'both';
    tone: string;
    length: string;
  }): Promise<{
    title_vi: string;
    title_en: string;
    excerpt_vi: string;
    excerpt_en: string;
    content_vi: string;
    content_en: string;
    suggested_slug: string;
    read_time_minutes: number;
    suggested_cover_image_url?: string | null;
    focus_keyword_vi?: string;
    focus_keyword_en?: string;
    suggested_tags?: string[];
  }> {
    return this.post('/admin/articles/generate', data);
  }

  private handleExpiredToken() {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem('user_data');
  }
}

export const apiClient = new APIClient();