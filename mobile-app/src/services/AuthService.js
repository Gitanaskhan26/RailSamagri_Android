/**
 * Authentication Service
 * Handles user authentication, OTP verification, and JWT token management
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import EncryptedStorage from 'react-native-encrypted-storage';
import {apiService} from './APIService';

class AuthenticationService {
  constructor() {
    this.baseUrl = 'https://api.railway-track-fittings.gov.in/v1';
    this.tokenKey = 'jwt_token';
    this.refreshTokenKey = 'refresh_token';
    this.userKey = 'user_data';
  }

  /**
   * User login with username and password
   */
  async login(username, password) {
    try {
      const response = await APIService.post('/auth/login', {
        username,
        password,
        deviceInfo: await this.getDeviceInfo(),
      });

      if (response.data.requiresOtp) {
        // Store temporary session for OTP verification
        await AsyncStorage.setItem('temp_session', response.data.tempToken);
        return {
          requiresOtp: true,
          message: 'OTP sent to registered mobile number',
        };
      }

      // Store tokens and user data
      await this.storeAuthData(response.data);
      
      return {
        success: true,
        user: response.data.user,
      };
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Login failed');
    }
  }

  /**
   * Verify OTP after login
   */
  async verifyOtp(otp) {
    try {
      const tempToken = await AsyncStorage.getItem('temp_session');
      
      if (!tempToken) {
        throw new Error('Session expired. Please login again.');
      }

      const response = await APIService.post('/auth/verify-otp', {
        otp,
        tempToken,
      });

      // Store tokens and user data
      await this.storeAuthData(response.data);
      
      // Clear temporary session
      await AsyncStorage.removeItem('temp_session');

      return {
        success: true,
        user: response.data.user,
      };
    } catch (error) {
      throw new Error(error.response?.data?.message || 'OTP verification failed');
    }
  }

  /**
   * Refresh JWT token
   */
  async refreshToken() {
    try {
      const refreshToken = await EncryptedStorage.getItem(this.refreshTokenKey);
      
      if (!refreshToken) {
        throw new Error('No refresh token available');
      }

      const response = await APIService.post('/auth/refresh-token', {
        refreshToken,
      });

      // Update stored tokens
      await EncryptedStorage.setItem(this.tokenKey, response.data.token);
      await EncryptedStorage.setItem(this.refreshTokenKey, response.data.refreshToken);

      return response.data.token;
    } catch (error) {
      // If refresh fails, clear all auth data
      await this.logout();
      throw new Error('Session expired. Please login again.');
    }
  }

  /**
   * Get current JWT token
   */
  async getToken() {
    try {
      return await EncryptedStorage.getItem(this.tokenKey);
    } catch (error) {
      return null;
    }
  }

  /**
   * Check if user is authenticated
   */
  async checkAuthStatus() {
    try {
      const token = await this.getToken();
      const user = await this.getCurrentUser();
      
      if (!token || !user) {
        return false;
      }

      // Validate token with server
      const response = await APIService.get('/auth/validate', {
        headers: { Authorization: `Bearer ${token}` },
      });

      return response.data.valid;
    } catch (error) {
      // Token might be expired, try to refresh
      try {
        await this.refreshToken();
        return true;
      } catch (refreshError) {
        return false;
      }
    }
  }

  /**
   * Get current user data
   */
  async getCurrentUser() {
    try {
      const userData = await AsyncStorage.getItem(this.userKey);
      return userData ? JSON.parse(userData) : null;
    } catch (error) {
      return null;
    }
  }

  /**
   * Logout user
   */
  async logout() {
    try {
      const token = await this.getToken();
      
      if (token) {
        // Notify server about logout
        await APIService.post('/auth/logout', {}, {
          headers: { Authorization: `Bearer ${token}` },
        });
      }
    } catch (error) {
      // Even if server logout fails, clear local data
      console.warn('Server logout failed:', error.message);
    } finally {
      // Clear all stored auth data
      await Promise.all([
        EncryptedStorage.removeItem(this.tokenKey),
        EncryptedStorage.removeItem(this.refreshTokenKey),
        AsyncStorage.removeItem(this.userKey),
        AsyncStorage.removeItem('temp_session'),
      ]);
    }
  }

  /**
   * Store authentication data securely
   */
  async storeAuthData(authData) {
    await Promise.all([
      EncryptedStorage.setItem(this.tokenKey, authData.token),
      EncryptedStorage.setItem(this.refreshTokenKey, authData.refreshToken),
      AsyncStorage.setItem(this.userKey, JSON.stringify(authData.user)),
    ]);
  }

  /**
   * Get device information for security
   */
  async getDeviceInfo() {
    const {DeviceInfo} = require('react-native-device-info');
    
    return {
      deviceId: await DeviceInfo.getUniqueId(),
      deviceName: await DeviceInfo.getDeviceName(),
      systemVersion: DeviceInfo.getSystemVersion(),
      appVersion: DeviceInfo.getVersion(),
      platform: DeviceInfo.getSystemName(),
    };
  }

  /**
   * Check user permissions for specific actions
   */
  async hasPermission(permission) {
    try {
      const user = await this.getCurrentUser();
      
      if (!user || !user.permissions) {
        return false;
      }

      return user.permissions.includes(permission) || user.role === 'admin';
    } catch (error) {
      return false;
    }
  }

  /**
   * Get user role
   */
  async getUserRole() {
    try {
      const user = await this.getCurrentUser();
      return user?.role || 'guest';
    } catch (error) {
      return 'guest';
    }
  }
}

export const authService = new AuthenticationService();
