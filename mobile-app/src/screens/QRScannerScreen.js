/**
 * QR Scanner Screen Component
 * Implements QR code scanning with camera integration
 */

import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  TextInput,
  Modal,
  Switch,
} from 'react-native';
import QRCodeScanner from 'react-native-qrcode-scanner';
import {check, request, PERMISSIONS, RESULTS} from 'react-native-permissions';
import Geolocation from 'react-native-geolocation-service';
import {qrScannerService} from '../services/QRScannerService';

const QRScannerScreen = ({navigation}) => {
  const [hasPermission, setHasPermission] = useState(false);
  const [scanning, setScanning] = useState(true);
  const [flashOn, setFlashOn] = useState(false);
  const [showManualEntry, setShowManualEntry] = useState(false);
  const [manualQRCode, setManualQRCode] = useState('');
  const [bulkScanMode, setBulkScanMode] = useState(false);
  const [scannedItems, setScannedItems] = useState([]);
  const [currentLocation, setCurrentLocation] = useState(null);

  useEffect(() => {
    checkCameraPermission();
    getCurrentLocation();
  }, []);

  const checkCameraPermission = async () => {
    try {
      const result = await check(PERMISSIONS.ANDROID.CAMERA);
      
      if (result === RESULTS.GRANTED) {
        setHasPermission(true);
      } else {
        const requestResult = await request(PERMISSIONS.ANDROID.CAMERA);
        setHasPermission(requestResult === RESULTS.GRANTED);
      }
    } catch (error) {
      console.error('Permission check failed:', error);
      Alert.alert('Error', 'Failed to check camera permissions');
    }
  };

  const getCurrentLocation = () => {
    Geolocation.getCurrentPosition(
      position => {
        setCurrentLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      error => {
        console.warn('Location error:', error);
      },
      {enableHighAccuracy: true, timeout: 15000, maximumAge: 10000}
    );
  };

  const handleQRCodeRead = async (event) => {
    if (!scanning) return;

    setScanning(false);
    
    try {
      const qrData = event.data;
      await processQRCode(qrData);
    } catch (error) {
      Alert.alert('Error', 'Failed to process QR code');
      setScanning(true);
    }
  };

  const processQRCode = async (qrData) => {
    try {
      // Validate QR code format
      const isValid = await QRService.validateQRCode(qrData);
      
      if (!isValid) {
        Alert.alert('Invalid QR Code', 'This QR code is not recognized as a valid track fitting code');
        setScanning(true);
        return;
      }

      // Parse QR code data
      const fittingData = await QRService.parseQRCode(qrData);
      
      // Add location data
      if (currentLocation) {
        fittingData.scanLocation = currentLocation;
      }
      
      // Add timestamp
      fittingData.scanTimestamp = new Date().toISOString();

      if (bulkScanMode) {
        // Add to bulk scan list
        setScannedItems(prev => [...prev, fittingData]);
        Alert.alert(
          'Scanned Successfully',
          `Added ${fittingData.fitting_id} to batch. Total: ${scannedItems.length + 1}`,
          [
            {text: 'Continue Scanning', onPress: () => setScanning(true)},
            {text: 'View Details', onPress: () => navigateToDetails(fittingData)},
          ]
        );
      } else {
        // Single scan mode - navigate to details
        navigateToDetails(fittingData);
      }
    } catch (error) {
      Alert.alert('Processing Error', error.message);
      setScanning(true);
    }
  };

  const navigateToDetails = (fittingData) => {
    navigation.navigate('FittingDetails', {fittingData});
  };

  const handleManualEntry = async () => {
    if (!manualQRCode.trim()) {
      Alert.alert('Error', 'Please enter a QR code');
      return;
    }

    try {
      await processQRCode(manualQRCode.trim());
      setShowManualEntry(false);
      setManualQRCode('');
    } catch (error) {
      Alert.alert('Error', 'Invalid QR code format');
    }
  };

  const handleBulkScanComplete = () => {
    if (scannedItems.length === 0) {
      Alert.alert('No Items', 'No items have been scanned yet');
      return;
    }

    Alert.alert(
      'Bulk Scan Complete',
      `${scannedItems.length} items scanned. Process batch?`,
      [
        {text: 'Cancel', style: 'cancel'},
        {text: 'Process', onPress: processBulkScan},
      ]
    );
  };

  const processBulkScan = async () => {
    try {
      await QRService.processBulkScan(scannedItems);
      Alert.alert('Success', 'Bulk scan processed successfully');
      setScannedItems([]);
      setBulkScanMode(false);
      navigation.goBack();
    } catch (error) {
      Alert.alert('Error', 'Failed to process bulk scan');
    }
  };

  if (!hasPermission) {
    return (
      <View style={styles.permissionContainer}>
        <Text style={styles.permissionText}>
          Camera permission is required to scan QR codes
        </Text>
        <TouchableOpacity 
          style={styles.permissionButton} 
          onPress={checkCameraPermission}
        >
          <Text style={styles.permissionButtonText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <QRCodeScanner
        onRead={handleQRCodeRead}
        flashMode={flashOn ? 'torch' : 'off'}
        reactivate={scanning}
        reactivateTimeout={2000}
        showMarker={true}
        markerStyle={styles.marker}
        cameraStyle={styles.camera}
        topContent={
          <View style={styles.topContent}>
            <Text style={styles.instructionText}>
              {bulkScanMode 
                ? `Bulk Scan Mode - ${scannedItems.length} items scanned`
                : 'Position QR code within the frame'
              }
            </Text>
          </View>
        }
        bottomContent={
          <View style={styles.bottomContent}>
            {/* Flash Toggle */}
            <TouchableOpacity 
              style={styles.controlButton}
              onPress={() => setFlashOn(!flashOn)}
            >
              <Text style={styles.controlButtonText}>
                💡 Flash: {flashOn ? 'ON' : 'OFF'}
              </Text>
            </TouchableOpacity>

            {/* Manual Entry */}
            <TouchableOpacity 
              style={styles.controlButton}
              onPress={() => setShowManualEntry(true)}
            >
              <Text style={styles.controlButtonText}>📱 Manual Entry</Text>
            </TouchableOpacity>

            {/* Bulk Scan Toggle */}
            <View style={styles.bulkScanContainer}>
              <Text style={styles.bulkScanLabel}>📚 Bulk Scan:</Text>
              <Switch
                value={bulkScanMode}
                onValueChange={setBulkScanMode}
                trackColor={{false: '#767577', true: '#81b0ff'}}
                thumbColor={bulkScanMode ? '#1976D2' : '#f4f3f4'}
              />
            </View>

            {/* Bulk Scan Complete Button */}
            {bulkScanMode && scannedItems.length > 0 && (
              <TouchableOpacity 
                style={styles.completeButton}
                onPress={handleBulkScanComplete}
              >
                <Text style={styles.completeButtonText}>
                  Complete Batch ({scannedItems.length})
                </Text>
              </TouchableOpacity>
            )}

            {/* Location Info */}
            <Text style={styles.locationText}>
              📍 Location: {currentLocation ? 'Auto-detected' : 'Detecting...'}
            </Text>
          </View>
        }
      />

      {/* Manual Entry Modal */}
      <Modal
        visible={showManualEntry}
        transparent={true}
        animationType="slide"
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Manual QR Code Entry</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Enter QR code data"
              value={manualQRCode}
              onChangeText={setManualQRCode}
              multiline
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={styles.modalButton}
                onPress={() => setShowManualEntry(false)}
              >
                <Text style={styles.modalButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.modalButton, styles.modalPrimaryButton]}
                onPress={handleManualEntry}
              >
                <Text style={[styles.modalButtonText, styles.modalPrimaryButtonText]}>
                  Process
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  camera: {
    height: '70%',
  },
  marker: {
    borderColor: '#1976D2',
    borderWidth: 2,
  },
  topContent: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  instructionText: {
    color: '#fff',
    fontSize: 16,
    textAlign: 'center',
  },
  bottomContent: {
    flex: 1,
    backgroundColor: '#000',
    padding: 20,
    alignItems: 'center',
  },
  controlButton: {
    backgroundColor: '#1976D2',
    borderRadius: 8,
    padding: 12,
    marginVertical: 5,
    minWidth: 150,
    alignItems: 'center',
  },
  controlButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  bulkScanContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 10,
  },
  bulkScanLabel: {
    color: '#fff',
    fontSize: 14,
    marginRight: 10,
  },
  completeButton: {
    backgroundColor: '#4CAF50',
    borderRadius: 8,
    padding: 15,
    marginTop: 10,
    minWidth: 200,
    alignItems: 'center',
  },
  completeButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  locationText: {
    color: '#ccc',
    fontSize: 12,
    marginTop: 10,
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  permissionText: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
    color: '#666',
  },
  permissionButton: {
    backgroundColor: '#1976D2',
    borderRadius: 8,
    padding: 15,
  },
  permissionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    width: '100%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    minHeight: 80,
    textAlignVertical: 'top',
    marginBottom: 20,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalButton: {
    flex: 1,
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 5,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  modalPrimaryButton: {
    backgroundColor: '#1976D2',
    borderColor: '#1976D2',
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  modalPrimaryButtonText: {
    color: '#fff',
  },
});

export default QRScannerScreen;
