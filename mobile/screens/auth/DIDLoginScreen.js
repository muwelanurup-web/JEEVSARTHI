import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  Animated,
  Platform,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../../constants/Theme';
import { useNavigation } from '@react-navigation/native';
import { loginWithDID, loginByMobile, loginByFarmerId } from '../../services/DIDAuthService';
import { useAuth } from '../../context/AuthContext';
import * as SecureStore from 'expo-secure-store';
import { wp, hp, rf } from '../../utils/responsive';

const { width, height } = Dimensions.get('window');

export default function DIDLoginScreen() {
  const navigation = useNavigation();
  const { phoneLogin } = useAuth();
  
  const [mobile, setMobile] = useState('');
  const [farmerId, setFarmerId] = useState('');
  const [useFarmerId, setUseFarmerId] = useState(false);
  const [loading, setLoading] = useState(false);
  
  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

  React.useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const handleLogin = async () => {
    setLoading(true);
    
    try {
      let result;
      
      if (useFarmerId && farmerId.trim()) {
        // Validate Farmer ID format (should start with 'F' followed by numbers)
        const trimmedFarmerId = farmerId.trim();
        
        // Check if it looks like a mobile number (10 digits, starts with 6-9)
        const isMobileNumber = /^[6-9]\d{9,12}$/.test(trimmedFarmerId);
        if (isMobileNumber) {
          Alert.alert(
            'Invalid Farmer ID',
            'This looks like a mobile number. Please use your Farmer ID (starts with "F") or switch to mobile number login.',
            [{ text: 'OK' }]
          );
          setLoading(false);
          return;
        }
        
        // Check if it's a valid Farmer ID format (starts with 'F' followed by numbers)
        if (!/^F\d+$/i.test(trimmedFarmerId)) {
          Alert.alert(
            'Invalid Farmer ID Format',
            'Farmer ID should start with "F" followed by numbers.\nExample: F14371397620',
            [{ text: 'OK' }]
          );
          setLoading(false);
          return;
        }
        
        // Login by Farmer ID
        result = await loginByFarmerId(trimmedFarmerId);
      } else if (mobile.trim()) {
        // Format mobile number
        let formattedMobile = mobile.trim();
        if (!formattedMobile.startsWith('+91')) {
          if (formattedMobile.startsWith('0')) {
            formattedMobile = '+91' + formattedMobile.substring(1);
          } else if (formattedMobile.length === 10) {
            formattedMobile = '+91' + formattedMobile;
          } else {
            formattedMobile = '+91' + formattedMobile;
          }
        }
        
        // Login by mobile (backend finds DID by mobile, then uses stored private key)
        result = await loginByMobile(formattedMobile);
      } else {
        // Try auto-login with stored DID
        result = await loginWithDID();
      }

      if (result.success) {
        // Save token and user data
        // Ensure token and user are strings before saving
        const tokenString = typeof result.token === 'string' ? result.token : String(result.token || '');
        const userString = typeof result.user === 'string' ? result.user : JSON.stringify(result.user || {});
        
        if (!tokenString || !userString) {
          throw new Error('Invalid token or user data');
        }
        
        await SecureStore.setItemAsync('token', tokenString);
        await SecureStore.setItemAsync('user', userString);
        
        // Update auth context
        await phoneLogin({
          token: result.token,
          user: result.user,
        });

        // Navigate based on user role
        if (!result.user.role) {
          // User hasn't selected role yet, go to role selection
          navigation.replace('RoleSelection', {
            fromDIDLogin: true,
            did: result.did,
          });
        } else if (result.user.role === 'farmer') {
          navigation.replace('FarmerDashboard');
        } else if (result.user.role === 'vet') {
          navigation.replace('VetMain');
        } else if (result.user.role === 'lab') {
          // Lab dashboard - navigate to appropriate screen
          navigation.replace('FarmerDashboard'); // Update when lab dashboard is ready
        } else {
          navigation.replace('FarmerDashboard');
        }
      } else {
        // Show detailed error message
        const errorMsg = result.error || 'Failed to login';
        // Login error details
        Alert.alert(
          'Login Failed', 
          errorMsg + '\n\nIf you just signed up, make sure you are using the same device.'
        );
      }
    } catch (error) {
      // Login error
      Alert.alert('Error', 'An error occurred during login. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient
      colors={[Theme.colors.primaryGreen, Theme.colors.techBlue, '#1E40AF']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      {/* Decorative circles */}
      <View style={styles.decorativeCircle1} />
      <View style={styles.decorativeCircle2} />
      <View style={styles.decorativeCircle3} />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          style={[
            styles.animatedContainer,
            {
              opacity: fadeAnim,
              transform: [
                { translateY: slideAnim },
                { scale: scaleAnim },
              ],
            },
          ]}
        >
          {/* Header Section */}
          <View style={styles.header}>
            <View style={styles.logoContainer}>
              <LinearGradient
                colors={['rgba(255, 255, 255, 0.3)', 'rgba(255, 255, 255, 0.1)']}
                style={styles.logoGradient}
              >
                <Ionicons name="lock-closed" size={rf(48)} color="#FFFFFF" />
              </LinearGradient>
            </View>
            <Text style={styles.logoText}>Secure Login</Text>
            <Text style={styles.subtitle}>
              No password, no OTP. Just your secure identity.
            </Text>
          </View>

          {/* Face Login Icon */}
          <View style={styles.iconAboveForm}>
            <TouchableOpacity
              onPress={() => navigation.navigate('FaceLogin')}
              style={styles.faceIconButtonTop}
              activeOpacity={0.7}
            >
              <View style={styles.faceScanIconContainer}>
                <Ionicons name="scan-outline" size={rf(40)} color="#9C27B0" style={styles.scanFrame} />
                <Ionicons name="person" size={rf(24)} color="#9C27B0" style={styles.faceIcon} />
              </View>
            </TouchableOpacity>
          </View>

          {/* Form Card */}
          <View style={styles.formCard}>
            <View style={styles.form}>
              <TouchableOpacity
                onPress={() => setUseFarmerId(!useFarmerId)}
                style={styles.toggleContainer}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={useFarmerId ? 'checkbox' : 'square-outline'}
                  size={rf(20)}
                  color={Theme.colors.primaryGreen}
                />
                <Text style={styles.toggleText}>Login with Farmer ID</Text>
              </TouchableOpacity>

              {useFarmerId ? (
                <View style={styles.inputContainer}>
                  <Text style={styles.inputLabel}>Farmer ID</Text>
                  <View style={styles.inputWrapper}>
                    <Ionicons
                      name="id-card-outline"
                      size={rf(20)}
                      color={Theme.colors.primaryGreen}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={styles.textInput}
                      value={farmerId}
                      onChangeText={(text) => {
                        // Auto-uppercase 'F' if user types 'f'
                        if (text.length === 1 && text.toLowerCase() === 'f') {
                          setFarmerId('F');
                        } else {
                          setFarmerId(text);
                        }
                      }}
                      placeholder="Enter your Farmer ID (e.g., F14371397620)"
                      placeholderTextColor={Theme.colors.textLight}
                      autoCapitalize="characters"
                      maxLength={20}
                    />
                  </View>
                  <Text style={styles.helperText}>
                    Format: F followed by numbers (e.g., F14371397620)
                  </Text>
                </View>
              ) : (
                <View style={styles.inputContainer}>
                  <Text style={styles.inputLabel}>Mobile Number</Text>
                  <View style={styles.inputWrapper}>
                    <Ionicons
                      name="call-outline"
                      size={rf(20)}
                      color={Theme.colors.primaryGreen}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={styles.textInput}
                      value={mobile}
                      onChangeText={setMobile}
                      placeholder="Enter your mobile number"
                      placeholderTextColor={Theme.colors.textLight}
                      keyboardType="phone-pad"
                      maxLength={13}
                    />
                  </View>
                  <Text style={styles.helperText}>
                    Used for identification only. No OTP required.
                  </Text>
                </View>
              )}

              <TouchableOpacity
                onPress={handleLogin}
                disabled={loading}
                style={styles.loginButton}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={[Theme.colors.primaryGreen, '#1B5E20']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.buttonGradient}
                >
                  {loading ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <>
                      <Ionicons name="lock-closed" size={rf(20)} color="#FFFFFF" />
                      <Text style={styles.buttonText}>Login Securely</Text>
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>

              <View style={styles.infoBox}>
                <Ionicons name="shield-checkmark" size={rf(20)} color={Theme.colors.primaryGreen} />
                <Text style={styles.infoText}>
                  Your identity is verified using blockchain-style cryptography. No passwords needed!
                </Text>
              </View>

              <TouchableOpacity
                onPress={() => navigation.navigate('DIDSignup')}
                style={styles.signupButton}
                activeOpacity={0.7}
              >
                <Text style={styles.signupButtonText}>
                  Don't have an identity? Create One
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => navigation.navigate('AESRecovery')}
                style={[styles.signupButton, { marginTop: hp(1.5), backgroundColor: 'transparent' }]}
                activeOpacity={0.7}
              >
                <Text style={[styles.signupButtonText, { color: Theme.colors.primaryGreen, textDecorationLine: 'underline' }]}>
                  Recover Account (PIN-based)
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                onPress={() => navigation.navigate('RecoverAccount')}
                style={[styles.signupButton, { marginTop: hp(1), backgroundColor: 'transparent' }]}
                activeOpacity={0.7}
              >
                <Text style={[styles.signupButtonText, { color: Theme.colors.primaryGreen, textDecorationLine: 'underline', fontSize: rf(12) }]}>
                  Or use WhatsApp OTP Recovery
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </Animated.View>
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Theme.spacing.lg,
    paddingTop: hp(6),
    paddingBottom: hp(4),
    minHeight: height,
  },
  animatedContainer: {
    width: '100%',
  },
  decorativeCircle1: {
    position: 'absolute',
    width: width * 0.8,
    height: width * 0.8,
    borderRadius: width * 0.4,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    top: -width * 0.3,
    right: -width * 0.2,
  },
  decorativeCircle2: {
    position: 'absolute',
    width: width * 0.6,
    height: width * 0.6,
    borderRadius: width * 0.3,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    top: hp(15),
    left: -width * 0.15,
  },
  decorativeCircle3: {
    position: 'absolute',
    width: width * 0.5,
    height: width * 0.5,
    borderRadius: width * 0.25,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    bottom: hp(20),
    right: -width * 0.1,
  },
  header: {
    alignItems: 'center',
    marginBottom: Theme.spacing.lg,
    width: '100%',
  },
  logoContainer: {
    marginBottom: Theme.spacing.md,
  },
  logoGradient: {
    width: rf(100),
    height: rf(100),
    borderRadius: rf(50),
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  logoText: {
    fontSize: rf(Theme.typography.fontSize['2xl']),
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: Theme.spacing.xs,
    textAlign: 'center',
    letterSpacing: 1,
    textShadowColor: 'rgba(0, 0, 0, 0.2)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  subtitle: {
    fontSize: rf(Theme.typography.fontSize.md),
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
    fontWeight: '500',
    paddingHorizontal: Theme.spacing.md,
  },
  formCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: Theme.borderRadius.xl,
    padding: Theme.spacing.xl,
    marginTop: Theme.spacing.lg,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.15,
        shadowRadius: 16,
      },
      android: {
        elevation: 12,
      },
    }),
  },
  form: {
    width: '100%',
  },
  iconAboveForm: {
    alignItems: 'center',
    marginBottom: -Theme.spacing.md,
    zIndex: 10,
  },
  toggleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Theme.spacing.md,
    gap: Theme.spacing.sm,
  },
  toggleText: {
    fontSize: rf(Theme.typography.fontSize.sm),
    color: Theme.colors.textPrimary,
    fontWeight: '500',
  },
  inputContainer: {
    marginBottom: Theme.spacing.md,
    width: '100%',
  },
  labelWithIcon: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: Theme.spacing.xs,
  },
  inputLabel: {
    fontSize: rf(Theme.typography.fontSize.sm),
    fontWeight: '600',
    color: Theme.colors.textPrimary,
    flex: 1,
  },
  faceIconButton: {
    padding: rf(6),
    borderRadius: rf(25),
    backgroundColor: 'rgba(156, 39, 176, 0.1)',
    marginLeft: Theme.spacing.sm,
    marginTop: rf(-4),
  },
  iconAboveLabel: {
    alignItems: 'center',
    marginBottom: Theme.spacing.xs,
  },
  faceIconButtonTop: {
    padding: rf(8),
    borderRadius: rf(25),
    backgroundColor: 'rgba(156, 39, 176, 0.1)',
  },
  faceScanIconContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    width: rf(40),
    height: rf(40),
  },
  scanFrame: {
    position: 'absolute',
  },
  faceIcon: {
    position: 'absolute',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: Theme.borderRadius.md,
    backgroundColor: Theme.colors.background,
    paddingHorizontal: Theme.spacing.md,
    minHeight: rf(48),
  },
  inputIcon: {
    marginRight: Theme.spacing.sm,
  },
  textInput: {
    flex: 1,
    fontSize: rf(Theme.typography.fontSize.md),
    color: Theme.colors.textPrimary,
    paddingVertical: Theme.spacing.sm,
  },
  helperText: {
    fontSize: rf(Theme.typography.fontSize.xs),
    color: Theme.colors.textSecondary,
    marginTop: Theme.spacing.xs,
    fontStyle: 'italic',
  },
  loginButton: {
    marginTop: Theme.spacing.lg,
    borderRadius: Theme.borderRadius.lg,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: Theme.colors.primaryGreen,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  buttonGradient: {
    paddingVertical: Theme.spacing.md + 4,
    paddingHorizontal: Theme.spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Theme.borderRadius.lg,
    flexDirection: 'row',
    gap: Theme.spacing.sm,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: rf(Theme.typography.fontSize.lg),
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: 'rgba(34, 197, 94, 0.1)',
    borderRadius: Theme.borderRadius.md,
    padding: Theme.spacing.md,
    marginTop: Theme.spacing.lg,
    gap: Theme.spacing.sm,
  },
  infoText: {
    flex: 1,
    fontSize: rf(Theme.typography.fontSize.sm),
    color: Theme.colors.primaryGreen,
    lineHeight: rf(20),
  },
  signupButton: {
    marginTop: Theme.spacing.lg,
    alignItems: 'center',
    paddingVertical: Theme.spacing.sm,
  },
  signupButtonText: {
    color: Theme.colors.primaryGreen,
    fontSize: rf(Theme.typography.fontSize.md),
    fontWeight: '600',
    textAlign: 'center',
  },
});

