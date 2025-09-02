/**
 * QR Service
 * Handles QR code parsing, validation, and processing
 */

import {databaseService} from './DatabaseService';
import {apiService} from './APIService';
import {offlineService} from './OfflineService';

class QRCodeService {
  constructor() {
    this.qrPattern = /^[A-Z]{2}\d{4}\d{9}$/; // Pattern: EC2024001234567
  }

  /**
   * Validate QR code format
   */
  async validateQRCode(qrData) {
    try {
      // Check if it's a valid track fitting QR code
      if (typeof qrData !== 'string' || qrData.length < 10) {
        return false;
      }

      // Try to parse the QR code
      const parsed = await this.parseQRCode(qrData);
      return parsed !== null;
    } catch (error) {
      return false;
    }
  }

  /**
   * Parse QR code data structure
   * Format: Base64 encoded JSON with fitting information
   */
  async parseQRCode(qrData) {
    try {
      let fittingInfo;

      // Try to parse as base64 encoded JSON first
      try {
        const decoded = Buffer.from(qrData, 'base64').toString('utf-8');
        fittingInfo = JSON.parse(decoded);
      } catch (e) {
        // If base64 fails, try direct JSON parsing
        try {
          fittingInfo = JSON.parse(qrData);
        } catch (e2) {
          // If JSON fails, treat as plain fitting ID
          fittingInfo = {
            fid: qrData,
            typ: '1', // Default to elastic clip
            vid: 'UNKNOWN',
            bat: 'UNKNOWN',
            mfg: new Date().toISOString().slice(0, 10).replace(/-/g, ''),
            sup: new Date().toISOString().slice(0, 10).replace(/-/g, ''),
            war: '60',
            grd: 'R260',
            chk: 'CALC'
          };
        }
      }

      // Validate checksum if present
      if (fittingInfo.chk && fittingInfo.chk !== 'CALC') {
        const calculatedChecksum = this.calculateChecksum(fittingInfo);
        if (calculatedChecksum !== fittingInfo.chk) {
          throw new Error('Invalid QR code checksum');
        }
      }

      // Convert abbreviated data to full format
      const fullData = this.expandFittingData(fittingInfo);
      
      // Fetch additional data from database/API
      const completeData = await this.fetchFittingDetails(fullData.fitting_id);
      
      return {
        ...fullData,
        ...completeData,
        qr_scan_time: new Date().toISOString(),
      };
    } catch (error) {
      throw new Error(`QR code parsing failed: ${error.message}`);
    }
  }

  /**
   * Expand abbreviated QR data to full format
   */
  expandFittingData(qrInfo) {
    const fittingTypes = {
      '1': 'elastic_clip',
      '2': 'liner', 
      '3': 'rail_pad',
      '4': 'sleeper'
    };

    return {
      fitting_id: qrInfo.fid,
      fitting_type: fittingTypes[qrInfo.typ] || 'unknown',
      vendor_id: qrInfo.vid,
      batch_number: qrInfo.bat,
      manufacturing_date: this.parseDate(qrInfo.mfg),
      supply_date: this.parseDate(qrInfo.sup),
      warranty_period: parseInt(qrInfo.war) || 60,
      material_grade: qrInfo.grd,
      checksum: qrInfo.chk,
    };
  }

  /**
   * Fetch additional fitting details from database or API
   */
  async fetchFittingDetails(fittingId) {
    try {
      // Try local database first
      let fittingData = await DatabaseService.getFitting(fittingId);
      
      if (!fittingData) {
        // If not in local DB, try API
        const isOnline = await OfflineService.isOnline();
        
        if (isOnline) {
          try {
            const response = await APIService.get(`/fittings/${fittingId}`);
            fittingData = response.data;
            
            // Cache in local database
            await DatabaseService.cacheFitting(fittingData);
          } catch (apiError) {
            // API failed, return minimal data
            console.warn('API fetch failed:', apiError.message);
          }
        }
      }

      return fittingData || {
        status: 'unknown',
        current_location: 'Unknown',
        last_inspection: null,
        quality_score: null,
        installation_date: null,
      };
    } catch (error) {
      console.error('Failed to fetch fitting details:', error);
      return {};
    }
  }

  /**
   * Process bulk scan data
   */
  async processBulkScan(scannedItems) {
    try {
      const results = {
        processed: 0,
        failed: 0,
        errors: [],
      };

      for (const item of scannedItems) {
        try {
          // Validate each item
          await this.validateScannedItem(item);
          
          // Store in local database
          await DatabaseService.storeScanResult(item);
          
          results.processed++;
        } catch (error) {
          results.failed++;
          results.errors.push({
            fitting_id: item.fitting_id,
            error: error.message,
          });
        }
      }

      // Queue for sync if online
      const isOnline = await OfflineService.isOnline();
      if (isOnline) {
        await this.syncBulkScanToServer(scannedItems);
      } else {
        await OfflineService.queueBulkScan(scannedItems);
      }

      return results;
    } catch (error) {
      throw new Error(`Bulk scan processing failed: ${error.message}`);
    }
  }

  /**
   * Validate scanned item data
   */
  async validateScannedItem(item) {
    if (!item.fitting_id) {
      throw new Error('Missing fitting ID');
    }

    if (!item.fitting_type || !['elastic_clip', 'liner', 'rail_pad', 'sleeper'].includes(item.fitting_type)) {
      throw new Error('Invalid fitting type');
    }

    if (!item.scanLocation) {
      throw new Error('Missing scan location');
    }

    return true;
  }

  /**
   * Sync bulk scan data to server
   */
  async syncBulkScanToServer(scannedItems) {
    try {
      const response = await APIService.post('/scans/bulk', {
        scans: scannedItems,
        timestamp: new Date().toISOString(),
      });

      return response.data;
    } catch (error) {
      // If sync fails, queue for later
      await OfflineService.queueBulkScan(scannedItems);
      throw error;
    }
  }

  /**
   * Calculate checksum for QR data validation
   */
  calculateChecksum(qrInfo) {
    const data = `${qrInfo.fid}${qrInfo.typ}${qrInfo.vid}${qrInfo.bat}${qrInfo.mfg}`;
    let hash = 0;
    
    for (let i = 0; i < data.length; i++) {
      const char = data.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    
    return Math.abs(hash).toString(16).toUpperCase().slice(0, 4);
  }

  /**
   * Parse date from YYYYMMDD format
   */
  parseDate(dateString) {
    if (!dateString || dateString.length !== 8) {
      return null;
    }

    const year = dateString.slice(0, 4);
    const month = dateString.slice(4, 6);
    const day = dateString.slice(6, 8);

    return `${year}-${month}-${day}`;
  }

  /**
   * Generate QR code data (for testing/admin purposes)
   */
  generateQRCode(fittingData) {
    const qrInfo = {
      fid: fittingData.fitting_id,
      typ: this.getFittingTypeCode(fittingData.fitting_type),
      vid: fittingData.vendor_id,
      bat: fittingData.batch_number,
      mfg: fittingData.manufacturing_date.replace(/-/g, ''),
      sup: fittingData.supply_date.replace(/-/g, ''),
      war: fittingData.warranty_period.toString(),
      grd: fittingData.material_grade,
    };

    // Calculate and add checksum
    qrInfo.chk = this.calculateChecksum(qrInfo);

    // Encode as base64 JSON
    const jsonString = JSON.stringify(qrInfo);
    return Buffer.from(jsonString).toString('base64');
  }

  /**
   * Get fitting type code for QR generation
   */
  getFittingTypeCode(fittingType) {
    const typeCodes = {
      'elastic_clip': '1',
      'liner': '2',
      'rail_pad': '3',
      'sleeper': '4'
    };

    return typeCodes[fittingType] || '1';
  }

  /**
   * Get scan statistics
   */
  async getScanStatistics(timeframe = 'today') {
    try {
      return await DatabaseService.getScanStats(timeframe);
    } catch (error) {
      console.error('Failed to get scan statistics:', error);
      return {
        total_scans: 0,
        successful_scans: 0,
        failed_scans: 0,
        unique_fittings: 0,
      };
    }
  }
}

export const qrService = new QRCodeService();
