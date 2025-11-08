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
    const response = await this.client.get(endpoint, {
      headers: this.getAuthHeaders()
    });
    return response.data;
  }

  async post<T = any>(endpoint: string, data: any): Promise<T> {
    const response = await this.client.post(endpoint, data, {
      headers: this.getAuthHeaders()
    });
    return response.data;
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
}

export const apiClient = new APIClient();