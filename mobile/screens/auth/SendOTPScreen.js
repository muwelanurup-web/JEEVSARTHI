import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Animated,
  useColorScheme,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { Theme } from '../../constants/Theme';
import { wp, hp, rf } from '../../utils/responsive';
import { authAPI } from '../../config/api';

const COUNTRY_CODE = '+91';
const PHONE_REGEX = /^[6-9]\d{9}$/; // Indian mobile numbers start with 6-9 and have 10 digits

export default function SendOTPScreen() {
  const navigation = useNavigation();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const [phoneNumber, setPhoneNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Firebase Phone Auth - reCAPTCHA Verifier
  const recaptchaVerifier = useRef(null);

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();

    // Initialize reCAPTCHA Verifier for Firebase Phone Auth
    // Note: In React Native, reCAPTCHA is handled automatically by Firebase
    // We don't need to create RecaptchaVerifier manually in React Native
    // Firebase SDK handles it internally
  }, []);

  const validatePhoneNumber = (phone) => {
    if (!phone || phone.length !== 10) {
      return 'Please enter a valid 10-digit mobile number';
    }
    if (!PHONE_REGEX.test(phone)) {
      return 'Please enter a valid Indian mobile number';
    }
    return null;
  };

  const handleSendOTP = async () => {
    setError('');
    
    const validationError = validatePhoneNumber(phoneNumber);
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    try {
      const fullPhoneNumber = `${COUNTRY_CODE}${phoneNumber}`;
      
      console.log('📱 Sending OTP via backend (Firebase Admin SDK) to:', fullPhoneNumber);
      
      // Backend API will use Firebase Admin SDK to send OTP
      // This approach works in React Native without reCAPTCHA issues
      const response = await authAPI.sendPhoneOTP({
        phoneNumber: fullPhoneNumber,
      });
      
      if (response.data && response.data.success) {
        console.log('✅ OTP sent successfully via backend!');
        console.log('📱 SMS should arrive on:', fullPhoneNumber);
        
        // Navigate to VerifyOTP screen
        navigation.navigate('VerifyOTP', {
          phoneNumber: fullPhoneNumber,
          displayPhoneNumber: phoneNumber,
          sessionId: response.data.data?.sessionId || response.data.data?.verificationId,
        });
      } else {
        throw new Error(response.data?.message || 'Failed to send OTP');
      }
    } catch (error) {
      console.error('❌ Firebase Phone Auth Error:', error);
      let errorMessage = 'Failed to send OTP. Please try again.';
      
      // Firebase specific error codes
      if (error.code === 'auth/invalid-phone-number') {
        errorMessage = 'Invalid phone number. Please check and try again.';
      } else if (error.code === 'auth/too-many-requests') {
        errorMessage = 'Too many requests. Please try again later.';
      } else if (error.code === 'auth/quota-exceeded') {
        errorMessage = 'SMS quota exceeded. Please try again later.';
      } else if (error.code === 'auth/captcha-check-failed') {
        errorMessage = 'reCAPTCHA verification failed. Please try again.';
      } else if (error.code === 'auth/missing-phone-number') {
        errorMessage = 'Phone number is required.';
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      setError(errorMessage);
      Alert.alert('Error', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = () => {
    // Navigate to DID login
    navigation.navigate('DIDLogin');
  };

  const handleRegister = () => {
    // Navigate to DID signup
    navigation.navigate('DIDSignup');
  };

  const styles = getStyles(isDark);

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Hidden container for reCAPTCHA */}
        <View id="recaptcha-container" style={{ position: 'absolute', opacity: 0, height: 0 }} />

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => navigation.goBack()}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons
              name="close"
              size={rf(24)}
              color={isDark ? '#FFFFFF' : '#000000'}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.skipButton}
            onPress={() => navigation.navigate('DIDLogin')}
          >
            <Text style={styles.skipText}>SKIP</Text>
          </TouchableOpacity>
        </View>

        <Animated.View
          style={[
            styles.content,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          {/* Icon */}
          <View style={styles.iconContainer}>
            <View style={styles.iconCircle}>
              <View style={styles.iconInnerCircle}>
                <MaterialIcons
                  name="phonelink-setup"
                  size={rf(48)}
                  color={isDark ? '#3B82F6' : '#2563EB'}
                />
              </View>
            </View>
          </View>

          {/* Title */}
          <Text style={styles.title}>Enter your Phone Number</Text>
          <Text style={styles.subtitle}>
            We will send you a 4-digit verification code
          </Text>

          {/* Phone Input */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Mobile</Text>
            <View style={styles.phoneInputWrapper}>
              <View style={styles.countryCode}>
                <Text style={styles.countryCodeText}>+91</Text>
              </View>
              <TextInput
                style={styles.phoneInput}
                placeholder="9876543210"
                placeholderTextColor={isDark ? '#6B7280' : '#9CA3AF'}
                value={phoneNumber}
                onChangeText={(text) => {
                  // Only allow digits and limit to 10
                  const digits = text.replace(/[^0-9]/g, '').slice(0, 10);
                  setPhoneNumber(digits);
                  setError('');
                }}
                keyboardType="phone-pad"
                maxLength={10}
                autoFocus
              />
            </View>
            {error ? <Text style={styles.errorText}>{error}</Text> : null}
          </View>

          {/* Generate OTP Button */}
          <TouchableOpacity
            style={[styles.primaryButton, loading && styles.buttonDisabled]}
            onPress={handleSendOTP}
            disabled={loading || !phoneNumber}
            activeOpacity={0.8}
          >
            {loading ? (
              <Text style={styles.buttonText}>Sending...</Text>
            ) : (
              <Text style={styles.buttonText}>GENERATE OTP</Text>
            )}
          </TouchableOpacity>

          {/* Divider */}
          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or Sign In using</Text>
            <View style={styles.dividerLine} />
          </View>

          {/* Google Sign In Button */}
          <TouchableOpacity
            style={styles.googleButton}
            onPress={handleGoogleSignIn}
            activeOpacity={0.8}
          >
            <View style={styles.googleIconContainer}>
              <Text style={styles.googleIcon}>G</Text>
            </View>
            <Text style={styles.googleButtonText}>Sign in with Google</Text>
          </TouchableOpacity>

          {/* Register Link */}
          <View style={styles.registerContainer}>
            <Text style={styles.registerText}>New User? </Text>
            <TouchableOpacity onPress={handleRegister}>
              <Text style={styles.registerLink}>REGISTER HERE</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const getStyles = (isDark) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: isDark ? '#1A202C' : '#F7FAFC',
    },
    scrollContent: {
      flexGrow: 1,
      paddingHorizontal: wp(6),
      paddingTop: hp(4),
      paddingBottom: hp(6),
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: hp(4),
    },
    closeButton: {
      padding: wp(2),
    },
    skipButton: {
      padding: wp(2),
    },
    skipText: {
      fontSize: rf(14),
      fontWeight: '600',
      color: isDark ? '#9CA3AF' : '#6B7280',
    },
    content: {
      flex: 1,
      alignItems: 'center',
    },
    iconContainer: {
      marginBottom: hp(4),
      alignItems: 'center',
    },
    iconCircle: {
      width: wp(24),
      height: wp(24),
      borderRadius: wp(12),
      backgroundColor: isDark ? 'rgba(59, 130, 246, 0.1)' : '#DBEAFE',
      alignItems: 'center',
      justifyContent: 'center',
      padding: wp(5),
    },
    iconInnerCircle: {
      width: wp(20),
      height: wp(20),
      borderRadius: wp(10),
      backgroundColor: isDark ? 'rgba(59, 130, 246, 0.2)' : '#BFDBFE',
      alignItems: 'center',
      justifyContent: 'center',
      padding: wp(4),
    },
    title: {
      fontSize: rf(24),
      fontWeight: '700',
      color: isDark ? '#FFFFFF' : '#1F2937',
      marginBottom: hp(1),
      textAlign: 'center',
    },
    subtitle: {
      fontSize: rf(14),
      color: isDark ? '#9CA3AF' : '#6B7280',
      marginBottom: hp(6),
      textAlign: 'center',
    },
    inputContainer: {
      width: '100%',
      marginBottom: hp(4),
    },
    label: {
      fontSize: rf(14),
      fontWeight: '500',
      color: isDark ? '#D1D5DB' : '#4B5563',
      marginBottom: hp(1.5),
    },
    phoneInputWrapper: {
      flexDirection: 'row',
      borderWidth: 1,
      borderColor: isDark ? '#374151' : '#D1D5DB',
      borderRadius: Theme.borderRadius.md,
      backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
      overflow: 'hidden',
    },
    countryCode: {
      paddingHorizontal: wp(4),
      paddingVertical: hp(1.8),
      borderRightWidth: 1,
      borderRightColor: isDark ? '#374151' : '#D1D5DB',
      justifyContent: 'center',
      backgroundColor: isDark ? '#111827' : '#F9FAFB',
    },
    countryCodeText: {
      fontSize: rf(16),
      color: isDark ? '#9CA3AF' : '#6B7280',
      fontWeight: '500',
    },
    phoneInput: {
      flex: 1,
      paddingHorizontal: wp(4),
      paddingVertical: hp(1.8),
      fontSize: rf(16),
      color: isDark ? '#FFFFFF' : '#111827',
    },
    errorText: {
      fontSize: rf(12),
      color: '#EF4444',
      marginTop: hp(1),
    },
    primaryButton: {
      width: '100%',
      backgroundColor: isDark ? '#3B82F6' : '#2563EB',
      paddingVertical: hp(2),
      borderRadius: Theme.borderRadius.md,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: hp(4),
      ...Theme.shadows.md,
    },
    buttonDisabled: {
      opacity: 0.6,
    },
    buttonText: {
      fontSize: rf(16),
      fontWeight: '700',
      color: '#FFFFFF',
      letterSpacing: 0.5,
    },
    divider: {
      flexDirection: 'row',
      alignItems: 'center',
      width: '100%',
      marginVertical: hp(4),
    },
    dividerLine: {
      flex: 1,
      height: 1,
      backgroundColor: isDark ? '#374151' : '#E5E7EB',
    },
    dividerText: {
      fontSize: rf(12),
      fontWeight: '500',
      color: isDark ? '#9CA3AF' : '#6B7280',
      paddingHorizontal: wp(4),
    },
    googleButton: {
      width: '100%',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
      borderWidth: 1,
      borderColor: isDark ? '#374151' : '#D1D5DB',
      paddingVertical: hp(2),
      borderRadius: Theme.borderRadius.md,
      marginBottom: hp(4),
      ...Theme.shadows.sm,
    },
    googleIconContainer: {
      width: rf(20),
      height: rf(20),
      marginRight: wp(3),
      alignItems: 'center',
      justifyContent: 'center',
    },
    googleIcon: {
      fontSize: rf(18),
      fontWeight: '700',
      color: '#4285F4',
    },
    googleButtonText: {
      fontSize: rf(14),
      fontWeight: '600',
      color: isDark ? '#E5E7EB' : '#1F2937',
    },
    registerContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: hp(2),
    },
    registerText: {
      fontSize: rf(14),
      color: isDark ? '#9CA3AF' : '#6B7280',
    },
    registerLink: {
      fontSize: rf(14),
      fontWeight: '700',
      color: isDark ? '#3B82F6' : '#2563EB',
    },
  });

