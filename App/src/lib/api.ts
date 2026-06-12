const API_URL = process.env.NEXT_PUBLIC_STRAPI_URL || 'http://localhost:1337/api';

export interface LoginResponse {
  jwt: string;
  user: {
    id: number;
    username: string;
    email: string;
    provider: string;
    confirmed: boolean;
    blocked: boolean;
    createdAt: string;
    updatedAt: string;
    Exp?: number;
  };
}

export interface User {
  id: number;
  username: string;
  email: string;
  provider: string;
  confirmed: boolean;
  blocked: boolean;
  Exp?: number;
}

export const strapiApi = {
  // Login user
  async login(email: string, password: string): Promise<LoginResponse> {
    const response = await fetch(`${API_URL}/auth/local`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        identifier: email,
        password: password,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'Login failed');
    }

    return response.json();
  },

  // Get current user
  async getCurrentUser(token: string): Promise<User> {
    const response = await fetch(`${API_URL}/users/me`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error('Failed to fetch user');
    }

    return response.json();
  },

  // Logout
  logout(): void {
    // Strapi doesn't require a logout endpoint, just clear the token
    localStorage.removeItem('strapiToken');
    localStorage.removeItem('strapiUser');
  },

  // Register user
  async register(username: string, email: string, password: string): Promise<LoginResponse> {
    const response = await fetch(`${API_URL}/auth/local/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        username,
        email,
        password,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'Registration failed');
    }

    return response.json();
  },

  // Add experience points to the user
  async addExp(token: string, amount: number): Promise<{ success: boolean; exp: number }> {
    const response = await fetch(`${API_URL}/ranking/add-exp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ amount }),
    });

    if (!response.ok) {
      throw new Error('Failed to update experience points');
    }

    return response.json();
  },

  // Get ranking list
  async getRanking(token: string): Promise<Array<{ id: number; username: string; Exp: number }>> {
    const response = await fetch(`${API_URL}/ranking`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error('Failed to fetch ranking');
    }

    return response.json();
  },

  // Get user progression (completed lessons and study time)
  async getProgress(token: string): Promise<{ completedLessons: number[]; studyTime: Record<string, number> }> {
    const response = await fetch(`${API_URL}/ranking/progress`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error('Failed to fetch progression');
    }

    return response.json();
  },

  // Update user progression
  async updateProgress(token: string, completedLessons: number[], studyTime: Record<string, number>): Promise<{ success: boolean; completedLessons: number[]; studyTime: Record<string, number> }> {
    const response = await fetch(`${API_URL}/ranking/progress`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ completedLessons, studyTime }),
    });

    if (!response.ok) {
      throw new Error('Failed to update progression');
    }

    return response.json();
  },
};
