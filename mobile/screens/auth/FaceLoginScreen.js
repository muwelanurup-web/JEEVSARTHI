import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Dimensions,
  Platform,
  TextInput,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../../constants/Theme';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { faceAPI } from '../../config/api';
import { wp, hp, rf } from '../../utils/responsive';
import { useLanguage } from '../../context/LanguageContext';

const { width, height } = Dimensions.get('window');

export default function FaceLoginScreen() {
  const navigation = useNavigation();
  const { didLogin } = useAuth();
  const { t } = useLanguage();
  const [permission, requestPermission] = useCameraPermissions();
  const [loading, setLoading] = useState(false);
  const [phone, setPhone] = useState('');
  const [showPhoneInput, setShowPhoneInput] = useState(true);
  const cameraRef = useRef(null);

  const loginWithFace = async () => {
    if (!phone.trim()) {
      Alert.alert('Error', 'Please enter your phone number');
      return;
    }

    if (!cameraRef.current) {
      Alert.alert('Error', 'Camera is not ready. Please wait a moment.');
      return;
    }

    if (!permission?.granted) {
      const result = await requestPermission();
      if (!result.granted) {
        Alert.alert('Permission Denied', 'Camera permission is required for face login.');
        return;
      }
    }

    setLoading(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({
        base64: true,
        quality: 0.8,
      });

      if (!photo.base64) {
        throw new Error('Failed to capture image');
      }

      // Send to backend
      const imageBase64 = `data:image/jpeg;base64,${photo.base64}`;
      
      const response = await faceAPI.login(null, phone.trim(), imageBase64);
      
      if (response.data.success) {
        // Save token and user data using didLogin method
        const { token, user } = response.data;
        
        const loginResult = await didLogin({ token, user });
        
        if (loginResult.success) {
          // Navigate to appropriate dashboard based on role
          if (user.role === 'farmer') {
            navigation.replace('FarmerDashboard');
          } else if (user.role === 'vet') {
            navigation.replace('VetMain');
          } else {
            navigation.replace('RoleSelection');
          }
        } else {
          throw new Error(loginResult.error || 'Failed to save login data');
        }
      } else {
        throw new Error(response.data.message || 'Face login failed');
      }
    } catch (error) {
      // Face login error
      const errorMessage = error.response?.data?.message || error.message || 'Failed to login with face';
      
      if (errorMessage.includes('Fake face') || errorMessage.includes('Fake face detected')) {
        Alert.alert(
          'Invalid Face Detected',
          'Please use a real face image. Photos of photos or videos are not allowed.',
          [
            {
              text: 'Try Again',
              onPress: () => {
                // Allow retry
              }
            },
            {
              text: 'Cancel',
              style: 'cancel',
              onPress: () => navigation.goBack()
            }
          ]
        );
      } else if (errorMessage.includes('Face mismatch') || errorMessage.includes('mismatch') || errorMessage.includes('not working properly')) {
        const isDevelopmentIssue = errorMessage.includes('development environment') || errorMessage.includes('not working properly');
        
        Alert.alert(
          isDevelopmentIssue ? 'Face Recognition Issue' : 'Face Not Recognized',
          isDevelopmentIssue 
            ? 'Face recognition is not working properly in development mode. Please ensure InsightFace is installed for production use.'
            : 'Your face does not match the registered face. Please ensure:\n• Good lighting\n• Face clearly visible\n• Same person who registered\n\nOr try using another login method.',
          [
            {
              text: 'Try Again',
              style: 'default',
              onPress: () => {
                // Allow retry
              }
            },
            {
              text: 'Use Other Login',
              style: 'cancel',
              onPress: () => navigation.goBack()
            }
          ]
        );
      } else if (errorMessage.includes('Face login not enabled') || errorMessage.includes('not enabled') || errorMessage.includes('enable it first')) {
        Alert.alert(
          'Face Login Not Enabled',
          'Face login is not enabled for this account. Please login with your regular method first, then enable Face Login from Profile → Settings.',
          [
            {
              text: 'OK',
              onPress: () => navigation.goBack()
            }
          ]
        );
      } else if (errorMessage.includes('Face not detected') || errorMessage.includes('No face detected')) {
        Alert.alert(
          'No Face Detected',
          'Please ensure your face is clearly visible in the camera. Make sure you are in good lighting.',
          [
            {
              text: 'Try Again',
              onPress: () => {
                // Allow user to try again
              }
            },
            {
              text: 'Cancel',
              style: 'cancel',
              onPress: () => navigation.goBack()
            }
          ]
        );
      } else if (errorMessage.includes('User not found') || errorMessage.includes('not found')) {
        Alert.alert(
          'User Not Found',
          'No account found with this phone number. Please check your phone number or sign up first.',
          [
            {
              text: 'OK',
              onPress: () => navigation.goBack()
            }
          ]
        );
      } else {
        Alert.alert('Error', errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  if (!permission) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color={Theme.colors.primaryGreen} />
        <Text style={styles.loadingText}>Requesting camera permission...</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <Ionicons name="camera-outline" size={rf(64)} color={Theme.colors.textSecondary} />
        <Text style={styles.errorTitle}>Camera Permission Required</Text>
        <Text style={styles.errorText}>
          Please enable camera permission to use face login.
        </Text>
        <TouchableOpacity
          style={styles.button}
          onPress={requestPermission}
        >
          <Text style={styles.buttonText}>Grant Permission</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.button, { marginTop: Theme.spacing.md, backgroundColor: 'transparent' }]}
          onPress={() => navigation.goBack()}
        >
          <Text style={[styles.buttonText, { color: Theme.colors.primaryGreen }]}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#2E7D32', '#1976D2']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={rf(24)} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Face Login</Text>
        <View style={{ width: rf(24) }} />
      </LinearGradient>

      {showPhoneInput ? (
        <View style={styles.inputContainer}>
          <View style={styles.inputCard}>
            <Text style={styles.inputTitle}>Enter Your Phone Number</Text>
            <Text style={styles.inputSubtitle}>
              Enter your registered phone number to login with face recognition
            </Text>
            <TextInput
              style={styles.textInput}
              value={phone}
              onChangeText={setPhone}
              placeholder="Enter phone number"
              placeholderTextColor={Theme.colors.textSecondary}
              keyboardType="phone-pad"
              maxLength={10}
            />
            <TouchableOpacity
              style={[styles.proceedButton, !phone.trim() && styles.proceedButtonDisabled]}
              onPress={() => {
                if (phone.trim()) {
                  setShowPhoneInput(false);
                }
              }}
              disabled={!phone.trim()}
            >
              <Text style={styles.proceedButtonText}>Proceed</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={styles.cameraContainer}>
          <CameraView
            ref={cameraRef}
            style={styles.camera}
            facing="front"
          />
          <View style={styles.overlay}>
            <View style={styles.instructionContainer}>
              <Text style={styles.instructionTitle}>Look into the camera</Text>
              <Text style={styles.instructionText}>
                Position your face within the guide and tap the camera button.
              </Text>
            </View>

            <View style={styles.faceGuide}>
              <View style={styles.faceGuideBorder} />
            </View>

            <View style={styles.bottomContainer}>
              <TouchableOpacity
                style={[styles.captureButton, loading && styles.captureButtonDisabled]}
                onPress={loginWithFace}
                disabled={loading}
                activeOpacity={0.8}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Ionicons name="camera" size={rf(32)} color="#FFFFFF" />
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  loadingText: {
    marginTop: Theme.spacing.md,
    fontSize: rf(Theme.typography.fontSize.md),
    color: Theme.colors.textSecondary,
    textAlign: 'center',
  },
  header: {
    paddingTop: hp(6),
    paddingBottom: hp(2),
    paddingHorizontal: wp(4),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    width: rf(40),
    height: rf(40),
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: rf(Theme.typography.fontSize.xl),
    fontWeight: 'bold',
    color: '#FFFFFF',
    flex: 1,
    textAlign: 'center',
  },
  inputContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: wp(8),
    backgroundColor: Theme.colors.background,
  },
  inputCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: rf(24),
    padding: Theme.spacing.xl,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  inputTitle: {
    fontSize: rf(Theme.typography.fontSize.xl),
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
    marginBottom: hp(1),
    textAlign: 'center',
  },
  inputSubtitle: {
    fontSize: rf(Theme.typography.fontSize.sm),
    color: Theme.colors.textSecondary,
    marginBottom: Theme.spacing.xl,
    textAlign: 'center',
  },
  textInput: {
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: Theme.borderRadius.md,
    paddingHorizontal: Theme.spacing.md,
    paddingVertical: Theme.spacing.md,
    fontSize: rf(Theme.typography.fontSize.md),
    color: Theme.colors.textPrimary,
    marginBottom: Theme.spacing.lg,
  },
  proceedButton: {
    backgroundColor: Theme.colors.primaryGreen,
    borderRadius: Theme.borderRadius.lg,
    paddingVertical: Theme.spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  proceedButtonDisabled: {
    opacity: 0.5,
  },
  proceedButtonText: {
    color: '#FFFFFF',
    fontSize: rf(Theme.typography.fontSize.md),
    fontWeight: 'bold',
  },
  cameraContainer: {
    flex: 1,
    position: 'relative',
  },
  camera: {
    flex: 1,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  instructionContainer: {
    marginTop: hp(8),
    paddingHorizontal: wp(8),
    alignItems: 'center',
  },
  instructionTitle: {
    fontSize: rf(Theme.typography.fontSize.xl),
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: hp(1),
    textAlign: 'center',
  },
  instructionText: {
    fontSize: rf(Theme.typography.fontSize.md),
    color: '#FFFFFF',
    textAlign: 'center',
    opacity: 0.9,
  },
  faceGuide: {
    width: width * 0.7,
    height: width * 0.9,
    justifyContent: 'center',
    alignItems: 'center',
  },
  faceGuideBorder: {
    width: '100%',
    height: '100%',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    borderRadius: width * 0.35,
    borderStyle: 'dashed',
  },
  bottomContainer: {
    marginBottom: hp(8),
    alignItems: 'center',
  },
  captureButton: {
    width: rf(80),
    height: rf(80),
    borderRadius: rf(40),
    backgroundColor: Theme.colors.primaryGreen,
    justifyContent: 'center',
    alignItems: 'center',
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
  captureButtonDisabled: {
    opacity: 0.5,
  },
  button: {
    marginTop: Theme.spacing.xl,
    paddingHorizontal: Theme.spacing.xl,
    paddingVertical: Theme.spacing.md,
    backgroundColor: Theme.colors.primaryGreen,
    borderRadius: Theme.borderRadius.lg,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: rf(Theme.typography.fontSize.md),
    fontWeight: 'bold',
  },
  errorTitle: {
    fontSize: rf(Theme.typography.fontSize.xl),
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
    marginTop: Theme.spacing.xl,
    marginBottom: Theme.spacing.md,
    textAlign: 'center',
  },
  errorText: {
    fontSize: rf(Theme.typography.fontSize.md),
    color: Theme.colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: Theme.spacing.xl,
    marginBottom: Theme.spacing.xl,
  },
});

