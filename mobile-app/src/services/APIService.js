/**
 * API Service
 * Handles all backend API communications
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

class APIService {
  constructor() {
    this.baseURL = __DEV__ 
      ? 'http://10.0.2.2:3000/api' // Android emulator
      : 'https://your-production-api.com/api';
    this.token = null;
  }

  // Initialize the service
  async initialize() {
    try {
      this.token = await AsyncStorage.getItem('authToken');
      console.log('API Service initialized');
    } catch (error) {
      console.error('Failed to initialize API Service:', error);
    }
  }

  // Set authentication token
  setToken(token) {
    this.token = token;
    AsyncStorage.setItem('authToken', token);
  }

  // Clear authentication token
  clearToken() {
    this.token = null;
    AsyncStorage.removeItem('authToken');
  }

  // Get default headers
  getHeaders() {
    const headers = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    return headers;
  }

  // Generic API request method
  async request(endpoint, options = {}) {
    try {
      const url = `${this.baseURL}${endpoint}`;
      const config = {
        headers: this.getHeaders(),
        ...options,
      };

      console.log(`API Request: ${config.method || 'GET'} ${url}`);

      const response = await fetch(url, config);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || `HTTP error! status: ${response.status}`);
      }

      return data;
    } catch (error) {
      console.error(`API Error (${endpoint}):`, error);
      
      // Handle network errors gracefully
      if (error.message === 'Network request failed') {
        throw new Error('Network connection failed. Please check your internet connection.');
      }
      
      throw error;
    }
  }

  // Authentication APIs
  async login(credentials) {
    try {
      const response = await this.request('/auth/login', {
        method: 'POST',
        body: JSON.stringify(credentials),
      });

      if (response.token) {
        this.setToken(response.token);
      }

      return response;
    } catch (error) {
      console.error('Login failed:', error);
      throw error;
    }
  }

  async logout() {
    try {
      await this.request('/auth/logout', {
        method: 'POST',
      });
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      this.clearToken();
    }
  }

  async refreshToken() {
    try {
      const response = await this.request('/auth/refresh', {
        method: 'POST',
      });

      if (response.token) {
        this.setToken(response.token);
      }

      return response;
    } catch (error) {
      console.error('Token refresh failed:', error);
      this.clearToken();
      throw error;
    }
  }

  // User APIs
  async getCurrentUser() {
    return this.request('/auth/me');
  }

  async updateProfile(userData) {
    return this.request('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(userData),
    });
  }

  // Fittings APIs
  async getFittings(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    const endpoint = queryString ? `/fittings?${queryString}` : '/fittings';
    return this.request(endpoint);
  }

  async getFittingById(id) {
    return this.request(`/fittings/${id}`);
  }

  async getFittingByPartNumber(partNumber) {
    return this.request(`/fittings/part/${partNumber}`);
  }

  async createFitting(fittingData) {
    return this.request('/fittings', {
      method: 'POST',
      body: JSON.stringify(fittingData),
    });
  }

  async updateFitting(id, fittingData) {
    return this.request(`/fittings/${id}`, {
      method: 'PUT',
      body: JSON.stringify(fittingData),
    });
  }

  async deleteFitting(id) {
    return this.request(`/fittings/${id}`, {
      method: 'DELETE',
    });
  }

  // Inspections APIs
  async getInspections(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    const endpoint = queryString ? `/inspections?${queryString}` : '/inspections';
    return this.request(endpoint);
  }

  async getInspectionById(id) {
    return this.request(`/inspections/${id}`);
  }

  async createInspection(inspectionData) {
    return this.request('/inspections', {
      method: 'POST',
      body: JSON.stringify(inspectionData),
    });
  }

  async updateInspection(id, inspectionData) {
    return this.request(`/inspections/${id}`, {
      method: 'PUT',
      body: JSON.stringify(inspectionData),
    });
  }

  async submitInspection(id) {
    return this.request(`/inspections/${id}/submit`, {
      method: 'POST',
    });
  }

  // Inventory APIs
  async getInventory(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    const endpoint = queryString ? `/inventory?${queryString}` : '/inventory';
    return this.request(endpoint);
  }

  async getInventoryById(id) {
    return this.request(`/inventory/${id}`);
  }

  async updateInventoryQuantity(id, quantity) {
    return this.request(`/inventory/${id}/quantity`, {
      method: 'PUT',
      body: JSON.stringify({ quantity }),
    });
  }

  async createInventoryItem(itemData) {
    return this.request('/inventory', {
      method: 'POST',
      body: JSON.stringify(itemData),
    });
  }

  // Analytics APIs
  async getAnalytics(timeRange = 'week') {
    return this.request(`/analytics?timeRange=${timeRange}`);
  }

  async getInspectionAnalytics(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    const endpoint = queryString ? `/analytics/inspections?${queryString}` : '/analytics/inspections';
    return this.request(endpoint);
  }

  async getInventoryAnalytics() {
    return this.request('/analytics/inventory');
  }

  async getQualityTrends(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    const endpoint = queryString ? `/analytics/quality?${queryString}` : '/analytics/quality';
    return this.request(endpoint);
  }

  // Reports APIs
  async generateReport(reportType, params = {}) {
    return this.request('/reports/generate', {
      method: 'POST',
      body: JSON.stringify({
        type: reportType,
        parameters: params,
      }),
    });
  }

  async getReportStatus(reportId) {
    return this.request(`/reports/${reportId}/status`);
  }

  async downloadReport(reportId) {
    return this.request(`/reports/${reportId}/download`);
  }

  // File upload APIs
  async uploadImage(imageData, type = 'inspection') {
    try {
      const formData = new FormData();
      formData.append('image', {
        uri: imageData.uri,
        type: imageData.type || 'image/jpeg',
        name: imageData.fileName || 'image.jpg',
      });
      formData.append('type', type);

      const response = await fetch(`${this.baseURL}/upload/image`, {
        method: 'POST',
        headers: {
          'Authorization': this.token ? `Bearer ${this.token}` : undefined,
          'Content-Type': 'multipart/form-data',
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Upload failed');
      }

      return data;
    } catch (error) {
      console.error('Image upload failed:', error);
      throw error;
    }
  }

  // Sync APIs (for offline functionality)
  async syncData(syncData) {
    return this.request('/sync', {
      method: 'POST',
      body: JSON.stringify(syncData),
    });
  }

  async getServerTime() {
    return this.request('/sync/time');
  }

  // Health check
  async healthCheck() {
    try {
      const response = await fetch(`${this.baseURL}/health`);
      return response.ok;
    } catch (error) {
      console.error('Health check failed:', error);
      return false;
    }
  }

  // Test connection
  async testConnection() {
    try {
      await this.healthCheck();
      return {
        success: true,
        message: 'Connection successful',
      };
    } catch (error) {
      return {
        success: false,
        message: error.message || 'Connection failed',
      };
    }
  }

  // Batch operations
  async batchRequest(requests) {
    return this.request('/batch', {
      method: 'POST',
      body: JSON.stringify({ requests }),
    });
  }

  // Search APIs
  async search(query, type = 'all') {
    return this.request(`/search?q=${encodeURIComponent(query)}&type=${type}`);
  }

  async searchFittings(query) {
    return this.request(`/search/fittings?q=${encodeURIComponent(query)}`);
  }

  async searchInventory(query) {
    return this.request(`/search/inventory?q=${encodeURIComponent(query)}`);
  }
}

export const apiService = new APIService();
