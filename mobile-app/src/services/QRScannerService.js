/**
 * QR Scanner Service
 * Handles QR code scanning functionality with camera integration
 */

import { PermissionsAndroid, Platform, Alert } from 'react-native';
import {check, request, PERMISSIONS, RESULTS} from 'react-native-permissions';

class QRScannerService {
  constructor() {
    this.cameraRef = null;
    this.isScanning = false;
  }

  // Request camera permissions
  async requestCameraPermission() {
    try {
      if (Platform.OS === 'android') {
        const permission = PERMISSIONS.ANDROID.CAMERA;
        const result = await request(permission);
        return result === RESULTS.GRANTED;
      } else {
        const permission = PERMISSIONS.IOS.CAMERA;
        const result = await request(permission);
        return result === RESULTS.GRANTED;
      }
    } catch (error) {
      console.error('Error requesting camera permission:', error);
      return false;
    }
  }

  // Check if camera permission is granted
  async hasCameraPermission() {
    try {
      if (Platform.OS === 'android') {
        const permission = PERMISSIONS.ANDROID.CAMERA;
        const result = await check(permission);
        return result === RESULTS.GRANTED;
      } else {
        const permission = PERMISSIONS.IOS.CAMERA;
        const result = await check(permission);
        return result === RESULTS.GRANTED;
      }
    } catch (error) {
      console.error('Error checking camera permission:', error);
      return false;
    }
  }

  // Set camera reference
  setCameraRef(ref) {
    this.cameraRef = ref;
  }

  // Start scanning
  startScanning() {
    this.isScanning = true;
  }

  // Stop scanning
  stopScanning() {
    this.isScanning = false;
  }

  // Process scanned QR code
  async processQRCode(data, onSuccess, onError) {
    if (!this.isScanning) {
      return;
    }

    try {
      // Stop scanning to prevent multiple reads
      this.stopScanning();

      // Parse QR code data
      const parsedData = this.parseQRData(data);
      
      if (parsedData) {
        console.log('QR Code scanned successfully:', parsedData);
        
        // Call success callback
        if (onSuccess) {
          onSuccess(parsedData);
        }
      } else {
        throw new Error('Invalid QR code format');
      }
    } catch (error) {
      console.error('Error processing QR code:', error);
      
      if (onError) {
        onError(error);
      } else {
        Alert.alert(
          'QR Code Error',
          'Unable to process the scanned QR code. Please try again.',
          [
            {
              text: 'OK',
              onPress: () => this.startScanning(), // Restart scanning
            },
          ]
        );
      }
    }
  }

  // Parse QR code data
  parseQRData(data) {
    try {
      // Try to parse as JSON first (for structured data)
      const jsonData = JSON.parse(data);
      
      // Validate required fields for railway fitting QR codes
      if (jsonData.partNumber && jsonData.type) {
        return {
          type: 'fitting',
          partNumber: jsonData.partNumber,
          name: jsonData.name || 'Unknown Fitting',
          fittingType: jsonData.type,
          material: jsonData.material,
          weight: jsonData.weight,
          dimensions: jsonData.dimensions,
          location: jsonData.location,
          zone: jsonData.zone,
          installationDate: jsonData.installationDate,
          batchNumber: jsonData.batchNumber,
          manufacturer: jsonData.manufacturer,
          rawData: data,
        };
      }
      
      // Check for inventory QR codes
      if (jsonData.itemCode && jsonData.quantity !== undefined) {
        return {
          type: 'inventory',
          itemCode: jsonData.itemCode,
          partNumber: jsonData.partNumber || jsonData.itemCode,
          name: jsonData.name || 'Unknown Item',
          quantity: jsonData.quantity,
          location: jsonData.location,
          batchNumber: jsonData.batchNumber,
          expiryDate: jsonData.expiryDate,
          rawData: data,
        };
      }
      
      return null;
    } catch (error) {
      // If not JSON, try to parse as plain text patterns
      return this.parseTextQRData(data);
    }
  }

  // Parse plain text QR codes
  parseTextQRData(data) {
    try {
      // Pattern 1: PART:RJ-001|TYPE:Joint|NAME:Rail Joint
      if (data.includes('PART:') && data.includes('|')) {
        const parts = data.split('|');
        const parsedData = {
          type: 'fitting',
          rawData: data,
        };
        
        parts.forEach(part => {
          const [key, value] = part.split(':');
          if (key && value) {
            switch (key.toUpperCase()) {
              case 'PART':
              case 'PARTNUMBER':
                parsedData.partNumber = value;
                break;
              case 'TYPE':
                parsedData.fittingType = value;
                break;
              case 'NAME':
                parsedData.name = value;
                break;
              case 'LOCATION':
                parsedData.location = value;
                break;
              case 'ZONE':
                parsedData.zone = value;
                break;
              case 'MATERIAL':
                parsedData.material = value;
                break;
              case 'WEIGHT':
                parsedData.weight = parseFloat(value);
                break;
              case 'DIMENSIONS':
                parsedData.dimensions = value;
                break;
            }
          }
        });
        
        if (parsedData.partNumber) {
          return parsedData;
        }
      }
      
      // Pattern 2: Simple part number (RJ-001, FP-002, etc.)
      const partNumberPattern = /^[A-Z]{1,3}-\d{3,4}$/;
      if (partNumberPattern.test(data.trim())) {
        return {
          type: 'fitting',
          partNumber: data.trim(),
          name: 'Unknown Fitting',
          fittingType: 'Unknown',
          rawData: data,
        };
      }
      
      // Pattern 3: URL or complex string containing part number
      const urlPartMatch = data.match(/part[=:]([A-Z]{1,3}-\d{3,4})/i);
      if (urlPartMatch) {
        return {
          type: 'fitting',
          partNumber: urlPartMatch[1],
          name: 'Unknown Fitting',
          fittingType: 'Unknown',
          rawData: data,
        };
      }
      
      return null;
    } catch (error) {
      console.error('Error parsing text QR data:', error);
      return null;
    }
  }

  // Validate fitting data
  validateFittingData(data) {
    const requiredFields = ['partNumber'];
    const optionalFields = ['name', 'fittingType', 'material', 'location', 'zone'];
    
    // Check required fields
    for (const field of requiredFields) {
      if (!data[field]) {
        return {
          isValid: false,
          error: `Missing required field: ${field}`,
        };
      }
    }
    
    // Validate part number format
    const partNumberPattern = /^[A-Z]{1,3}-\d{3,4}$/;
    if (!partNumberPattern.test(data.partNumber)) {
      return {
        isValid: false,
        error: 'Invalid part number format. Expected format: XX-001 or XXX-0001',
      };
    }
    
    return {
      isValid: true,
      data: data,
    };
  }

  // Get camera settings for optimal QR scanning
  getCameraSettings() {
    return {
      type: 'back',
      flashMode: 'auto',
      captureAudio: false,
    };
  }

  // Generate QR code data for a fitting
  generateFittingQRData(fitting) {
    const qrData = {
      partNumber: fitting.partNumber,
      name: fitting.name,
      type: fitting.type,
      material: fitting.material,
      weight: fitting.weight,
      dimensions: fitting.dimensions,
      location: fitting.location,
      zone: fitting.zone,
      installationDate: fitting.installationDate,
      batchNumber: fitting.batchNumber,
      manufacturer: fitting.manufacturer,
      timestamp: new Date().toISOString(),
    };
    
    return JSON.stringify(qrData);
  }

  // Generate simple text QR code
  generateSimpleQRData(partNumber, name, type) {
    return `PART:${partNumber}|NAME:${name}|TYPE:${type}|TIMESTAMP:${new Date().toISOString()}`;
  }
}

export const qrScannerService = new QRScannerService();
