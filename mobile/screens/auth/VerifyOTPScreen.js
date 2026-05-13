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
import { useNavigation, useRoute } from '@react-navigation/native';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { Theme } from '../../constants/Theme';
import { wp, hp, rf } from '../../utils/responsive';
import { useAuth } from '../../context/AuthContext';
import { authAPI } from '../../config/api';

const OTP_LENGTH = 4;

export default function VerifyOTPScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { phoneLogin } = useAuth();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const { phoneNumber, displayPhoneNumber, sessionId } = route.params || {};

  const [otp, setOtp] = useState(['', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [resendTimer, setResendTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);

  const inputRefs = useRef([]);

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
  }, []);

  // Resend timer countdown
  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setTimeout(() => {
        setResendTimer(resendTimer - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else {
      setCanResend(true);
    }
  }, [resendTimer]);

  const handleOtpChange = (value, index) => {
    // Only allow digits
    const digit = value.replace(/[^0-9]/g, '');
    
    if (digit.length > 1) {
      // If pasting multiple digits, distribute them
      const digits = digit.slice(0, OTP_LENGTH).split('');
      const newOtp = [...otp];
      digits.forEach((d, i) => {
        if (index + i < OTP_LENGTH) {
          newOtp[index + i] = d;
        }
      });
      setOtp(newOtp);
      
      // Focus on the last filled input or next empty
      const nextIndex = Math.min(index + digits.length, OTP_LENGTH - 1);
      if (inputRefs.current[nextIndex]) {
        inputRefs.current[nextIndex].focus();
      }
    } else {
      const newOtp = [...otp];
      newOtp[index] = digit;
      setOtp(newOtp);
      setError('');

      // Auto-focus next input
      if (digit && index < OTP_LENGTH - 1) {
        inputRefs.current[index + 1]?.focus();
      }
    }
  };

  const handleKeyPress = (e, index) => {
    if (e.nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async () => {
    const otpCode = otp.join('');
    
    if (otpCode.length !== OTP_LENGTH) {
      setError('Please enter the complete OTP');
      return;
    }

    setLoading(true);
    setError('');

    try {
      console.log('🔐 Verifying OTP via backend (Firebase Admin SDK)...');
      
      // Backend API will use Firebase Admin SDK to verify OTP
      // This approach works in React Native without reCAPTCHA issues
      const response = await authAPI.verifyPhoneOTP({
        phoneNumber: phoneNumber,
        otp: otpCode,
        sessionId: sessionId, // Optional: if backend uses session-based verification
      });

      if (response.data && response.data.success) {
        // Backend returns JWT token and user data
        const { token, user } = response.data.data || {};
        
        if (!token || !user) {
          throw new Error('Invalid response from server');
        }

        // Use phoneLogin method from AuthContext to store token
        const result = await phoneLogin({
          phoneNumber: phoneNumber,
          token: token,
          user: user,
        });

        // Navigate based on user role
        if (result.success) {
          const userData = user || result.user;
          if (userData?.role) {
            if (userData.role === 'farmer') {
              navigation.replace('FarmerDashboard');
            } else if (userData.role === 'vet') {
              navigation.replace('VetMain');
            } else {
              navigation.replace('RoleSelection');
            }
          } else {
            navigation.replace('RoleSelection');
          }
        } else {
          setError(result.error || 'Verification failed');
          Alert.alert('Error', result.error || 'Verification failed');
        }
      } else {
        throw new Error(response.data?.message || 'Verification failed');
      }
    } catch (error) {
      console.error('❌ OTP verification error:', error);
      let errorMessage = 'Invalid OTP. Please try again.';
      
      // Firebase specific error codes
      if (error.code === 'auth/invalid-verification-code') {
        errorMessage = 'Invalid OTP code. Please check and try again.';
      } else if (error.code === 'auth/code-expired') {
        errorMessage = 'OTP code has expired. Please request a new one.';
      } else if (error.code === 'auth/session-expired') {
        errorMessage = 'Session expired. Please request a new OTP.';
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      setError(errorMessage);
      Alert.alert('Error', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    if (!canResend) return;

    setCanResend(false);
    setResendTimer(60);
    setError('');
    setOtp(['', '', '', '']);
    setLoading(true);

    try {
      console.log('📱 Resending OTP via backend (Firebase Admin SDK) to:', phoneNumber);
      
      // Backend API will use Firebase Admin SDK to resend OTP
      const response = await authAPI.sendPhoneOTP({
        phoneNumber: phoneNumber,
      });
      
      if (response.data && response.data.success) {
        console.log('✅ OTP resent successfully via backend!');
        
        // Update sessionId if provided
        const newSessionId = response.data.data?.sessionId || response.data.data?.verificationId;
        
        // Navigate back with new sessionId
        navigation.replace('VerifyOTP', {
          phoneNumber: phoneNumber,
          displayPhoneNumber: displayPhoneNumber,
          sessionId: newSessionId,
        });
        
        Alert.alert('Success', 'OTP has been re-sent to your phone number.');
      } else {
        throw new Error(response.data?.message || 'Failed to resend OTP');
      }
    } catch (error) {
      console.error('❌ Error resending OTP:', error);
      let errorMessage = 'Failed to resend OTP. Please try again.';
      
      if (error.code === 'auth/too-many-requests') {
        errorMessage = 'Too many requests. Please wait before requesting again.';
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      setError(errorMessage);
      Alert.alert('Error', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleEditPhone = () => {
    navigation.goBack();
  };

  const handleGoogleSignIn = () => {
    navigation.navigate('DIDLogin');
  };

  const handleRegister = () => {
    navigation.navigate('DIDSignup');
  };

  const styles = getStyles(isDark);
  const isOtpComplete = otp.every((digit) => digit !== '');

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
          {/* Illustration */}
          <View style={styles.illustrationContainer}>
            <View style={styles.illustrationBox}>
              <Ionicons
                name="lock-closed"
                size={rf(64)}
                color={isDark ? '#3B82F6' : '#2563EB'}
              />
            </View>
          </View>

          {/* Title */}
          <Text style={styles.title}>OTP Verification</Text>
          <View style={styles.phoneContainer}>
            <Text style={styles.subtitle}>
              Enter the OTP sent to {phoneNumber || `+91 ${displayPhoneNumber || ''}`}
            </Text>
            <TouchableOpacity
              onPress={handleEditPhone}
              style={styles.editButton}
              hitSlop={{ top: 5, bottom: 5, left: 5, right: 5 }}
            >
              <MaterialIcons
                name="edit"
                size={rf(18)}
                color={isDark ? '#9CA3AF' : '#6B7280'}
              />
            </TouchableOpacity>
          </View>

          {/* OTP Input Fields */}
          <View style={styles.otpContainer}>
            {otp.map((digit, index) => (
              <TextInput
                key={index}
                ref={(ref) => (inputRefs.current[index] = ref)}
                style={[
                  styles.otpInput,
                  digit && styles.otpInputFilled,
                  error && styles.otpInputError,
                ]}
                value={digit}
                onChangeText={(value) => handleOtpChange(value, index)}
                onKeyPress={(e) => handleKeyPress(e, index)}
                keyboardType="number-pad"
                maxLength={1}
                selectTextOnFocus
                autoFocus={index === 0}
              />
            ))}
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          {/* Resend OTP */}
          <View style={styles.resendContainer}>
            <Text style={styles.resendText}>Didn't receive OTP? </Text>
            {canResend ? (
              <TouchableOpacity onPress={handleResendOTP}>
                <Text style={styles.resendLink}>RESEND</Text>
              </TouchableOpacity>
            ) : (
              <Text style={styles.resendTimer}>
                Resend in {resendTimer}s
              </Text>
            )}
          </View>

          {/* Verify Button */}
          <TouchableOpacity
            style={[
              styles.verifyButton,
              (!isOtpComplete || loading) && styles.buttonDisabled,
            ]}
            onPress={handleVerify}
            disabled={!isOtpComplete || loading}
            activeOpacity={0.8}
          >
            {loading ? (
              <Text style={styles.buttonText}>Verifying...</Text>
            ) : (
              <Text style={styles.buttonText}>VERIFY & CONTINUE</Text>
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
            <Text style={styles.googleButtonText}>Google Login</Text>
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
      backgroundColor: isDark ? '#121212' : '#FFFFFF',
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
    illustrationContainer: {
      marginBottom: hp(4),
      alignItems: 'center',
    },
    illustrationBox: {
      width: wp(32),
      height: wp(32),
      borderRadius: Theme.borderRadius.lg,
      backgroundColor: isDark ? 'rgba(59, 130, 246, 0.1)' : '#F3F4F6',
      alignItems: 'center',
      justifyContent: 'center',
      padding: wp(4),
    },
    title: {
      fontSize: rf(24),
      fontWeight: '700',
      color: isDark ? '#FFFFFF' : '#111827',
      marginBottom: hp(1),
      textAlign: 'center',
    },
    phoneContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: hp(6),
    },
    subtitle: {
      fontSize: rf(14),
      color: isDark ? '#9CA3AF' : '#6B7280',
      textAlign: 'center',
    },
    editButton: {
      marginLeft: wp(2),
      padding: wp(1),
    },
    otpContainer: {
      flexDirection: 'row',
      justifyContent: 'center',
      gap: wp(3),
      marginBottom: hp(3),
    },
    otpInput: {
      width: wp(14),
      height: wp(14),
      borderRadius: Theme.borderRadius.md,
      borderWidth: 1,
      borderColor: isDark ? '#374151' : '#D1D5DB',
      backgroundColor: isDark ? '#1F2937' : '#F9FAFB',
      textAlign: 'center',
      fontSize: rf(24),
      fontWeight: '600',
      color: isDark ? '#FFFFFF' : '#111827',
    },
    otpInputFilled: {
      borderColor: isDark ? '#059669' : '#059669',
      backgroundColor: isDark ? '#064E3B' : '#ECFDF5',
    },
    otpInputError: {
      borderColor: '#EF4444',
    },
    errorText: {
      fontSize: rf(12),
      color: '#EF4444',
      marginBottom: hp(2),
      textAlign: 'center',
    },
    resendContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: hp(4),
    },
    resendText: {
      fontSize: rf(14),
      color: isDark ? '#9CA3AF' : '#6B7280',
    },
    resendLink: {
      fontSize: rf(14),
      fontWeight: '600',
      color: isDark ? '#059669' : '#059669',
    },
    resendTimer: {
      fontSize: rf(14),
      fontWeight: '600',
      color: isDark ? '#6B7280' : '#9CA3AF',
    },
    verifyButton: {
      width: '100%',
      backgroundColor: isDark ? '#059669' : '#059669',
      paddingVertical: hp(2.5),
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
      fontWeight: '600',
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
      fontWeight: '600',
      color: isDark ? '#059669' : '#059669',
    },
  });

