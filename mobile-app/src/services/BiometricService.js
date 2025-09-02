/**
 * Biometric Authentication Service
 * Handles fingerprint and face recognition authentication
 */

import ReactNativeBiometrics from 'react-native-biometrics';
import { Alert, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

class BiometricService {
  constructor() {
    this.isSupported = false;
    this.biometryType = null;
    this.isEnabled = false;
    this.rnBiometrics = new ReactNativeBiometrics();
  }

  // Initialize biometric service
  async initialize() {
    try {
      const { available, biometryType } = await this.rnBiometrics.isSensorAvailable();
      
      this.isSupported = available;
      this.biometryType = biometryType;
      
      if (this.isSupported) {
        console.log(`Biometric authentication supported: ${this.biometryType}`);
        
        // Check if biometric authentication is enabled
        const enabled = await AsyncStorage.getItem('biometricEnabled');
        this.isEnabled = enabled === 'true';
      }
      
      return {
        isSupported: this.isSupported,
        biometryType: this.biometryType,
        isEnabled: this.isEnabled,
      };
    } catch (error) {
      console.error('Error initializing biometric service:', error);
      this.isSupported = false;
      this.biometryType = null;
      this.isEnabled = false;
      
      return {
        isSupported: false,
        biometryType: null,
        isEnabled: false,
        error: error.message,
      };
    }
  }

  // Check if biometrics are supported
  async checkSupport() {
    try {
      const supported = await TouchID.isSupported();
      return {
        isSupported: !!supported,
        biometryType: typeof supported === 'string' ? supported : 'TouchID',
      };
    } catch (error) {
      return {
        isSupported: false,
        biometryType: null,
        error: error.message,
      };
    }
  }

  // Enable biometric authentication
  async enableBiometric() {
    try {
      if (!this.isSupported) {
        throw new Error('Biometric authentication is not supported on this device');
      }

      // Test biometric authentication first
      const success = await this.authenticate('Enable biometric authentication');
      
      if (success) {
        await AsyncStorage.setItem('biometricEnabled', 'true');
        this.isEnabled = true;
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('Error enabling biometric authentication:', error);
      throw error;
    }
  }

  // Disable biometric authentication
  async disableBiometric() {
    try {
      await AsyncStorage.setItem('biometricEnabled', 'false');
      this.isEnabled = false;
      return true;
    } catch (error) {
      console.error('Error disabling biometric authentication:', error);
      throw error;
    }
  }

  // Authenticate user with biometrics
  async authenticate(reason = 'Authenticate to access the app') {
    try {
      if (!this.isSupported) {
        throw new Error('Biometric authentication is not supported');
      }

      if (!this.isEnabled) {
        throw new Error('Biometric authentication is not enabled');
      }

      const { success } = await this.rnBiometrics.simplePrompt({
        promptMessage: reason,
        cancelButtonText: 'Cancel',
      });

      if (success) {
        console.log('Biometric authentication successful');
        return true;
      } else {
        console.log('Biometric authentication cancelled');
        return false;
      }
    } catch (error) {
      console.error('Biometric authentication failed:', error);
      
      // Handle specific error cases
      this.handleAuthenticationError(error);
      return false;
    }
  }

  // Handle authentication errors
  handleAuthenticationError(error) {
    let errorMessage = 'Authentication failed';
    let shouldShowAlert = true;

    switch (error.name) {
      case 'LAErrorUserCancel':
      case 'UserCancel':
        errorMessage = 'Authentication was cancelled by user';
        shouldShowAlert = false;
        break;
      
      case 'LAErrorUserFallback':
      case 'UserFallback':
        errorMessage = 'User selected fallback authentication method';
        shouldShowAlert = false;
        break;
      
      case 'LAErrorSystemCancel':
      case 'SystemCancel':
        errorMessage = 'Authentication was cancelled by system';
        break;
      
      case 'LAErrorBiometryNotAvailable':
      case 'BiometryNotAvailable':
        errorMessage = 'Biometric authentication is not available';
        break;
      
      case 'LAErrorBiometryNotEnrolled':
      case 'BiometryNotEnrolled':
        errorMessage = 'No biometric authentication methods are enrolled';
        break;
      
      case 'LAErrorBiometryLockout':
      case 'BiometryLockout':
        errorMessage = 'Biometric authentication is locked. Please try again later.';
        break;
      
      case 'LAErrorAuthenticationFailed':
      case 'AuthenticationFailed':
        errorMessage = 'Authentication failed. Please try again.';
        break;
      
      default:
        errorMessage = error.message || 'Authentication failed';
    }

    if (shouldShowAlert) {
      Alert.alert(
        'Authentication Error',
        errorMessage,
        [{ text: 'OK' }]
      );
    }

    return errorMessage;
  }

  // Quick authentication for app unlock
  async quickAuth() {
    try {
      if (!this.isEnabled) {
        return false;
      }

      return await this.authenticate('Unlock Railway Fittings App');
    } catch (error) {
      console.error('Quick authentication failed:', error);
      return false;
    }
  }

  // Authenticate for sensitive operations
  async authenticateForOperation(operation = 'sensitive operation') {
    try {
      return await this.authenticate(`Authenticate to ${operation}`);
    } catch (error) {
      console.error(`Authentication failed for ${operation}:`, error);
      return false;
    }
  }

  // Get biometric type string for UI
  getBiometricTypeString() {
    switch (this.biometryType) {
      case 'FaceID':
        return 'Face ID';
      case 'TouchID':
        return 'Touch ID';
      case 'Fingerprint':
        return 'Fingerprint';
      case 'Face':
        return 'Face Recognition';
      default:
        return 'Biometric Authentication';
    }
  }

  // Get appropriate icon name for biometric type
  getBiometricIcon() {
    switch (this.biometryType) {
      case 'FaceID':
      case 'Face':
        return 'face-recognition';
      case 'TouchID':
      case 'Fingerprint':
        return 'fingerprint';
      default:
        return 'security';
    }
  }

  // Check if biometric is available and enabled
  isAvailable() {
    return this.isSupported && this.isEnabled;
  }

  // Reset biometric settings
  async reset() {
    try {
      await AsyncStorage.removeItem('biometricEnabled');
      this.isEnabled = false;
      console.log('Biometric settings reset');
      return true;
    } catch (error) {
      console.error('Error resetting biometric settings:', error);
      return false;
    }
  }

  // Get current status
  getStatus() {
    return {
      isSupported: this.isSupported,
      biometryType: this.biometryType,
      isEnabled: this.isEnabled,
      displayName: this.getBiometricTypeString(),
      iconName: this.getBiometricIcon(),
      isAvailable: this.isAvailable(),
    };
  }
}

export const biometricService = new BiometricService();
