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
import { signupWithDID } from '../../services/DIDAuthService';
import { useAuth } from '../../context/AuthContext';
import * as SecureStore from 'expo-secure-store';
import { wp, hp, rf } from '../../utils/responsive';

const { width, height } = Dimensions.get('window');

export default function DIDSignupScreen() {
  const navigation = useNavigation();
  const { phoneLogin } = useAuth();
  
  const [name, setName] = useState('');
  const [village, setVillage] = useState('');
  const [mobile, setMobile] = useState('');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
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

  const handleSignup = async () => {
    // Validate inputs
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter your name');
      return;
    }
    
    if (!village.trim()) {
      Alert.alert('Error', 'Please enter your village');
      return;
    }
    
    if (!mobile.trim() || mobile.length < 10) {
      Alert.alert('Error', 'Please enter a valid mobile number');
      return;
    }
    
    // Validate PIN
    if (!pin.trim() || pin.length < 4 || pin.length > 6) {
      Alert.alert('Error', 'Please enter a 4-6 digit PIN for account recovery');
      return;
    }
    
    if (pin !== confirmPin) {
      Alert.alert('Error', 'PIN and Confirm PIN do not match');
      return;
    }

    setLoading(true);
    
    try {
      // Format mobile number (add +91 if not present)
      let formattedMobile = mobile.trim();
      if (!formattedMobile.startsWith('+91')) {
        if (formattedMobile.startsWith('0')) {
          formattedMobile = '+91' + formattedMobile.substring(1);
        } else {
          formattedMobile = '+91' + formattedMobile;
        }
      }

      // Signup with DID (include PIN for AES backup)
      const result = await signupWithDID({
        name: name.trim(),
        village: village.trim(),
        mobile: formattedMobile,
        pin: pin.trim(),
      });

      if (result.success) {
        // Navigate to role selection (user needs to select role first)
        navigation.replace('RoleSelection', { 
          fromDIDSignup: true,
          did: result.did,
          farmerId: result.farmerId,
        });
      } else {
        Alert.alert('Signup Failed', result.error || 'Failed to create identity');
      }
    } catch (error) {
      console.error('Signup error:', error);
      Alert.alert('Error', 'An error occurred during signup. Please try again.');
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
                <Ionicons name="shield-checkmark" size={rf(48)} color="#FFFFFF" />
              </LinearGradient>
            </View>
            <Text style={styles.logoText}>Create Your Identity</Text>
            <Text style={styles.subtitle}>
              Your secure digital identity will help you manage your animals safely
            </Text>
          </View>

          {/* Form Card */}
          <View style={styles.formCard}>
            <View style={styles.form}>
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Full Name</Text>
                <View style={styles.inputWrapper}>
                  <Ionicons
                    name="person-outline"
                    size={rf(20)}
                    color={Theme.colors.primaryGreen}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.textInput}
                    value={name}
                    onChangeText={setName}
                    placeholder="Enter your full name"
                    placeholderTextColor={Theme.colors.textLight}
                    autoCapitalize="words"
                  />
                </View>
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Village</Text>
                <View style={styles.inputWrapper}>
                  <Ionicons
                    name="location-outline"
                    size={rf(20)}
                    color={Theme.colors.primaryGreen}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.textInput}
                    value={village}
                    onChangeText={setVillage}
                    placeholder="Enter your village name"
                    placeholderTextColor={Theme.colors.textLight}
                    autoCapitalize="words"
                  />
                </View>
              </View>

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

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Recovery PIN (4-6 digits)</Text>
                <View style={styles.inputWrapper}>
                  <Ionicons
                    name="lock-closed-outline"
                    size={rf(20)}
                    color={Theme.colors.primaryGreen}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.textInput}
                    value={pin}
                    onChangeText={(text) => {
                      // Allow only digits, max 6
                      const cleaned = text.replace(/\D/g, '');
                      if (cleaned.length <= 6) {
                        setPin(cleaned);
                      }
                    }}
                    placeholder="Enter 4-6 digit PIN"
                    placeholderTextColor={Theme.colors.textLight}
                    keyboardType="number-pad"
                    secureTextEntry
                    maxLength={6}
                  />
                </View>
                <Text style={styles.helperText}>
                  This PIN will be used to recover your account on a new device
                </Text>
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Confirm PIN</Text>
                <View style={styles.inputWrapper}>
                  <Ionicons
                    name="lock-closed-outline"
                    size={rf(20)}
                    color={Theme.colors.primaryGreen}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.textInput}
                    value={confirmPin}
                    onChangeText={(text) => {
                      // Allow only digits, max 6
                      const cleaned = text.replace(/\D/g, '');
                      if (cleaned.length <= 6) {
                        setConfirmPin(cleaned);
                      }
                    }}
                    placeholder="Confirm your PIN"
                    placeholderTextColor={Theme.colors.textLight}
                    keyboardType="number-pad"
                    secureTextEntry
                    maxLength={6}
                  />
                </View>
              </View>

              <TouchableOpacity
                onPress={handleSignup}
                disabled={loading}
                style={styles.signupButton}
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
                      <Ionicons name="shield-checkmark" size={rf(20)} color="#FFFFFF" />
                      <Text style={styles.buttonText}>Create My Identity</Text>
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>

              <View style={styles.infoBox}>
                <Ionicons name="information-circle-outline" size={rf(20)} color={Theme.colors.techBlue} />
                <Text style={styles.infoText}>
                  Your identity will be created securely. No password or OTP needed!
                </Text>
              </View>

              <TouchableOpacity
                onPress={() => navigation.navigate('DIDLogin')}
                style={styles.backButton}
                activeOpacity={0.7}
              >
                <Text style={styles.backButtonText}>
                  Already have an account? Login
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
  inputContainer: {
    marginBottom: Theme.spacing.md,
    width: '100%',
  },
  inputLabel: {
    fontSize: rf(Theme.typography.fontSize.sm),
    fontWeight: '600',
    color: Theme.colors.textPrimary,
    marginBottom: Theme.spacing.xs,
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
  signupButton: {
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
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    borderRadius: Theme.borderRadius.md,
    padding: Theme.spacing.md,
    marginTop: Theme.spacing.lg,
    gap: Theme.spacing.sm,
  },
  infoText: {
    flex: 1,
    fontSize: rf(Theme.typography.fontSize.sm),
    color: Theme.colors.techBlue,
    lineHeight: rf(20),
  },
  backButton: {
    marginTop: Theme.spacing.lg,
    alignItems: 'center',
    paddingVertical: Theme.spacing.sm,
  },
  backButtonText: {
    color: Theme.colors.textSecondary,
    fontSize: rf(Theme.typography.fontSize.md),
    textAlign: 'center',
  },
});

