/**
 * Login Screen Component
 * Implements authentication with OTP and biometric support
 */

import React, {useState} from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  SafeAreaView,
} from 'react-native';
import {authService} from '../services/AuthService';
import {biometricService} from '../services/BiometricService';

const LoginScreen = ({navigation}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!username || !password) {
      Alert.alert('Error', 'Please enter username and password');
      return;
    }

    setLoading(true);
    try {
      const response = await AuthService.login(username, password);
      if (response.requiresOtp) {
        setIsOtpSent(true);
        Alert.alert('OTP Sent', 'Please check your registered mobile number');
      } else {
        navigation.replace('Dashboard');
      }
    } catch (error) {
      Alert.alert('Login Failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleOtpVerification = async () => {
    if (!otp) {
      Alert.alert('Error', 'Please enter OTP');
      return;
    }

    setLoading(true);
    try {
      await AuthService.verifyOtp(otp);
      navigation.replace('Dashboard');
    } catch (error) {
      Alert.alert('OTP Verification Failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleBiometricLogin = async () => {
    try {
      const isAvailable = await BiometricService.isAvailable();
      if (isAvailable) {
        const success = await BiometricService.authenticate();
        if (success) {
          navigation.replace('Dashboard');
        }
      } else {
        Alert.alert('Biometric Not Available', 'Please use username/password login');
      }
    } catch (error) {
      Alert.alert('Biometric Authentication Failed', error.message);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.logoContainer}>
          <Text style={styles.logoText}>🚂</Text>
          <Text style={styles.logoSubtext}>INDIAN RAILWAYS</Text>
        </View>
        <Text style={styles.title}>🚂 Railway Tracker</Text>
        <Text style={styles.subtitle}>Track Fittings Management</Text>
      </View>

      <View style={styles.form}>
        {!isOtpSent ? (
          <>
            <TextInput
              style={styles.input}
              placeholder="👤 Username"
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
            />
            <TextInput
              style={styles.input}
              placeholder="🔐 Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
            <TouchableOpacity 
              style={styles.button} 
              onPress={handleLogin}
              disabled={loading}
            >
              <Text style={styles.buttonText}>
                {loading ? 'Logging in...' : 'LOGIN'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.biometricButton} 
              onPress={handleBiometricLogin}
            >
              <Text style={styles.biometricText}>Use Biometric Login</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text style={styles.otpLabel}>Enter OTP sent to your mobile</Text>
            <TextInput
              style={styles.input}
              placeholder="📱 Enter OTP"
              value={otp}
              onChangeText={setOtp}
              keyboardType="numeric"
              maxLength={6}
            />
            <TouchableOpacity 
              style={styles.button} 
              onPress={handleOtpVerification}
              disabled={loading}
            >
              <Text style={styles.buttonText}>
                {loading ? 'Verifying...' : 'VERIFY OTP'}
              </Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    alignItems: 'center',
    paddingTop: 50,
    paddingBottom: 30,
    backgroundColor: '#1976D2',
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  logoText: {
    fontSize: 48,
    marginBottom: 5,
  },
  logoSubtext: {
    fontSize: 12,
    color: '#E3F2FD',
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 16,
    color: '#E3F2FD',
  },
  form: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
  },
  input: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  button: {
    backgroundColor: '#1976D2',
    borderRadius: 10,
    padding: 15,
    alignItems: 'center',
    marginBottom: 15,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  biometricButton: {
    alignItems: 'center',
    padding: 15,
  },
  biometricText: {
    color: '#1976D2',
    fontSize: 16,
  },
  otpLabel: {
    textAlign: 'center',
    marginBottom: 20,
    fontSize: 16,
    color: '#666',
  },
});

export default LoginScreen;
