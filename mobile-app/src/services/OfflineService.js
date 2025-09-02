/**
 * Offline Service
 * Handles offline functionality and data synchronization
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';

class OfflineServiceManager {
  constructor() {
    this.isOnline = true;
    this.syncQueue = [];
    this.lastSyncTime = null;
  }

  // Initialize offline service
  async initialize() {
    try {
      // Get initial network state
      const netInfo = await NetInfo.fetch();
      this.isOnline = netInfo.isConnected;

      // Load sync queue from storage
      await this.loadSyncQueue();

      // Set up network listener
      this.unsubscribeNetInfo = NetInfo.addEventListener(state => {
        this.handleNetworkChange(state.isConnected);
      });

      console.log('Offline service initialized');
    } catch (error) {
      console.error('Failed to initialize offline service:', error);
    }
  }

  // Handle network state changes
  handleNetworkChange(isConnected) {
    const wasOffline = !this.isOnline;
    this.isOnline = isConnected;

    console.log(`Network status changed: ${isConnected ? 'Online' : 'Offline'}`);

    // If we just came back online, sync pending data
    if (wasOffline && isConnected) {
      this.syncPendingData();
    }
  }

  // Check if device is online
  async checkOnlineStatus() {
    try {
      const netInfo = await NetInfo.fetch();
      this.isOnline = netInfo.isConnected;
      return this.isOnline;
    } catch (error) {
      console.error('Error checking network status:', error);
      return false;
    }
  }

  // Get current online status
  isOnlineStatus() {
    return this.isOnline;
  }

  // Add item to sync queue
  async addToSyncQueue(operation, data) {
    try {
      const syncItem = {
        id: Date.now().toString(),
        operation,
        data,
        timestamp: new Date().toISOString(),
        retryCount: 0,
        maxRetries: 3,
      };

      this.syncQueue.push(syncItem);
      await this.saveSyncQueue();

      console.log(`Added to sync queue: ${operation}`);
      
      // Try to sync immediately if online
      if (this.isOnline) {
        this.syncPendingData();
      }

      return syncItem.id;
    } catch (error) {
      console.error('Error adding to sync queue:', error);
      throw error;
    }
  }

  // Save sync queue to storage
  async saveSyncQueue() {
    try {
      await AsyncStorage.setItem('syncQueue', JSON.stringify(this.syncQueue));
    } catch (error) {
      console.error('Error saving sync queue:', error);
    }
  }

  // Load sync queue from storage
  async loadSyncQueue() {
    try {
      const queueData = await AsyncStorage.getItem('syncQueue');
      if (queueData) {
        this.syncQueue = JSON.parse(queueData);
      }
    } catch (error) {
      console.error('Error loading sync queue:', error);
      this.syncQueue = [];
    }
  }

  // Sync pending data to server
  async syncPendingData() {
    if (!this.isOnline || this.syncQueue.length === 0) {
      return;
    }

    console.log(`Syncing ${this.syncQueue.length} pending items...`);

    const itemsToSync = [...this.syncQueue];
    const successfulSyncs = [];

    for (const item of itemsToSync) {
      try {
        await this.syncSingleItem(item);
        successfulSyncs.push(item.id);
        console.log(`Successfully synced: ${item.operation}`);
      } catch (error) {
        console.error(`Sync failed for ${item.operation}:`, error);
        
        // Increment retry count
        item.retryCount = (item.retryCount || 0) + 1;
        
        // Remove from queue if max retries reached
        if (item.retryCount >= item.maxRetries) {
          console.warn(`Max retries reached for ${item.operation}, removing from queue`);
          successfulSyncs.push(item.id);
        }
      }
    }

    // Remove successfully synced items
    this.syncQueue = this.syncQueue.filter(item => !successfulSyncs.includes(item.id));
    await this.saveSyncQueue();

    this.lastSyncTime = new Date().toISOString();
    await AsyncStorage.setItem('lastSyncTime', this.lastSyncTime);

    console.log(`Sync completed. ${successfulSyncs.length} items processed.`);
  }

  // Sync a single item
  async syncSingleItem(item) {
    // This would be implemented based on the specific operation type
    // For now, just simulate a successful sync
    switch (item.operation) {
      case 'inspection':
        // Sync inspection data
        console.log('Syncing inspection:', item.data);
        break;
      case 'scan':
        // Sync scan data
        console.log('Syncing scan:', item.data);
        break;
      case 'inventory':
        // Sync inventory update
        console.log('Syncing inventory:', item.data);
        break;
      default:
        console.log('Unknown operation type:', item.operation);
    }
  }

  // Get sync queue status
  getSyncQueueStatus() {
    return {
      isOnline: this.isOnline,
      queueLength: this.syncQueue.length,
      lastSyncTime: this.lastSyncTime,
      pendingOperations: this.syncQueue.map(item => ({
        id: item.id,
        operation: item.operation,
        timestamp: item.timestamp,
        retryCount: item.retryCount,
      })),
    };
  }

  // Clear sync queue (use with caution)
  async clearSyncQueue() {
    this.syncQueue = [];
    await this.saveSyncQueue();
    console.log('Sync queue cleared');
  }

  // Force sync now
  async forcSync() {
    if (!this.isOnline) {
      throw new Error('Cannot sync while offline');
    }

    await this.syncPendingData();
  }

  // Get last sync time
  async getLastSyncTime() {
    try {
      const lastSync = await AsyncStorage.getItem('lastSyncTime');
      return lastSync ? new Date(lastSync) : null;
    } catch (error) {
      console.error('Error getting last sync time:', error);
      return null;
    }
  }

  // Cleanup resources
  cleanup() {
    if (this.unsubscribeNetInfo) {
      this.unsubscribeNetInfo();
    }
  }
}

export const offlineService = new OfflineServiceManager();
