class ApiClient {
  private baseURL = (import.meta.env.VITE_API_BASE_URL as string) || this.deriveFromAdminIp();
  
  private deriveFromAdminIp(): string {
    const ip = import.meta.env.VITE_ADMIN_IP as string | undefined;
    if (ip && ip.length > 0) {
      return `http://${ip}:8000`;
    }
    // Fallback to current origin for dev if env not set
    if (typeof window !== 'undefined') {
      const { protocol, hostname } = window.location;
      const base = `${protocol}//${hostname}:8000`;
      return base;
    }
    return 'http://localhost:8000';
  }
  private token: string | null = null;
  private cache = new Map<string, { data: any; timestamp: number; ttl: number }>();
  private pendingRequests = new Map<string, Promise<any>>();

  setAuthToken(token: string | null) {
    this.token = token;
  }

  private async request(endpoint: string, options: RequestInit = {}, useCache: boolean = false, ttl: number = 30000) {
    const url = `${this.baseURL}${endpoint}`;
    
    // Check cache for GET requests
    if (useCache && options.method === undefined) {
      const cached = this.cache.get(url);
      if (cached && Date.now() - cached.timestamp < cached.ttl) {
        return cached.data;
      }
    }
    
    // Prevent duplicate requests
    if (this.pendingRequests.has(url)) {
      return this.pendingRequests.get(url);
    }
    
    const headers = {
      'Content-Type': 'application/json',
      ...(this.token && { Authorization: `Bearer ${this.token}` }),
      ...options.headers,
    };

    const requestPromise = fetch(url, { ...options, headers })
      .then(async response => {
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ message: 'Network error' }));
          const message = (errorData && (errorData.detail || errorData.message)) || `HTTP error! status: ${response.status}`;
          throw new Error(message);
        }
        return response.json();
      })
      .then(data => {
        // Cache GET requests
        if (useCache && options.method === undefined) {
          this.cache.set(url, { data, timestamp: Date.now(), ttl });
        }
        return data;
      })
      .finally(() => {
        // Remove from pending requests
        this.pendingRequests.delete(url);
      });
    
    // Store pending request
    this.pendingRequests.set(url, requestPromise);
    
    return requestPromise;
  }


  // Auth methods
  async login(username: string, password: string) {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
  }

  async register(username: string, password: string) {
    return this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
  }

  async getCurrentUser() {
    return this.request('/me');
  }

  // Questions methods
  async getQuestions() {
    return this.request('/questions', {}, true, 10000); // 10 second cache
  }

  async getQuestion(id: string) {
    return this.request(`/questions/${id}`, {}, true, 30000); // 30 second cache
  }

  async submitAnswer(questionId: string, answer: string) {
    return this.request(`/questions/${questionId}/submit`, {
      method: 'POST',
      body: JSON.stringify({ answer }),
    });
  }

  async getHint(questionId: string) {
    return this.request(`/questions/${questionId}/hint`, {
      method: 'POST',
    });
  }

  // Leaderboard methods
  async getLeaderboard() {
    return this.request('/leaderboard', {}, true, 5000); // 5 second cache
  }

  // Meta puzzle methods
  async getMetaStatus() {
    return this.request('/meta');
  }

  async submitMetaAnswer(submission: string) {
    return this.request('/meta/submit', {
      method: 'POST',
      body: JSON.stringify({ submission }),
    });
  }
  
  // Admin methods
  async getAdminQuestions() {
    return this.request('/admin/questions');
  }
  async getEventStatus() {
    return this.request('/admin/event/status');
  }

  async getCompetitionStatus() {
    return this.request('/competition/status');
  }

  async getAdminStats() {
    return this.request('/admin/stats');
  }

  async getAdminActivity(limit: number = 20) {
    return this.request(`/admin/activity?limit=${limit}`);
  }
  async createQuestion(question: any) {
    return this.request('/admin/questions', {
      method: 'POST',
      body: JSON.stringify(question),
    });
  }

  async updateQuestion(id: string, question: any) {
    return this.request(`/admin/questions/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(question),
    });
  }

  async deleteQuestion(id: string) {
    return this.request(`/admin/questions/${id}`, {
      method: 'DELETE',
    });
  }

  // Admin event controls
  async startEvent() {
    return this.request('/admin/event/start', { method: 'POST' });
  }

  async stopEvent() {
    return this.request('/admin/event/stop', { method: 'POST' });
  }

  async getAdminUsers() {
    return this.request('/admin/users');
  }

  async blockUser(userId: number) {
    return this.request(`/admin/users/${userId}/block`, { method: 'POST' });
  }

  async unblockUser(userId: number) {
    return this.request(`/admin/users/${userId}/unblock`, { method: 'POST' });
  }
}

export const api = new ApiClient();