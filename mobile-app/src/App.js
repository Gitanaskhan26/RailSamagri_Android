/**
 * Main App Component
 * Railway Track Fittings Management System
 */

import React, {useEffect} from 'react';
import {NavigationContainer} from '@react-navigation/native';
import {createStackNavigator} from '@react-navigation/stack';
import {StatusBar, Alert} from 'react-native';
import FlashMessage from 'react-native-flash-message';

// Screens
import LoginScreen from './screens/LoginScreen';
import DashboardScreen from './screens/DashboardScreen';
import QRScannerScreen from './screens/QRScannerScreen';
import FittingDetailsScreen from './screens/FittingDetailsScreen';
import InspectionScreen from './screens/InspectionScreen';
import InventoryScreen from './screens/InventoryScreen';
import AnalyticsScreen from './screens/AnalyticsScreen';

// Services
import {AuthService} from './services/AuthService';
import {databaseService} from './services/DatabaseService';
import {OfflineService} from './services/OfflineService';

const Stack = createStackNavigator();

const App = () => {
  useEffect(() => {
    initializeApp();
  }, []);

  const initializeApp = async () => {
    try {
      // Initialize local database
      await databaseService.initializeDatabase();
      
      // Initialize offline service
      await OfflineService.initialize();
      
      // Check authentication status
      const isAuthenticated = await AuthService.checkAuthStatus();
      
      console.log('App initialized successfully');
    } catch (error) {
      console.error('App initialization failed:', error);
      Alert.alert('Error', 'Failed to initialize app. Please restart.');
    }
  };

  return (
    <>
      <StatusBar barStyle="dark-content" backgroundColor="#1976D2" />
      <NavigationContainer>
        <Stack.Navigator
          initialRouteName="Login"
          screenOptions={{
            headerStyle: {
              backgroundColor: '#1976D2',
            },
            headerTintColor: '#fff',
            headerTitleStyle: {
              fontWeight: 'bold',
            },
          }}>
          <Stack.Screen 
            name="Login" 
            component={LoginScreen} 
            options={{headerShown: false}}
          />
          <Stack.Screen 
            name="Dashboard" 
            component={DashboardScreen}
            options={{title: 'Railway Track Fittings'}}
          />
          <Stack.Screen 
            name="QRScanner" 
            component={QRScannerScreen}
            options={{title: 'QR Code Scanner'}}
          />
          <Stack.Screen 
            name="FittingDetails" 
            component={FittingDetailsScreen}
            options={{title: 'Fitting Details'}}
          />
          <Stack.Screen 
            name="Inspection" 
            component={InspectionScreen}
            options={{title: 'Quality Inspection'}}
          />
          <Stack.Screen 
            name="Inventory" 
            component={InventoryScreen}
            options={{title: 'Inventory Management'}}
          />
          <Stack.Screen 
            name="Analytics" 
            component={AnalyticsScreen}
            options={{title: 'Analytics & Reports'}}
          />
        </Stack.Navigator>
      </NavigationContainer>
      <FlashMessage position="top" />
    </>
  );
};

export default App;
