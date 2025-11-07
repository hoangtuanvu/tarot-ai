import axios from 'axios';

const API_URL = 'https://your-api-url.com/api'; // Thay đổi thành URL của bạn

class APIClient {
  constructor() {
    this.client = axios.create({
      baseURL: API_URL,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
        // Thêm các header khác nếu cần
      }
    });
  }

  // Phương thức GET chung
  async get(endpoint: string) {
    const response = await this.client.get(endpoint);
    return response.data;
  }

  // Phương thức POST chung
  async post(endpoint: string, data: any) {
    const response = await this.client.post(endpoint, data);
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