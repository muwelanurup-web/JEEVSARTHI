import React, { useState } from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import { Theme } from '../../constants/Theme';
import { Button } from '../../components/common/Button';
import { useNavigation } from '@react-navigation/native';
import * as Location from 'expo-location';
import { useAuth } from '../../context/AuthContext';
import * as SecureStore from 'expo-secure-store';

export default function LocationPermissionScreen() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);

  const handleEnableGPS = async () => {
    setLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      
      if (status !== 'granted') {
        Alert.alert(
          'Permission Denied',
          'Location permission is required to find nearby vets and farmers.',
          [{ text: 'OK' }]
        );
        setLoading(false);
        return;
      }

      // Get current location
      const location = await Location.getCurrentPositionAsync({});
      
      // Get role from user object or from SecureStore (more reliable)
      const userRole = user?.role?.toLowerCase()?.trim() || 
                      (await SecureStore.getItemAsync('user') 
                        ? JSON.parse(await SecureStore.getItemAsync('user'))?.role?.toLowerCase()?.trim()
                        : null);
      
      console.log('🔵 LocationPermission: User role:', userRole, 'Full user:', user);
      
      // Navigate based on role
      if (userRole === 'farmer') {
        console.log('🟢 LocationPermission: Navigating to FarmerDashboard');
        navigation.reset({
          index: 0,
          routes: [{ name: 'FarmerDashboard' }],
        });
      } else if (userRole === 'vet') {
        console.log('🟢 LocationPermission: Navigating to VetMain');
        navigation.reset({
          index: 0,
          routes: [{ name: 'VetMain' }],
        });
      } else if (userRole === 'chemist') {
        console.log('🟢 LocationPermission: Navigating to ChemistMain');
        await SecureStore.setItemAsync('skipSplash', 'true');
        navigation.reset({
          index: 0,
          routes: [{ name: 'ChemistMain' }],
        });
      } else {
        console.log('🟡 LocationPermission: Unknown role, defaulting to FarmerDashboard');
        navigation.replace('FarmerDashboard');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to get location. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleManualLocation = async () => {
    // Navigate to manual location entry or skip
    // Get role from user object or from SecureStore
    const userRole = user?.role?.toLowerCase()?.trim() || 
                    (await SecureStore.getItemAsync('user') 
                      ? JSON.parse(await SecureStore.getItemAsync('user'))?.role?.toLowerCase()?.trim()
                      : null);
    
    console.log('🔵 LocationPermission (Manual): User role:', userRole);
    
    if (userRole === 'farmer') {
      navigation.reset({
        index: 0,
        routes: [{ name: 'FarmerDashboard' }],
      });
    } else if (userRole === 'vet') {
      navigation.reset({
        index: 0,
        routes: [{ name: 'VetMain' }],
      });
    } else if (userRole === 'chemist') {
      console.log('🟢 LocationPermission (Manual): Navigating to ChemistMain');
      await SecureStore.setItemAsync('skipSplash', 'true');
      navigation.reset({
        index: 0,
        routes: [{ name: 'ChemistMain' }],
      });
    } else {
      navigation.replace('FarmerDashboard');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <Text style={styles.icon}>📍</Text>
        </View>
        
        <Text style={styles.title}>Enable Location</Text>
        <Text style={styles.subtitle}>
          Find nearby vets & farmers for consultation
        </Text>

        <View style={styles.buttonContainer}>
          <Button
            title="Enable GPS"
            onPress={handleEnableGPS}
            loading={loading}
            style={styles.primaryButton}
          />
          
          <Button
            title="Enter location manually"
            onPress={handleManualLocation}
            variant="outline"
            style={styles.secondaryButton}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background,
    justifyContent: 'center',
    padding: Theme.spacing.lg,
  },
  content: {
    alignItems: 'center',
  },
  iconContainer: {
    marginBottom: Theme.spacing.xl,
  },
  icon: {
    fontSize: 100,
  },
  title: {
    fontSize: Theme.typography.fontSize['3xl'],
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
    marginBottom: Theme.spacing.md,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: Theme.typography.fontSize.md,
    color: Theme.colors.textSecondary,
    textAlign: 'center',
    marginBottom: Theme.spacing['2xl'],
    paddingHorizontal: Theme.spacing.lg,
  },
  buttonContainer: {
    width: '100%',
    gap: Theme.spacing.md,
  },
  primaryButton: {
    width: '100%',
  },
  secondaryButton: {
    width: '100%',
  },
});

