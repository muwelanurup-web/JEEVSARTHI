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

export default function FaceRegisterScreen() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const { t } = useLanguage();
  const [permission, requestPermission] = useCameraPermissions();
  const [loading, setLoading] = useState(false);
  const cameraRef = useRef(null);

  const takePicture = async () => {
    if (!cameraRef.current) {
      Alert.alert('Error', 'Camera is not ready. Please wait a moment.');
      return;
    }

    if (!permission?.granted) {
      const result = await requestPermission();
      if (!result.granted) {
        Alert.alert('Permission Denied', 'Camera permission is required for face registration.');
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
      
      const response = await faceAPI.register(imageBase64);
      
      if (response.data.success) {
        Alert.alert(
          'Success',
          'Face registered successfully! You can now use face login.',
          [
            {
              text: 'OK',
              onPress: () => navigation.goBack(),
            },
          ]
        );
      } else {
        throw new Error(response.data.message || 'Face registration failed');
      }
    } catch (error) {
      // Face registration error
      const errorMessage = error.response?.data?.message || error.message || 'Failed to register face';
      
      if (errorMessage.includes('Fake face')) {
        Alert.alert(
          'Invalid Face',
          'Please use a real face image. Photos of photos or videos are not allowed.',
          [{ text: 'OK' }]
        );
      } else if (errorMessage.includes('No face detected')) {
        Alert.alert(
          'No Face Detected',
          'Please ensure your face is clearly visible in the camera.',
          [{ text: 'OK' }]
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
          Please enable camera permission to register your face.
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
        <Text style={styles.headerTitle}>Face Registration</Text>
        <View style={{ width: rf(24) }} />
      </LinearGradient>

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
              Capture a clear selfie. Make sure your face is well-lit and fully visible.
            </Text>
          </View>

          <View style={styles.faceGuide}>
            <View style={styles.faceGuideBorder} />
          </View>

          <View style={styles.bottomContainer}>
            <TouchableOpacity
              style={[styles.captureButton, loading && styles.captureButtonDisabled]}
              onPress={takePicture}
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

