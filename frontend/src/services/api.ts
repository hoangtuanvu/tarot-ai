import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:6868';
const API_URL = `${API_BASE}/api/v1/tarot-ai`;
const AUTH_TOKEN_KEY = 'auth_token';

class APIClient {
  constructor() {
    this.client = axios.create({
      baseURL: API_URL,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      }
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

  private handleExpiredToken() {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem('user_data');
    // Optionally redirect to login or reload
    window.location.reload();
  }
}

export const apiClient = new APIClient();