import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../../constants/Theme';
import { useNavigation } from '@react-navigation/native';
import { chemistAPI, farmerAPI } from '../../config/api';
import { wp, hp, rf } from '../../utils/responsive';
import * as ImagePicker from 'expo-image-picker';

export default function ChemistQRScannerScreen() {
  const navigation = useNavigation();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [loading, setLoading] = useState(false);

  const processQRCode = async (qrData) => {
    if (!qrData) {
      Alert.alert('Error', 'No QR code found in image');
      setLoading(false);
      return;
    }

    try {
      // Extract QR code value
      let qrCodeValue = qrData;
      
      // Handle different QR code formats
      if (qrData.includes('AHC-')) {
        // Extract AHC code
        const match = qrData.match(/AHC-([A-Z0-9-]+)/);
        if (match) {
          qrCodeValue = `AHC-${match[1]}`;
        }
      }

      // Call API to get prescriptions or farmer health card
      const response = await chemistAPI.scanQR(qrCodeValue);

      if (response.data.success) {
        const data = response.data.data;
        
        // Check if it's a farmer health card (master QR) or animal health card
        if (data.type === 'farmer_health_card') {
          // Navigate to farmer health card view
          navigation.navigate('ChemistFarmerHealthCard', {
            farmer: data.farmer,
            farmerProfile: data.farmerProfile,
            animals: data.animals,
            prescriptions: data.prescriptions,
          });
        } else {
          // Navigate to prescriptions list for single animal
          navigation.navigate('ChemistPrescriptionList', {
            animal: data.animal,
            farmer: data.farmer,
            prescriptions: data.prescriptions,
            qrCode: qrCodeValue,
          });
        }
      } else {
        Alert.alert('Error', response.data.message || 'Failed to scan QR code');
        setScanned(false);
        setLoading(false);
      }
    } catch (error) {
      Alert.alert(
        'Error',
        error.response?.data?.message || 'Failed to scan QR code. Please try again.'
      );
      setScanned(false);
      setLoading(false);
    }
  };

  const handleBarCodeScanned = async ({ type, data }) => {
    if (scanned || loading) return;

    setScanned(true);
    setLoading(true);
    await processQRCode(data);
  };

  const handleImagePicker = async () => {
    try {
      // Request media library permission
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'We need access to your photos to scan QR codes');
        return;
      }

      // Launch image picker
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 1,
        base64: true,
      });

      if (!result.canceled && result.assets[0]) {
        setLoading(true);
        setScanned(true);

        try {
          const asset = result.assets[0];
          
          // Get base64 from ImagePicker result
          if (!asset.base64) {
            Alert.alert('Error', 'Failed to process image. Please try again.');
            setLoading(false);
            setScanned(false);
            return;
          }
          
          // Add data URL prefix
          const imageBase64 = `data:image/jpeg;base64,${asset.base64}`;
          
          // Call backend API to extract QR code from image
          const apiResponse = await farmerAPI.scanQRFromImage(imageBase64);
          
          if (apiResponse.data.success) {
            // Check if it's a farmer QR code
            if (apiResponse.data.isFarmerQR && apiResponse.data.qrData) {
              // Use the QR data directly with chemist scan API
              const qrData = apiResponse.data.qrData;
              await processQRCode(qrData);
            } else if (apiResponse.data.qrData) {
              // Regular animal QR code
              const qrData = apiResponse.data.qrData;
              await processQRCode(qrData);
            } else {
              Alert.alert('Error', 'No QR code found in the selected image. Please try another image.');
              setLoading(false);
              setScanned(false);
            }
          } else {
            Alert.alert('Error', 'No QR code found in the selected image. Please try another image.');
            setLoading(false);
            setScanned(false);
          }
        } catch (error) {
          Alert.alert(
            'Error',
            error.response?.data?.message || 'Failed to extract QR code from image. Please try again.'
          );
          setLoading(false);
          setScanned(false);
        }
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to open gallery. Please try again.');
    }
  };

  if (!permission) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color={Theme.colors.primaryGreen} />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <LinearGradient
          colors={['#2E7D32', '#1976D2']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.header}
        >
          <View style={styles.headerContent}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
              <Ionicons name="arrow-back" size={rf(24)} color="#FFFFFF" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Scan QR Code</Text>
            <View style={{ width: wp(10) }} />
          </View>
        </LinearGradient>
        <View style={styles.permissionContainer}>
          <Ionicons name="camera-outline" size={rf(64)} color={Theme.colors.textSecondary} />
          <Text style={styles.permissionTitle}>Camera Permission Required</Text>
          <Text style={styles.permissionText}>
            We need access to your camera to scan QR codes
          </Text>
          <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
            <Text style={styles.permissionButtonText}>Grant Permission</Text>
          </TouchableOpacity>
        </View>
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
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={rf(24)} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Scan Health Card</Text>
          <View style={{ width: wp(10) }} />
        </View>
      </LinearGradient>

      <CameraView
        style={styles.camera}
        facing="back"
        onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
        barcodeScannerSettings={{
          barcodeTypes: ['qr'],
        }}
      >
        <View style={styles.overlay}>
          <View style={styles.scanArea}>
            <View style={[styles.corner, styles.topLeft]} />
            <View style={[styles.corner, styles.topRight]} />
            <View style={[styles.corner, styles.bottomLeft]} />
            <View style={[styles.corner, styles.bottomRight]} />
          </View>
          <Text style={styles.instructionText}>
            Position the QR code within the frame
          </Text>
          {loading && (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#FFFFFF" />
              <Text style={styles.loadingText}>Processing...</Text>
            </View>
          )}
        </View>
      </CameraView>

      {!loading && (
        <View style={styles.bottomButtonsContainer}>
          {scanned && (
            <TouchableOpacity
              style={styles.scanAgainButton}
              onPress={() => setScanned(false)}
            >
              <Ionicons name="refresh" size={rf(20)} color="#FFFFFF" />
              <Text style={styles.scanAgainButtonText}>Scan Again</Text>
            </TouchableOpacity>
          )}
          
          <TouchableOpacity
            style={styles.galleryButton}
            onPress={handleImagePicker}
            disabled={loading}
          >
            <Ionicons name="images-outline" size={rf(20)} color="#FFFFFF" />
            <Text style={styles.galleryButtonText}>Upload from Gallery</Text>
          </TouchableOpacity>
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
  header: {
    paddingTop: hp(6),
    paddingBottom: hp(2),
    paddingHorizontal: wp(4),
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    width: wp(10),
    height: wp(10),
    borderRadius: wp(5),
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: rf(20),
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  camera: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanArea: {
    width: wp(70),
    height: wp(70),
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: wp(8),
    height: wp(8),
    borderColor: '#FFFFFF',
  },
  topLeft: {
    top: 0,
    left: 0,
    borderTopWidth: 4,
    borderLeftWidth: 4,
  },
  topRight: {
    top: 0,
    right: 0,
    borderTopWidth: 4,
    borderRightWidth: 4,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 4,
    borderRightWidth: 4,
  },
  instructionText: {
    color: '#FFFFFF',
    fontSize: rf(16),
    marginTop: hp(4),
    textAlign: 'center',
    paddingHorizontal: wp(8),
  },
  loadingContainer: {
    marginTop: hp(4),
    alignItems: 'center',
  },
  loadingText: {
    color: '#FFFFFF',
    fontSize: rf(14),
    marginTop: hp(1),
  },
  bottomButtonsContainer: {
    position: 'absolute',
    bottom: hp(4),
    left: 0,
    right: 0,
    alignItems: 'center',
    gap: hp(1.5),
    paddingHorizontal: wp(4),
  },
  scanAgainButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.primaryGreen,
    paddingVertical: hp(1.5),
    paddingHorizontal: wp(8),
    borderRadius: rf(25),
    gap: wp(2),
    width: '100%',
    maxWidth: wp(80),
    justifyContent: 'center',
  },
  scanAgainButtonText: {
    color: '#FFFFFF',
    fontSize: rf(16),
    fontWeight: '600',
  },
  galleryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#6366F1',
    paddingVertical: hp(1.5),
    paddingHorizontal: wp(8),
    borderRadius: rf(25),
    gap: wp(2),
    width: '100%',
    maxWidth: wp(80),
    justifyContent: 'center',
  },
  galleryButtonText: {
    color: '#FFFFFF',
    fontSize: rf(16),
    fontWeight: '600',
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: wp(8),
  },
  permissionTitle: {
    fontSize: rf(20),
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
    marginTop: hp(2),
    marginBottom: hp(1),
  },
  permissionText: {
    fontSize: rf(14),
    color: Theme.colors.textSecondary,
    textAlign: 'center',
    marginBottom: hp(4),
  },
  permissionButton: {
    backgroundColor: Theme.colors.primaryGreen,
    paddingVertical: hp(2),
    paddingHorizontal: wp(8),
    borderRadius: rf(12),
  },
  permissionButtonText: {
    color: '#FFFFFF',
    fontSize: rf(16),
    fontWeight: '600',
  },
});

