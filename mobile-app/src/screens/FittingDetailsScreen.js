/**
 * Fitting Details Screen
 * Displays detailed information about railway track fittings
 */

import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Alert,
  Dimensions,
} from 'react-native';
import {qrService} from '../services/QRService';

const {width, height} = Dimensions.get('window');

const FittingDetailsScreen = ({route, navigation}) => {
  const {fittingData} = route.params || {};
  const [fitting, setFitting] = useState(fittingData || null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!fitting && route.params?.qrCode) {
      loadFittingFromQR(route.params.qrCode);
    }
  }, []);

  const loadFittingFromQR = async (qrCode) => {
    setLoading(true);
    try {
      const fittingData = await QRService.processFittingQR(qrCode);
      setFitting(fittingData);
    } catch (error) {
      Alert.alert('Error', 'Failed to load fitting details');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  const navigateToInspection = () => {
    navigation.navigate('Inspection', {fitting});
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <Text>Loading fitting details...</Text>
      </View>
    );
  }

  if (!fitting) {
    return (
      <View style={styles.centered}>
        <Text>No fitting data available</Text>
        <TouchableOpacity
          style={styles.button}
          onPress={() => navigation.goBack()}>
          <Text style={styles.buttonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{fitting.name || 'Track Fitting'}</Text>
        <Text style={styles.subtitle}>Part No: {fitting.partNumber}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Basic Information</Text>
        <View style={styles.infoRow}>
          <Text style={styles.label}>Type:</Text>
          <Text style={styles.value}>{fitting.type}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.label}>Material:</Text>
          <Text style={styles.value}>{fitting.material}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.label}>Weight:</Text>
          <Text style={styles.value}>{fitting.weight} kg</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.label}>Dimensions:</Text>
          <Text style={styles.value}>{fitting.dimensions}</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quality Status</Text>
        <View style={styles.statusContainer}>
          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor:
                  fitting.qualityStatus === 'Approved' ? '#4CAF50' : '#FF9800',
              },
            ]}>
            <Text style={styles.statusText}>{fitting.qualityStatus}</Text>
          </View>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.label}>Last Inspection:</Text>
          <Text style={styles.value}>
            {fitting.lastInspection || 'Not inspected'}
          </Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.label}>Defects Found:</Text>
          <Text style={styles.value}>{fitting.defectsCount || 0}</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Location & Tracking</Text>
        <View style={styles.infoRow}>
          <Text style={styles.label}>Location:</Text>
          <Text style={styles.value}>{fitting.location}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.label}>Zone:</Text>
          <Text style={styles.value}>{fitting.zone}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.label}>Installation Date:</Text>
          <Text style={styles.value}>{fitting.installationDate}</Text>
        </View>
      </View>

      <View style={styles.actionButtons}>
        <TouchableOpacity
          style={[styles.button, styles.primaryButton]}
          onPress={navigateToInspection}>
          <Text style={styles.buttonText}>Start Inspection</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.button, styles.secondaryButton]}
          onPress={() => navigation.navigate('Inventory', {fitting})}>
          <Text style={[styles.buttonText, styles.secondaryButtonText]}>
            View Inventory
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  header: {
    backgroundColor: '#2196F3',
    padding: 20,
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 16,
    color: 'white',
    opacity: 0.9,
  },
  section: {
    backgroundColor: 'white',
    margin: 10,
    padding: 15,
    borderRadius: 8,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    paddingBottom: 5,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  label: {
    fontSize: 16,
    color: '#666',
    flex: 1,
  },
  value: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
    flex: 2,
    textAlign: 'right',
  },
  statusContainer: {
    alignItems: 'center',
    marginBottom: 15,
  },
  statusBadge: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
  },
  statusText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  actionButtons: {
    padding: 20,
    gap: 10,
  },
  button: {
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 8,
    alignItems: 'center',
  },
  primaryButton: {
    backgroundColor: '#4CAF50',
  },
  secondaryButton: {
    backgroundColor: 'white',
    borderWidth: 2,
    borderColor: '#2196F3',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
  },
  secondaryButtonText: {
    color: '#2196F3',
  },
});

export default FittingDetailsScreen;
