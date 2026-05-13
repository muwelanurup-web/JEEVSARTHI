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
import * as IdentityService from '../../services/IdentityService';
import * as SecureStore from 'expo-secure-store';
import { wp, hp, rf } from '../../utils/responsive';

export default function AESRecoveryScreen() {
  const navigation = useNavigation();
  const { didLogin } = useAuth();
  const [mobile, setMobile] = useState('');
  const [pin, setPin] = useState('');
  const [stage, setStage] = useState('enter-mobile'); // 'enter-mobile' or 'enter-pin'
  const [loading, setLoading] = useState(false);
  const [encryptedData, setEncryptedData] = useState(null);

  // Step 1: Request encrypted private key
  const handleRequestKey = async () => {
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
      const response = await recoveryAPI.requestEncryptedKey(cleanMobile);
      if (response.data.success) {
        const data = response.data.data;
        console.log('📦 Received encrypted data:', {
          hasEncryptedKey: !!data.encryptedPrivateKey,
          encryptedKeyLength: data.encryptedPrivateKey?.length || 0,
          did: data.did,
        });
        
        // Validate encrypted key format
        if (!data.encryptedPrivateKey || data.encryptedPrivateKey.length < 64) {
          Alert.alert(
            'Error',
            'Invalid encrypted key format received from server. Please contact support.'
          );
          return;
        }
        
        setEncryptedData(data);
        setStage('enter-pin');
      } else {
        Alert.alert('Error', response.data.message || 'Failed to retrieve encrypted key');
      }
    } catch (error) {
      console.error('Request Encrypted Key Error:', error);
      Alert.alert(
        'Error',
        error.response?.data?.message || 'Failed to retrieve encrypted key. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Decrypt private key and login
  const handleDecryptAndLogin = async () => {
    const trimmedPin = pin.trim();
    
    if (!trimmedPin || trimmedPin.length < 4 || trimmedPin.length > 6) {
      Alert.alert('Error', 'Please enter your 4-6 digit PIN that you set during signup');
      return;
    }
    
    // Warn if PIN looks like mobile number digits
    if (mobile && trimmedPin.length === 4 && mobile.includes(trimmedPin)) {
      Alert.alert(
        'Warning',
        'The PIN you entered matches part of your mobile number. Please make sure you are entering the PIN you set during signup, not your mobile number.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Continue', onPress: () => proceedWithDecryption(trimmedPin) },
        ]
      );
      return;
    }
    
    proceedWithDecryption(trimmedPin);
  };
  
  const proceedWithDecryption = async (trimmedPin) => {

    if (!encryptedData) {
      Alert.alert('Error', 'Encrypted data not found. Please try again.');
      return;
    }

    setLoading(true);
    try {
      // Clean mobile: remove all non-digits
      // IMPORTANT: This will be normalized inside generateEncryptionKey
      // But we should pass the original format to match signup
      let cleanMobile = mobile.replace(/\D/g, '');
      
      // If it's 10 digits, we can pass it as-is (normalization will add 91)
      // If user entered with +91, it will be 11 digits after cleaning
      console.log('📱 Recovery - Mobile input:', mobile);
      console.log('📱 Recovery - Cleaned mobile:', cleanMobile);
      console.log('📱 Recovery - PIN:', trimmedPin?.length ? '***' : 'empty');
      
      // Decrypt private key using mobile + PIN
      // The generateEncryptionKey function will normalize the mobile format
      const privateKey = await IdentityService.decryptPrivateKey(
        encryptedData.encryptedPrivateKey,
        cleanMobile, // Pass cleaned mobile (normalization happens inside)
        trimmedPin // Use trimmed PIN
      );

      // Verify DID matches by generating DID from decrypted private key
      const { did: generatedDID } = await IdentityService.generateDID(privateKey);
      
      if (generatedDID !== encryptedData.did) {
        throw new Error('DID verification failed. Invalid PIN or corrupted data.');
      }

      // Save decrypted private key to SecureStore
      await IdentityService.saveIdentity(privateKey, encryptedData.did);

      // Verify with backend and get token
      const verifyResponse = await recoveryAPI.verifyDecryptedKey(cleanMobile, encryptedData.did);
      
      if (verifyResponse.data.success) {
        const { token, user } = verifyResponse.data.data;

        // Validate token and user before proceeding
        if (!token || !user) {
          console.error('❌ Recovery: Missing token or user in response', {
            hasToken: !!token,
            hasUser: !!user,
            response: verifyResponse.data
          });
          Alert.alert('Error', 'Invalid response from server. Please try again.');
          setLoading(false);
          return;
        }

        // Save token and user data
        // Ensure token is a string
        const tokenString = typeof token === 'string' ? token : String(token);
        await SecureStore.setItemAsync('token', tokenString);
        
        // Ensure user is properly stringified
        const userString = typeof user === 'string' ? user : JSON.stringify(user);
        await SecureStore.setItemAsync('user', userString);

        // Update auth context
        // didLogin expects an object with token and user
        try {
          await didLogin({ token, user });
        } catch (error) {
          console.error('❌ Error in didLogin after recovery:', error);
          Alert.alert('Error', error.message || 'Failed to complete login. Please try again.');
          setLoading(false);
          return;
        }

        // Normalize role to handle case sensitivity
        const userRole = user?.role?.toLowerCase()?.trim();
        console.log('🔄 AES Recovery: User recovered with role:', userRole);
        
        Alert.alert('Success', 'Account recovered successfully!', [
          {
            text: 'OK',
            onPress: () => {
              // Navigate to appropriate dashboard based on role
              if (userRole === 'farmer') {
                console.log('🟢 AES Recovery: Navigating to FarmerDashboard');
                navigation.reset({
                  index: 0,
                  routes: [{ name: 'FarmerDashboard' }],
                });
              } else if (userRole === 'vet') {
                console.log('🟢 AES Recovery: Navigating to VetMain');
                navigation.reset({
                  index: 0,
                  routes: [{ name: 'VetMain' }],
                });
              } else if (userRole === 'chemist') {
                console.log('🟢 AES Recovery: Navigating to ChemistMain');
                navigation.reset({
                  index: 0,
                  routes: [{ name: 'ChemistMain' }],
                });
              } else {
                console.log('🟡 AES Recovery: Unknown role, going to Onboarding');
                navigation.reset({
                  index: 0,
                  routes: [{ name: 'Onboarding' }],
                });
              }
            },
          },
        ]);
      } else {
        Alert.alert('Error', verifyResponse.data.message || 'Verification failed');
      }
    } catch (error) {
      console.error('Decrypt Error:', error);
      Alert.alert(
        'Error',
        error.message || 'Decryption failed. Please check your PIN and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    if (stage === 'enter-pin') {
      setStage('enter-mobile');
      setPin('');
      setEncryptedData(null);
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
            <Text style={styles.headerTitle}>Recover Account (PIN)</Text>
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
                : 'Enter Your PIN'}
            </Text>

            <Text style={styles.subtitle}>
              {stage === 'enter-mobile'
                ? 'Enter your mobile number to retrieve your encrypted backup'
                : 'Enter the PIN you set during signup to decrypt your private key'}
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
                  title="Get Encrypted Backup"
                  onPress={handleRequestKey}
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
                    placeholder="Enter your PIN"
                    placeholderTextColor={Theme.colors.textSecondary}
                    value={pin}
                    onChangeText={(text) => {
                      // Allow only digits
                      const cleaned = text.replace(/\D/g, '');
                      if (cleaned.length <= 6) {
                        setPin(cleaned);
                      }
                    }}
                    keyboardType="number-pad"
                    secureTextEntry
                    maxLength={6}
                    autoFocus
                  />
                </View>

                <Button
                  title="Decrypt & Recover"
                  onPress={handleDecryptAndLogin}
                  loading={loading}
                  style={styles.button}
                />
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
                  ? 'Your private key is encrypted and stored securely. Only you can decrypt it with your PIN.'
                  : 'Your private key will be decrypted locally on your device. It never leaves your device unencrypted.'}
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

