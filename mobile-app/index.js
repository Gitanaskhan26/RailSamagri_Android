/**
 * Railway Track Fittings Mobile App
 * Main entry point for the React Native application
 */

import React from 'react';
import {AppRegistry} from 'react-native';
import App from './src/App';
import {name as appName} from './app.json';

AppRegistry.registerComponent(appName, () => App);
