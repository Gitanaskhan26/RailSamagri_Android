/**
 * Analytics Screen
 * Data visualization and reporting for railway track fittings
 */

import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  RefreshControl,
} from 'react-native';
import {databaseService} from '../services/DatabaseService';

const {width} = Dimensions.get('window');

const AnalyticsScreen = ({navigation}) => {
  const [analytics, setAnalytics] = useState({
    totalFittings: 0,
    inspectionsToday: 0,
    defectsFound: 0,
    approvalRate: 0,
    inventoryValue: 0,
    lowStockItems: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [timeRange, setTimeRange] = useState('week');

  const timeRanges = [
    {key: 'day', label: 'Today'},
    {key: 'week', label: 'This Week'},
    {key: 'month', label: 'This Month'},
    {key: 'year', label: 'This Year'},
  ];

  useEffect(() => {
    loadAnalytics();
  }, [timeRange]);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      const data = await DatabaseService.getAnalytics(timeRange);
      setAnalytics(data || {
        totalFittings: 0,
        inspectionsToday: 0,
        defectsFound: 0,
        approvalRate: 0,
        inventoryValue: 0,
        lowStockItems: 0,
      });
    } catch (error) {
      console.error('Failed to load analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAnalytics();
    setRefreshing(false);
  };

  const renderMetricCard = (title, value, icon, color, subtitle) => (
    <View style={[styles.metricCard, {borderLeftColor: color}]}>
      <View style={styles.metricHeader}>
        <Text style={styles.metricIcon}>{icon}</Text>
        <Text style={[styles.metricValue, {color}]}>{value}</Text>
      </View>
      <Text style={styles.metricTitle}>{title}</Text>
      {subtitle && <Text style={styles.metricSubtitle}>{subtitle}</Text>}
    </View>
  );

  const renderTimeRangeButton = (range) => (
    <TouchableOpacity
      key={range.key}
      style={[
        styles.timeRangeButton,
        timeRange === range.key && styles.timeRangeButtonActive,
      ]}
      onPress={() => setTimeRange(range.key)}>
      <Text
        style={[
          styles.timeRangeText,
          timeRange === range.key && styles.timeRangeTextActive,
        ]}>
        {range.label}
      </Text>
    </TouchableOpacity>
  );

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }>
      <View style={styles.header}>
        <Text style={styles.title}>Analytics Dashboard</Text>
        <Text style={styles.subtitle}>Performance insights and trends</Text>
      </View>

      <View style={styles.timeRangeContainer}>
        {timeRanges.map(renderTimeRangeButton)}
      </View>

      <View style={styles.metricsContainer}>
        <View style={styles.metricsRow}>
          {renderMetricCard(
            'Total Fittings',
            analytics.totalFittings.toLocaleString(),
            '🔧',
            '#2196F3',
            'Registered items'
          )}
          {renderMetricCard(
            'Inspections',
            analytics.inspectionsToday,
            '🔍',
            '#FF9800',
            'Today'
          )}
        </View>

        <View style={styles.metricsRow}>
          {renderMetricCard(
            'Defects Found',
            analytics.defectsFound,
            '⚠️',
            '#FF5722',
            'Requires attention'
          )}
          {renderMetricCard(
            'Approval Rate',
            `${analytics.approvalRate.toFixed(1)}%`,
            '✅',
            '#4CAF50',
            'Quality standard'
          )}
        </View>

        <View style={styles.metricsRow}>
          {renderMetricCard(
            'Inventory Value',
            `₹${(analytics.inventoryValue / 100000).toFixed(1)}L`,
            '💰',
            '#9C27B0',
            'Total worth'
          )}
          {renderMetricCard(
            'Low Stock',
            analytics.lowStockItems,
            '📦',
            '#FF9800',
            'Items to reorder'
          )}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionGrid}>
          <TouchableOpacity
            style={[styles.actionCard, {backgroundColor: '#E3F2FD'}]}
            onPress={() => navigation.navigate('Inspection')}>
            <Text style={styles.actionIcon}>🔍</Text>
            <Text style={styles.actionTitle}>New Inspection</Text>
            <Text style={styles.actionSubtitle}>Start quality check</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionCard, {backgroundColor: '#FFF3E0'}]}
            onPress={() => navigation.navigate('QRScanner')}>
            <Text style={styles.actionIcon}>📱</Text>
            <Text style={styles.actionTitle}>Scan QR Code</Text>
            <Text style={styles.actionSubtitle}>Quick access</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionCard, {backgroundColor: '#F3E5F5'}]}
            onPress={() => navigation.navigate('Inventory')}>
            <Text style={styles.actionIcon}>📋</Text>
            <Text style={styles.actionTitle}>Inventory</Text>
            <Text style={styles.actionSubtitle}>Manage stock</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionCard, {backgroundColor: '#E8F5E8'}]}
            onPress={() => navigation.navigate('Dashboard')}>
            <Text style={styles.actionIcon}>📊</Text>
            <Text style={styles.actionTitle}>Reports</Text>
            <Text style={styles.actionSubtitle}>Generate reports</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recent Trends</Text>
        <View style={styles.trendContainer}>
          <Text style={styles.trendText}>
            📈 Inspection rate increased by 15% this week
          </Text>
          <Text style={styles.trendText}>
            🎯 Quality approval rate improved to {analytics.approvalRate.toFixed(1)}%
          </Text>
          <Text style={styles.trendText}>
            📦 {analytics.lowStockItems} items need restocking
          </Text>
        </View>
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
    backgroundColor: '#4CAF50',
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
  timeRangeContainer: {
    flexDirection: 'row',
    backgroundColor: 'white',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  timeRangeButton: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    marginRight: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: 'white',
  },
  timeRangeButtonActive: {
    backgroundColor: '#4CAF50',
    borderColor: '#4CAF50',
  },
  timeRangeText: {
    fontSize: 14,
    color: '#666',
  },
  timeRangeTextActive: {
    color: 'white',
    fontWeight: 'bold',
  },
  metricsContainer: {
    padding: 15,
  },
  metricsRow: {
    flexDirection: 'row',
    marginBottom: 15,
    gap: 10,
  },
  metricCard: {
    flex: 1,
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 15,
    borderLeftWidth: 4,
    elevation: 2,
  },
  metricHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  metricIcon: {
    fontSize: 24,
  },
  metricValue: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  metricTitle: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  metricSubtitle: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  section: {
    backgroundColor: 'white',
    margin: 15,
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
  actionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  actionCard: {
    width: (width - 60) / 2,
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  actionIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  actionSubtitle: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  trendContainer: {
    gap: 8,
  },
  trendText: {
    fontSize: 14,
    color: '#666',
    paddingVertical: 4,
  },
});

export default AnalyticsScreen;
