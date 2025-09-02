/**
 * Database Service
 * Handles local SQLite database operations for offline functionality
 */

import SQLite from 'react-native-sqlite-storage';

// Enable debugging
SQLite.DEBUG(true);
SQLite.enablePromise(true);

class DatabaseService {
  constructor() {
    this.database = null;
  }

  async initializeDatabase() {
    try {
      this.database = await SQLite.openDatabase({
        name: 'RailwayFittings.db',
        location: 'default',
      });

      await this.createTables();
      console.log('Database initialized successfully');
      return true;
    } catch (error) {
      console.error('Database initialization failed:', error);
      throw error;
    }
  }

  async createTables() {
    const tables = [
      // Fittings table
      `CREATE TABLE IF NOT EXISTS fittings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        partNumber TEXT UNIQUE NOT NULL,
        type TEXT NOT NULL,
        material TEXT,
        weight REAL,
        dimensions TEXT,
        qualityStatus TEXT DEFAULT 'Pending',
        location TEXT,
        zone TEXT,
        installationDate TEXT,
        lastInspection TEXT,
        defectsCount INTEGER DEFAULT 0,
        createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
        updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
      )`,

      // Inspections table
      `CREATE TABLE IF NOT EXISTS inspections (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        fittingId INTEGER,
        inspectorId TEXT,
        date TEXT NOT NULL,
        visualInspection TEXT,
        dimensionalCheck TEXT,
        defectsFound TEXT,
        overallStatus TEXT DEFAULT 'Pending',
        notes TEXT,
        images TEXT,
        completedAt TEXT,
        createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (fittingId) REFERENCES fittings (id)
      )`,

      // Inventory table
      `CREATE TABLE IF NOT EXISTS inventory (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        partNumber TEXT UNIQUE NOT NULL,
        quantity INTEGER DEFAULT 0,
        minimumStock INTEGER DEFAULT 10,
        location TEXT,
        lastUpdated TEXT DEFAULT CURRENT_TIMESTAMP,
        value REAL DEFAULT 0
      )`,

      // Users table
      `CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        role TEXT DEFAULT 'inspector',
        department TEXT,
        zone TEXT,
        createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
        lastLogin TEXT
      )`,

      // Sync queue table for offline operations
      `CREATE TABLE IF NOT EXISTS sync_queue (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        tableName TEXT NOT NULL,
        operation TEXT NOT NULL,
        recordId TEXT NOT NULL,
        data TEXT NOT NULL,
        createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
        synced INTEGER DEFAULT 0
      )`
    ];

    for (const tableSQL of tables) {
      await this.database.executeSql(tableSQL);
    }

    // Insert sample data if tables are empty
    await this.insertSampleData();
  }

  async insertSampleData() {
    try {
      // Check if data already exists
      const [result] = await this.database.executeSql(
        'SELECT COUNT(*) as count FROM fittings'
      );
      
      if (result.rows.item(0).count === 0) {
        // Insert sample fittings
        const sampleFittings = [
          ['Rail Joint', 'RJ-001', 'Joint', 'Steel', 2.5, '150x100x50mm', 'Approved', 'Platform 1', 'Zone A', '2024-01-15'],
          ['Fish Plate', 'FP-002', 'Plate', 'Steel', 1.8, '300x120x15mm', 'Pending', 'Track Section 2', 'Zone B', '2024-02-20'],
          ['Bolt Assembly', 'BA-003', 'Fastener', 'Steel', 0.5, '20x80mm', 'Approved', 'Junction Point', 'Zone A', '2024-03-10'],
          ['Rail Clip', 'RC-004', 'Clip', 'Spring Steel', 0.3, '50x30x10mm', 'Rejected', 'Curve Section', 'Zone C', '2024-01-25'],
          ['Base Plate', 'BP-005', 'Plate', 'Cast Iron', 3.2, '200x150x25mm', 'Approved', 'Straight Track', 'Zone B', '2024-02-15'],
        ];

        for (const fitting of sampleFittings) {
          await this.database.executeSql(
            `INSERT INTO fittings 
            (name, partNumber, type, material, weight, dimensions, qualityStatus, location, zone, installationDate) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            fitting
          );
        }

        // Insert sample inventory
        const sampleInventory = [
          ['Rail Joint', 'RJ-001', 150, 20, 'Warehouse A', 25000],
          ['Fish Plate', 'FP-002', 85, 15, 'Warehouse B', 18000],
          ['Bolt Assembly', 'BA-003', 500, 50, 'Warehouse A', 5000],
          ['Rail Clip', 'RC-004', 8, 25, 'Warehouse C', 1200],
          ['Base Plate', 'BP-005', 45, 10, 'Warehouse B', 32000],
        ];

        for (const item of sampleInventory) {
          await this.database.executeSql(
            `INSERT INTO inventory 
            (name, partNumber, quantity, minimumStock, location, value) 
            VALUES (?, ?, ?, ?, ?, ?)`,
            item
          );
        }

        console.log('Sample data inserted successfully');
      }
    } catch (error) {
      console.error('Error inserting sample data:', error);
    }
  }

  async getFittings() {
    try {
      const [results] = await this.database.executeSql(
        'SELECT * FROM fittings ORDER BY updatedAt DESC'
      );
      
      const fittings = [];
      for (let i = 0; i < results.rows.length; i++) {
        fittings.push(results.rows.item(i));
      }
      
      return fittings;
    } catch (error) {
      console.error('Error fetching fittings:', error);
      return [];
    }
  }

  async getFittingByPartNumber(partNumber) {
    try {
      const [results] = await this.database.executeSql(
        'SELECT * FROM fittings WHERE partNumber = ?',
        [partNumber]
      );
      
      if (results.rows.length > 0) {
        return results.rows.item(0);
      }
      
      return null;
    } catch (error) {
      console.error('Error fetching fitting:', error);
      return null;
    }
  }

  async saveInspection(inspection) {
    try {
      const defectsFound = Array.isArray(inspection.defectsFound) 
        ? JSON.stringify(inspection.defectsFound)
        : inspection.defectsFound;

      await this.database.executeSql(
        `INSERT INTO inspections 
        (fittingId, inspectorId, date, visualInspection, dimensionalCheck, defectsFound, overallStatus, notes, completedAt) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          inspection.fittingId,
          inspection.inspectorId,
          inspection.date,
          inspection.visualInspection,
          inspection.dimensionalCheck,
          defectsFound,
          inspection.overallStatus,
          inspection.notes,
          inspection.completedAt,
        ]
      );

      // Update fitting quality status
      await this.database.executeSql(
        'UPDATE fittings SET qualityStatus = ?, lastInspection = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?',
        [inspection.overallStatus, inspection.date, inspection.fittingId]
      );

      return true;
    } catch (error) {
      console.error('Error saving inspection:', error);
      throw error;
    }
  }

  async getInventory() {
    try {
      const [results] = await this.database.executeSql(
        'SELECT * FROM inventory ORDER BY name'
      );
      
      const inventory = [];
      for (let i = 0; i < results.rows.length; i++) {
        inventory.push(results.rows.item(i));
      }
      
      return inventory;
    } catch (error) {
      console.error('Error fetching inventory:', error);
      return [];
    }
  }

  async getAnalytics(timeRange = 'week') {
    try {
      // Get date range based on timeRange parameter
      const now = new Date();
      let startDate;
      
      switch (timeRange) {
        case 'day':
          startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          break;
        case 'week':
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case 'month':
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
          break;
        case 'year':
          startDate = new Date(now.getFullYear(), 0, 1);
          break;
        default:
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      }

      const startDateStr = startDate.toISOString().split('T')[0];

      // Get total fittings
      const [fittingsResult] = await this.database.executeSql(
        'SELECT COUNT(*) as count FROM fittings'
      );

      // Get inspections in date range
      const [inspectionsResult] = await this.database.executeSql(
        'SELECT COUNT(*) as count FROM inspections WHERE date >= ?',
        [startDateStr]
      );

      // Get defects found
      const [defectsResult] = await this.database.executeSql(
        'SELECT COUNT(*) as count FROM inspections WHERE defectsFound != "[]" AND defectsFound != "" AND date >= ?',
        [startDateStr]
      );

      // Get approval rate
      const [approvalResult] = await this.database.executeSql(
        'SELECT COUNT(*) as approved FROM inspections WHERE overallStatus = "Approved" AND date >= ?',
        [startDateStr]
      );

      // Get inventory value
      const [inventoryResult] = await this.database.executeSql(
        'SELECT SUM(quantity * value) as totalValue FROM inventory'
      );

      // Get low stock items
      const [lowStockResult] = await this.database.executeSql(
        'SELECT COUNT(*) as count FROM inventory WHERE quantity <= minimumStock'
      );

      const totalInspections = inspectionsResult.rows.item(0).count;
      const approvedInspections = approvalResult.rows.item(0).approved;
      const approvalRate = totalInspections > 0 ? (approvedInspections / totalInspections) * 100 : 0;

      return {
        totalFittings: fittingsResult.rows.item(0).count,
        inspectionsToday: inspectionsResult.rows.item(0).count,
        defectsFound: defectsResult.rows.item(0).count,
        approvalRate: approvalRate,
        inventoryValue: inventoryResult.rows.item(0).totalValue || 0,
        lowStockItems: lowStockResult.rows.item(0).count,
      };
    } catch (error) {
      console.error('Error fetching analytics:', error);
      return {
        totalFittings: 0,
        inspectionsToday: 0,
        defectsFound: 0,
        approvalRate: 0,
        inventoryValue: 0,
        lowStockItems: 0,
      };
    }
  }

  async closeDatabase() {
    if (this.database) {
      await this.database.close();
      console.log('Database closed');
    }
  }
}

export const databaseService = new DatabaseService();
