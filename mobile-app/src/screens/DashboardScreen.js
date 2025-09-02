/**
 * Dashboard Screen Component
 * Main navigation hub with statistics and quick actions
 */

import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  Alert,
} from 'react-native';
import {dashboardService} from '../services/DashboardService';
import {offlineService} from '../services/OfflineService';

const DashboardScreen = ({navigation}) => {
  const [stats, setStats] = useState({
    todayScans: 0,
    passedInspections: 0,
    failedInspections: 0,
    stockLevel: 'Loading...',
    pendingSync: 0,
  });
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    loadDashboardData();
    checkNetworkStatus();
  }, []);

  const loadDashboardData = async () => {
    try {
      const dashboardData = await DashboardService.getTodayStats();
      setStats(dashboardData);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    }
  };

  const checkNetworkStatus = async () => {
    const online = await OfflineService.isOnline();
    setIsOnline(online);
  };

  const handleQRScan = () => {
    navigation.navigate('QRScanner');
  };

  const handleInspection = () => {
    navigation.navigate('Inspection');
  };

  const handleInventory = () => {
    navigation.navigate('Inventory');
  };

  const handleAnalytics = () => {
    navigation.navigate('Analytics');
  };

  const handleSync = async () => {
    if (!isOnline) {
      Alert.alert('No Internet', 'Please check your internet connection');
      return;
    }

    try {
      await OfflineService.syncPendingData();
      loadDashboardData();
      Alert.alert('Success', 'Data synchronized successfully');
    } catch (error) {
      Alert.alert('Sync Failed', error.message);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        {/* Network Status */}
        <View style={[styles.statusBar, isOnline ? styles.online : styles.offline]}>
          <Text style={styles.statusText}>
            {isOnline ? '🟢 Online' : '🔴 Offline'}
            {!isOnline && stats.pendingSync > 0 && ` • ${stats.pendingSync} pending sync`}
          </Text>
          {!isOnline && stats.pendingSync > 0 && (
            <TouchableOpacity onPress={handleSync} style={styles.syncButton}>
              <Text style={styles.syncButtonText}>Sync</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Statistics Cards */}
        <View style={styles.statsContainer}>
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>{stats.todayScans}</Text>
              <Text style={styles.statLabel}>📊 Today's Scans</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={[styles.statNumber, {color: '#4CAF50'}]}>
                {stats.passedInspections}
              </Text>
              <Text style={styles.statLabel}>✅ Passed</Text>
            </View>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={[styles.statNumber, {color: '#F44336'}]}>
                {stats.failedInspections}
              </Text>
              <Text style={styles.statLabel}>❌ Failed</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>📦 Stock Level</Text>
              <Text style={[
                styles.stockStatus,
                stats.stockLevel === 'Low' ? {color: '#FF9800'} :
                stats.stockLevel === 'Critical' ? {color: '#F44336'} : {color: '#4CAF50'}
              ]}>
                {stats.stockLevel}
              </Text>
            </View>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.actionsContainer}>
          <TouchableOpacity style={styles.primaryAction} onPress={handleQRScan}>
            <Text style={styles.primaryActionText}>🔍 SCAN QR CODE</Text>
          </TouchableOpacity>

          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.actionButton} onPress={handleInspection}>
              <Text style={styles.actionIcon}>📋</Text>
              <Text style={styles.actionText}>INSPECT</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionButton} onPress={handleAnalytics}>
              <Text style={styles.actionIcon}>📊</Text>
              <Text style={styles.actionText}>REPORTS</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.actionButton} onPress={handleInventory}>
              <Text style={styles.actionIcon}>📦</Text>
              <Text style={styles.actionText}>INVENTORY</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionButton}>
              <Text style={styles.actionIcon}>⚙️</Text>
              <Text style={styles.actionText}>SETTINGS</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Recent Activity */}
        <View style={styles.recentActivity}>
          <Text style={styles.sectionTitle}>Recent Activity</Text>
          <View style={styles.activityItem}>
            <Text style={styles.activityText}>
              🔍 Scanned fitting EC2024001234567
            </Text>
            <Text style={styles.activityTime}>2 minutes ago</Text>
          </View>
          <View style={styles.activityItem}>
            <Text style={styles.activityText}>
              ✅ Inspection passed for batch B240815001
            </Text>
            <Text style={styles.activityTime}>15 minutes ago</Text>
          </View>
          <View style={styles.activityItem}>
            <Text style={styles.activityText}>
              📦 Stock updated for Section A-12
            </Text>
            <Text style={styles.activityTime}>1 hour ago</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollView: {
    flex: 1,
  },
  statusBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 8,
  },
  online: {
    backgroundColor: '#E8F5E8',
  },
  offline: {
    backgroundColor: '#FFEBEE',
  },
  statusText: {
    fontSize: 14,
    fontWeight: '500',
  },
  syncButton: {
    backgroundColor: '#1976D2',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
  },
  syncButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  statsContainer: {
    padding: 20,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  statCard: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 12,
    width: '48%',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  statNumber: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#1976D2',
    marginBottom: 5,
  },
  statLabel: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  stockStatus: {
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 5,
  },
  actionsContainer: {
    padding: 20,
  },
  primaryAction: {
    backgroundColor: '#1976D2',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    marginBottom: 20,
    elevation: 3,
  },
  primaryActionText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  actionButton: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    width: '48%',
    alignItems: 'center',
    elevation: 2,
  },
  actionIcon: {
    fontSize: 24,
    marginBottom: 8,
  },
  actionText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
  },
  recentActivity: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  activityItem: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    elevation: 1,
  },
  activityText: {
    fontSize: 14,
    color: '#333',
    marginBottom: 5,
  },
  activityTime: {
    fontSize: 12,
    color: '#666',
  },
});

export default DashboardScreen;
