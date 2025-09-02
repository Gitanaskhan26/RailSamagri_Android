/**
 * Inspection Screen
 * Quality inspection interface for railway track fittings
 */

import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  TextInput,
  Image,
} from 'react-native';
import {databaseService} from '../services/DatabaseService';

const InspectionScreen = ({route, navigation}) => {
  const {fitting} = route.params || {};
  const [inspection, setInspection] = useState({
    fittingId: fitting?.id,
    inspectorId: null,
    date: new Date().toISOString().split('T')[0],
    visualInspection: '',
    dimensionalCheck: '',
    defectsFound: [],
    overallStatus: 'Pending',
    notes: '',
    images: [],
  });

  const [defectTypes] = useState([
    'Crack',
    'Corrosion',
    'Wear',
    'Deformation',
    'Missing Parts',
    'Improper Installation',
    'Other',
  ]);

  const updateInspection = (field, value) => {
    setInspection(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const toggleDefect = (defectType) => {
    setInspection(prev => ({
      ...prev,
      defectsFound: prev.defectsFound.includes(defectType)
        ? prev.defectsFound.filter(d => d !== defectType)
        : [...prev.defectsFound, defectType],
    }));
  };

  const saveInspection = async () => {
    try {
      if (!inspection.visualInspection.trim()) {
        Alert.alert('Error', 'Please complete visual inspection notes');
        return;
      }

      const finalStatus = inspection.defectsFound.length > 0 ? 'Rejected' : 'Approved';
      const finalInspection = {
        ...inspection,
        overallStatus: finalStatus,
        completedAt: new Date().toISOString(),
      };

      await DatabaseService.saveInspection(finalInspection);
      
      Alert.alert(
        'Success',
        `Inspection completed. Status: ${finalStatus}`,
        [
          {
            text: 'OK',
            onPress: () => navigation.navigate('Dashboard'),
          },
        ]
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to save inspection');
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Quality Inspection</Text>
        <Text style={styles.subtitle}>
          {fitting?.name} - {fitting?.partNumber}
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Visual Inspection</Text>
        <TextInput
          style={styles.textArea}
          multiline
          numberOfLines={4}
          placeholder="Describe visual inspection findings..."
          value={inspection.visualInspection}
          onChangeText={(text) => updateInspection('visualInspection', text)}
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Dimensional Check</Text>
        <TextInput
          style={styles.textArea}
          multiline
          numberOfLines={3}
          placeholder="Record dimensional measurements..."
          value={inspection.dimensionalCheck}
          onChangeText={(text) => updateInspection('dimensionalCheck', text)}
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Defects Found</Text>
        <View style={styles.defectGrid}>
          {defectTypes.map((defect) => (
            <TouchableOpacity
              key={defect}
              style={[
                styles.defectButton,
                inspection.defectsFound.includes(defect) && styles.defectSelected,
              ]}
              onPress={() => toggleDefect(defect)}>
              <Text
                style={[
                  styles.defectText,
                  inspection.defectsFound.includes(defect) && styles.defectTextSelected,
                ]}>
                {defect}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Additional Notes</Text>
        <TextInput
          style={styles.textArea}
          multiline
          numberOfLines={3}
          placeholder="Additional observations or recommendations..."
          value={inspection.notes}
          onChangeText={(text) => updateInspection('notes', text)}
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Current Status</Text>
        <View style={styles.statusContainer}>
          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor:
                  inspection.defectsFound.length === 0 ? '#4CAF50' : '#FF5722',
              },
            ]}>
            <Text style={styles.statusText}>
              {inspection.defectsFound.length === 0 ? 'APPROVED' : 'REJECTED'}
            </Text>
          </View>
          {inspection.defectsFound.length > 0 && (
            <Text style={styles.defectSummary}>
              {inspection.defectsFound.length} defect(s) found
            </Text>
          )}
        </View>
      </View>

      <View style={styles.actionButtons}>
        <TouchableOpacity
          style={[styles.button, styles.saveButton]}
          onPress={saveInspection}>
          <Text style={styles.buttonText}>Complete Inspection</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.button, styles.cancelButton]}
          onPress={() => navigation.goBack()}>
          <Text style={[styles.buttonText, styles.cancelButtonText]}>
            Cancel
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
  header: {
    backgroundColor: '#FF9800',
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
  },
  textArea: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    textAlignVertical: 'top',
  },
  defectGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  defectButton: {
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: 'white',
  },
  defectSelected: {
    backgroundColor: '#FF5722',
    borderColor: '#FF5722',
  },
  defectText: {
    fontSize: 14,
    color: '#666',
  },
  defectTextSelected: {
    color: 'white',
    fontWeight: 'bold',
  },
  statusContainer: {
    alignItems: 'center',
  },
  statusBadge: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 25,
    marginBottom: 10,
  },
  statusText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  defectSummary: {
    fontSize: 14,
    color: '#FF5722',
    fontWeight: '500',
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
  saveButton: {
    backgroundColor: '#4CAF50',
  },
  cancelButton: {
    backgroundColor: 'white',
    borderWidth: 2,
    borderColor: '#999',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
  },
  cancelButtonText: {
    color: '#999',
  },
});

export default InspectionScreen;
