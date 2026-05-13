import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../../constants/Theme';
import { Button } from '../../components/common/Button';
import { useNavigation } from '@react-navigation/native';
import { recoveryAPI } from '../../config/api';
import { useAuth } from '../../context/AuthContext';
import { IdentityService } from '../../services/IdentityService';
import * as SecureStore from 'expo-secure-store';
import { wp, hp, rf } from '../../utils/responsive';

export default function RecoverAccountScreen() {
  const navigation = useNavigation();
  const { didLogin } = useAuth();
  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [stage, setStage] = useState('enter-mobile'); // 'enter-mobile' or 'enter-otp'
  const [loading, setLoading] = useState(false);

  // Step 1: Request WhatsApp OTP
  const handleRequestOTP = async () => {
    if (!mobile.trim()) {
      Alert.alert('Error', 'Please enter your mobile number');
      return;
    }

    // Basic mobile validation
    const cleanMobile = mobile.replace(/\D/g, '');
    if (cleanMobile.length !== 10) {
      Alert.alert('Error', 'Please enter a valid 10-digit mobile number');
      return;
    }

    setLoading(true);
    try {
      const response = await recoveryAPI.requestOTP(cleanMobile);
      if (response.data.success) {
        Alert.alert('Success', 'OTP sent to your WhatsApp. Please check your messages.');
        setStage('enter-otp');
      } else {
        Alert.alert('Error', response.data.message || 'Failed to send OTP');
      }
    } catch (error) {
      console.error('Request OTP Error:', error);
      Alert.alert(
        'Error',
        error.response?.data?.message || 'Failed to send OTP. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify OTP + receive new keys
  const handleVerifyOTP = async () => {
    if (!otp.trim()) {
      Alert.alert('Error', 'Please enter the OTP');
      return;
    }

    if (otp.length !== 6) {
      Alert.alert('Error', 'Please enter a valid 6-digit OTP');
      return;
    }

    setLoading(true);
    try {
      const cleanMobile = mobile.replace(/\D/g, '');
      const response = await recoveryAPI.verifyOTP(cleanMobile, otp);

      if (response.data.success) {
        const { privateKey, did, token, user } = response.data.data;

        // Save new identity to SecureStore
        await IdentityService.saveIdentity({
          privateKey: privateKey, // Already base64 from backend
          did: did,
        });

        // Save token and user data
        // Ensure token and user are strings before saving
        const tokenString = typeof token === 'string' ? token : String(token || '');
        const userString = typeof user === 'string' ? user : JSON.stringify(user || {});
        
        if (!tokenString || !userString) {
          throw new Error('Invalid token or user data');
        }
        
        await SecureStore.setItemAsync('token', tokenString);
        await SecureStore.setItemAsync('user', userString);

        // Update auth context
        // didLogin expects an object with token and user
        await didLogin({ token, user });

        // Normalize role to handle case sensitivity
        const userRole = user?.role?.toLowerCase()?.trim();
        console.log('🔄 OTP Recovery: User recovered with role:', userRole);
        
        Alert.alert('Success', 'Account recovered successfully!', [
          {
            text: 'OK',
            onPress: () => {
              // Navigate to appropriate dashboard based on role
              if (userRole === 'farmer') {
                console.log('🟢 OTP Recovery: Navigating to FarmerDashboard');
                navigation.reset({
                  index: 0,
                  routes: [{ name: 'FarmerDashboard' }],
                });
              } else if (userRole === 'vet') {
                console.log('🟢 OTP Recovery: Navigating to VetMain');
                navigation.reset({
                  index: 0,
                  routes: [{ name: 'VetMain' }],
                });
              } else if (userRole === 'chemist') {
                console.log('🟢 OTP Recovery: Navigating to ChemistMain');
                navigation.reset({
                  index: 0,
                  routes: [{ name: 'ChemistMain' }],
                });
              } else {
                console.log('🟡 OTP Recovery: Unknown role, going to Onboarding');
                navigation.reset({
                  index: 0,
                  routes: [{ name: 'Onboarding' }],
                });
              }
            },
          },
        ]);
      } else {
        Alert.alert('Error', response.data.message || 'Invalid OTP');
      }
    } catch (error) {
      console.error('Verify OTP Error:', error);
      Alert.alert(
        'Error',
        error.response?.data?.message || 'Invalid OTP. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    if (stage === 'enter-otp') {
      setStage('enter-mobile');
      setOtp('');
    } else {
      navigation.goBack();
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <LinearGradient
        colors={['#2E7D32', '#1976D2']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradient}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={handleBack} style={styles.backButton}>
              <Ionicons name="arrow-back" size={rf(24)} color="#FFFFFF" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Recover Account</Text>
            <View style={{ width: rf(24) }} />
          </View>

          {/* Content */}
          <View style={styles.content}>
            <View style={styles.iconContainer}>
              <Ionicons name="key-outline" size={rf(64)} color="#FFFFFF" />
            </View>

            <Text style={styles.title}>
              {stage === 'enter-mobile'
                ? 'Recover Your Account'
                : 'Enter WhatsApp OTP'}
            </Text>

            <Text style={styles.subtitle}>
              {stage === 'enter-mobile'
                ? 'Enter your mobile number to receive recovery OTP via WhatsApp'
                : 'Check your WhatsApp for the 6-digit OTP code'}
            </Text>

            {stage === 'enter-mobile' ? (
              <View style={styles.form}>
                <View style={styles.inputContainer}>
                  <Ionicons
                    name="call-outline"
                    size={rf(20)}
                    color={Theme.colors.textSecondary}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Enter mobile number"
                    placeholderTextColor={Theme.colors.textSecondary}
                    value={mobile}
                    onChangeText={(text) => {
                      // Allow only digits
                      const cleaned = text.replace(/\D/g, '');
                      if (cleaned.length <= 10) {
                        setMobile(cleaned);
                      }
                    }}
                    keyboardType="phone-pad"
                    maxLength={10}
                    autoFocus
                  />
                </View>

                <Button
                  title="Send OTP via WhatsApp"
                  onPress={handleRequestOTP}
                  loading={loading}
                  style={styles.button}
                />
              </View>
            ) : (
              <View style={styles.form}>
                <View style={styles.inputContainer}>
                  <Ionicons
                    name="lock-closed-outline"
                    size={rf(20)}
                    color={Theme.colors.textSecondary}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Enter 6-digit OTP"
                    placeholderTextColor={Theme.colors.textSecondary}
                    value={otp}
                    onChangeText={(text) => {
                      // Allow only digits
                      const cleaned = text.replace(/\D/g, '');
                      if (cleaned.length <= 6) {
                        setOtp(cleaned);
                      }
                    }}
                    keyboardType="number-pad"
                    maxLength={6}
                    autoFocus
                  />
                </View>

                <Button
                  title="Verify & Recover"
                  onPress={handleVerifyOTP}
                  loading={loading}
                  style={styles.button}
                />

                <TouchableOpacity
                  onPress={handleRequestOTP}
                  style={styles.resendButton}
                >
                  <Text style={styles.resendText}>
                    Didn't receive OTP? Resend
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            <View style={styles.infoBox}>
              <Ionicons
                name="information-circle-outline"
                size={rf(20)}
                color="#FFFFFF"
              />
              <Text style={styles.infoText}>
                {stage === 'enter-mobile'
                  ? 'A new DID identity will be generated after OTP verification. Your old device will no longer have access.'
                  : 'This OTP is valid for 10 minutes. Do not share it with anyone.'}
              </Text>
            </View>
          </View>
        </ScrollView>
      </LinearGradient>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: wp(4),
    paddingTop: hp(6),
    paddingBottom: hp(2),
  },
  backButton: {
    padding: wp(2),
  },
  headerTitle: {
    fontSize: rf(20),
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  content: {
    flex: 1,
    paddingHorizontal: wp(6),
    paddingTop: hp(4),
  },
  iconContainer: {
    alignItems: 'center',
    marginBottom: hp(3),
  },
  title: {
    fontSize: rf(28),
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: hp(1),
  },
  subtitle: {
    fontSize: rf(16),
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
    marginBottom: hp(4),
    lineHeight: rf(22),
  },
  form: {
    width: '100%',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: rf(12),
    paddingHorizontal: wp(4),
    marginBottom: hp(2),
    height: hp(6),
  },
  inputIcon: {
    marginRight: wp(3),
  },
  input: {
    flex: 1,
    fontSize: rf(16),
    color: Theme.colors.text,
  },
  button: {
    marginTop: hp(2),
  },
  resendButton: {
    marginTop: hp(2),
    alignItems: 'center',
  },
  resendText: {
    fontSize: rf(14),
    color: '#FFFFFF',
    textDecorationLine: 'underline',
  },
  infoBox: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: rf(12),
    padding: wp(4),
    marginTop: hp(4),
  },
  infoText: {
    flex: 1,
    fontSize: rf(14),
    color: '#FFFFFF',
    marginLeft: wp(2),
    lineHeight: rf(20),
  },
});

