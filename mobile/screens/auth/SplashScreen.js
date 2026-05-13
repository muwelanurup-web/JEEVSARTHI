import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Theme } from '../../constants/Theme';
import { useNavigation } from '@react-navigation/native';
import * as SecureStore from 'expo-secure-store';
import { autoLoginWithDID } from '../../services/DIDAuthService';

export default function SplashScreen() {
  const navigation = useNavigation();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Fade in animation
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.timing(progressAnim, {
        toValue: 1,
        duration: 2000,
        useNativeDriver: false,
      }),
    ]).start();

    // Check if user is already logged in
    const checkAuth = async () => {
      try {
        const token = await SecureStore.getItemAsync('token');
        const user = await SecureStore.getItemAsync('user');
        
        // Check if we should skip splash (user just logged in)
        const skipSplash = await SecureStore.getItemAsync('skipSplash');
        
        // Reduced delay for faster app startup - only wait if needed
        const navigationDelay = 500; // Reduced from 2500ms to 500ms
        
        setTimeout(async () => {
          // Check skip flag again after delay (might have been set during login)
          const skipCheck = await SecureStore.getItemAsync('skipSplash');
          if (skipCheck) {
            console.log('⏭️ Splash: Skipping navigation - login in progress');
            return;
          }
          
          if (token && user) {
            try {
              const userData = JSON.parse(user);
              const userRole = userData?.role?.toLowerCase()?.trim();
              console.log('🔵 Splash: User role from storage:', userRole, 'Full user:', userData);
              
              if (userRole === 'farmer') {
                console.log('🟢 Splash: Navigating to FarmerDashboard');
                navigation.reset({
                  index: 0,
                  routes: [{ name: 'FarmerDashboard' }],
                });
              } else if (userRole === 'vet') {
                console.log('🟢 Splash: Navigating to VetMain');
                navigation.reset({
                  index: 0,
                  routes: [{ name: 'VetMain' }],
                });
              } else if (userRole === 'chemist') {
                console.log('🟢 Splash: Navigating to ChemistMain');
                try {
                  navigation.reset({
                    index: 0,
                    routes: [{ name: 'ChemistMain' }],
                  });
                  console.log('✅ Splash: Navigation reset successful for ChemistMain');
                } catch (navError) {
                  console.error('❌ Splash: Navigation error:', navError);
                }
              } else {
                console.log('🟡 Splash: No valid role, going to RoleSelection');
                navigation.replace('RoleSelection');
              }
            } catch (error) {
              console.error('❌ Splash: Error parsing user data:', error);
              // Try DID auto-login if regular token fails
              const didResult = await autoLoginWithDID();
              if (didResult.success) {
                // Ensure token and user are strings before saving
                const tokenString = typeof didResult.token === 'string' ? didResult.token : String(didResult.token || '');
                const userString = typeof didResult.user === 'string' ? didResult.user : JSON.stringify(didResult.user || {});
                await SecureStore.setItemAsync('token', tokenString);
                await SecureStore.setItemAsync('user', userString);
                const userData = didResult.user;
                const userRole = userData?.role?.toLowerCase()?.trim();
                console.log('Splash: DID login user role:', userRole, 'Full user:', userData);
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
                  console.log('Splash: DID - Navigating to ChemistMain');
                  navigation.reset({
                    index: 0,
                    routes: [{ name: 'ChemistMain' }],
                  });
                } else {
                  navigation.replace('DIDLogin');
                }
              } else {
                navigation.replace('DIDLogin');
              }
            }
          } else {
            // Try DID auto-login
            const didResult = await autoLoginWithDID();
            if (didResult.success) {
              await SecureStore.setItemAsync('token', didResult.token);
              await SecureStore.setItemAsync('user', JSON.stringify(didResult.user));
              const userData = didResult.user;
              const userRole = userData?.role?.toLowerCase()?.trim();
              console.log('Splash: Auto DID login user role:', userRole, 'Full user:', userData);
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
                console.log('Splash: Auto DID - Navigating to ChemistMain');
                navigation.reset({
                  index: 0,
                  routes: [{ name: 'ChemistMain' }],
                });
              } else {
                navigation.replace('DIDLogin');
              }
            } else {
              navigation.replace('DIDLogin');
            }
          }
        }, navigationDelay);
      } catch (error) {
        navigation.replace('DIDLogin');
      }
    };

    checkAuth();
  }, []);

  return (
    <LinearGradient
      colors={[Theme.colors.gradientStart, Theme.colors.gradientEnd]}
      style={styles.container}
    >
      <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
        <View style={styles.logoContainer}>
          <Text style={styles.logoIcon}>🐄</Text>
          <Text style={styles.logoText}>JEEVSARTHI</Text>
        </View>
        <Text style={styles.tagline}>AI-powered Livestock Health Platform</Text>
      </Animated.View>
      
      <View style={styles.loadingBarContainer}>
        <Animated.View
          style={[
            styles.loadingBar,
            {
              width: progressAnim.interpolate({
                inputRange: [0, 1],
                outputRange: ['0%', '100%'],
              }),
            },
          ]}
        />
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: Theme.spacing.lg,
  },
  logoIcon: {
    fontSize: 80,
    marginBottom: Theme.spacing.md,
  },
  logoText: {
    fontSize: Theme.typography.fontSize['4xl'],
    fontWeight: 'bold',
    color: '#FFFFFF',
    letterSpacing: 2,
  },
  tagline: {
    fontSize: Theme.typography.fontSize.md,
    color: '#FFFFFF',
    opacity: 0.9,
    textAlign: 'center',
    paddingHorizontal: Theme.spacing.xl,
  },
  loadingBarContainer: {
    position: 'absolute',
    bottom: 60,
    left: Theme.spacing.xl,
    right: Theme.spacing.xl,
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  loadingBar: {
    height: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 2,
  },
});

