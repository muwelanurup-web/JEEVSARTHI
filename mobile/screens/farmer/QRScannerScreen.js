import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Modal,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Theme } from '../../constants/Theme';
import { Card } from '../../components/common/Card';
import { useNavigation } from '@react-navigation/native';
import { animalAPI, farmerAPI } from '../../config/api';
import * as SecureStore from 'expo-secure-store';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { wp, hp, rf } from '../../utils/responsive';
import { useAuth } from '../../context/AuthContext';
import { checkProfileCompletion } from '../../utils/profileCompletion';

// Helper function to extract tagId from various QR code formats
const extractTagIdFromQR = (qrData) => {
  if (!qrData || typeof qrData !== 'string') {
    return qrData || '';
  }

  let tagId = qrData;

  // Format 1: Query parameter format - ?tagId=PASHU-123456
  if (qrData.includes('tagId=')) {
    const urlParams = new URLSearchParams(qrData.split('?')[1] || '');
    tagId = urlParams.get('tagId') || qrData;
  }
  // Format 2: Path-based URL - /VERIFY/PASHU-123456 or /verify/PASHU-123456
  else if (qrData.match(/\/verify\/?/i)) {
    const match = qrData.match(/\/verify\/?([^/?]+)/i);
    if (match && match[1]) {
      tagId = match[1].trim();
    } else {
      // Fallback: try to extract from URL path
      try {
        const url = new URL(qrData);
        const pathParts = url.pathname.split('/').filter(p => p);
        if (pathParts.length > 0) {
          tagId = pathParts[pathParts.length - 1];
        }
      } catch (e) {
        // If URL parsing fails, try regex on the whole string
        const pathMatch = qrData.match(/(?:^|\/)(PASHU-[A-Z0-9-]+)(?:\?|$|\/)/i);
        if (pathMatch && pathMatch[1]) {
          tagId = pathMatch[1];
        }
      }
    }
  }
  // Format 3: URL with /scan? format
  else if (qrData.includes('/scan?')) {
    try {
      const url = new URL(qrData);
      tagId = url.searchParams.get('tagId') || qrData;
    } catch (e) {
      // If URL parsing fails, try to extract PASHU-XXXXX pattern
      const tagMatch = qrData.match(/(PASHU-[A-Z0-9-]+)/i);
      if (tagMatch && tagMatch[1]) {
        tagId = tagMatch[1];
      }
    }
  }
  // Format 4: Try to extract PASHU-XXXXX pattern from any string
  else {
    const tagMatch = qrData.match(/(PASHU-[A-Z0-9-]+)/i);
    if (tagMatch && tagMatch[1]) {
      tagId = tagMatch[1];
    }
  }

  // Clean up tagId (remove any trailing slashes, query params, etc.)
  if (tagId) {
    tagId = tagId.split('?')[0].split('/').pop().trim();
  }

  return tagId || qrData;
};

export default function QRScannerScreen() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showGalleryOption, setShowGalleryOption] = useState(false);

  useEffect(() => {
    if (permission && !permission.granted) {
      requestPermission();
    }
  }, [permission]);

  const handleBarCodeScanned = async ({ type, data }) => {
    if (scanned) return;
    
    setScanned(true);
    
    // Check profile completion first
    if (user?.role === 'farmer') {
      const profileCheck = await checkProfileCompletion('farmer');
      if (!profileCheck.isComplete) {
        setScanned(false);
        Alert.alert(
          'Profile Incomplete',
          `Please complete your profile before scanning QR codes.\n\nMissing fields:\n${profileCheck.missingFields.join('\n')}`,
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Go to Profile',
              onPress: () => navigation.navigate('FarmerProfile'),
            },
          ]
        );
        return;
      }
    }
    
    setLoading(true);

    try {
      const token = await SecureStore.getItemAsync('token');
      
      // Determine if this is a barcode (numeric) or QR code (text/URL)
      const isBarcode = type !== 'qr' || /^\d+$/.test(data);
      let searchTagId = data;
      
      // If it's a barcode (numeric), use it directly as ear tag number
      if (isBarcode && /^\d+$/.test(data)) {
        // Barcode is numeric (e.g., "170140770886")
        // Search for animal with this ear tag number
        searchTagId = data;
      } else {
        // QR code - extract tagId from various formats
        searchTagId = extractTagIdFromQR(data);
      }
      
      const response = await animalAPI.scanByTag(searchTagId, token);
      
      if (response.data.success && (response.data.animal || response.data.data)) {
        const animalData = response.data.animal || response.data.data;
        
        // Animal found - navigate to Animal Details
        navigation.navigate('AnimalDetails', {
          animalId: animalData._id,
          animalData: animalData,
        });
      } else {
        // Animal not found - extract data and navigate to Add Animal
        let extractedData = {};
        
        // Use the scanned data as ear tag number
        // For barcodes, it's already numeric (e.g., "170140770886")
        // For QR codes, use extracted tagId or response tagId
        const earTagNumber = isBarcode && /^\d+$/.test(data) ? data : (response.data.tagId || searchTagId);
        extractedData.earTagNumber = earTagNumber;
        
        // Navigate to Add Animal with pre-filled data
        navigation.navigate('AddAnimal', {
          prefillData: extractedData,
          fromQR: true,
        });
      }
    } catch (error) {
      console.error('QR Scan Error:', error);
      
      // On error, try to extract data and navigate to Add Animal
      let extractedData = {};
      const tagId = extractTagIdFromQR(data);
      
      extractedData.earTagNumber = tagId;
      
      // Navigate to Add Animal with pre-filled data
      navigation.navigate('AddAnimal', {
        prefillData: extractedData,
        fromQR: true,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleScanAgain = () => {
    setScanned(false);
  };

  const handleUploadFromGallery = async () => {
    try {
      // Request media library permission
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Gallery permission is required to upload QR code image');
        return;
      }

      // Launch image picker
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images, // Using MediaTypeOptions (works in current version)
        allowsEditing: true,
        quality: 1,
        base64: true, // Get base64 directly from ImagePicker
      });

      if (!result.canceled && result.assets[0]) {
        setLoading(true);
        setShowGalleryOption(false);

        try {
          const asset = result.assets[0];
          
          // Get base64 from ImagePicker result
          if (!asset.base64) {
            Alert.alert('Error', 'Failed to process image. Please try again.');
            setLoading(false);
            return;
          }
          
          // Add data URL prefix
          const imageBase64 = `data:image/jpeg;base64,${asset.base64}`;
          
          // Call backend API to extract QR code from image
          const apiResponse = await farmerAPI.scanQRFromImage(imageBase64);
          
          if (apiResponse.data.success && apiResponse.data.data) {
            // Successfully extracted QR and got animal data
            const animalData = apiResponse.data.data;
            
            // Animal found - navigate to Animal Details
            navigation.navigate('AnimalDetails', {
              animalId: animalData._id,
              animalData: animalData,
            });
          } else {
            // Animal not found - extract tagId from QR data and navigate to Add Animal
            let extractedData = {};
            // Use tagId from response if available, otherwise extract from qrData
            const tagId = apiResponse.data.tagId || extractTagIdFromQR(apiResponse.data.qrData || '');
            
            if (tagId) {
              extractedData.earTagNumber = tagId;
            }
            
            // Navigate to Add Animal with pre-filled data
            navigation.navigate('AddAnimal', {
              prefillData: extractedData,
              fromQR: true,
            });
          }
        } catch (error) {
          console.error('Error processing image:', error);
          Alert.alert(
            'Error',
            error.response?.data?.message || 'Failed to process QR code from image. Please try again.'
          );
          setLoading(false);
        }
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to open gallery. Please try again.');
    }
  };

  if (!permission) {
    return (
      <View style={styles.container}>
        <Text style={styles.message}>Requesting camera permission...</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <Text style={styles.message}>Camera permission denied</Text>
        <TouchableOpacity
          style={styles.button}
          onPress={requestPermission}
        >
          <Text style={styles.buttonText}>Request Permission</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.button}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.buttonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={styles.camera}
        facing="back"
        onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
        barcodeScannerSettings={{
          barcodeTypes: ['qr', 'ean13', 'ean8', 'code128', 'code39', 'code93', 'codabar', 'upc_a', 'upc_e'],
        }}
      />
      {/* Overlay with absolute positioning */}
      <View style={styles.overlay}>
        {/* Header with back button and gallery option */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.headerButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={rf(24)} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.headerButton}
            onPress={() => setShowGalleryOption(true)}
          >
            <Ionicons name="images-outline" size={rf(24)} color="#FFFFFF" />
            <Text style={styles.galleryButtonText}>Gallery</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.scanArea}>
          <View style={styles.corner} />
          <View style={[styles.corner, styles.topRight]} />
          <View style={[styles.corner, styles.bottomLeft]} />
          <View style={[styles.corner, styles.bottomRight]} />
        </View>
        <Text style={styles.label}>Scan Animal Tag</Text>
        <Text style={styles.hintText}>Scan QR code or barcode • Or tap Gallery to upload image</Text>
      </View>

      {/* Gallery Option Modal */}
      <Modal
        visible={showGalleryOption}
        transparent
        animationType="slide"
        onRequestClose={() => setShowGalleryOption(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Upload QR Code from Gallery</Text>
              <TouchableOpacity
                onPress={() => setShowGalleryOption(false)}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={rf(24)} color={Theme.colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalDescription}>
              Select an image containing a QR code or barcode from your gallery
            </Text>
            <TouchableOpacity
              style={styles.uploadButton}
              onPress={handleUploadFromGallery}
              activeOpacity={0.7}
            >
              <Ionicons name="images" size={rf(28)} color="#FFFFFF" />
              <Text style={styles.uploadButtonText}>Choose from Gallery</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => setShowGalleryOption(false)}
              activeOpacity={0.7}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanArea: {
    width: 250,
    height: 250,
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderColor: Theme.colors.primaryGreen,
    top: 0,
    left: 0,
  },
  topRight: {
    top: 0,
    right: 0,
    left: 'auto',
    borderRightWidth: 4,
    borderLeftWidth: 0,
  },
  bottomLeft: {
    bottom: 0,
    top: 'auto',
    borderBottomWidth: 4,
    borderTopWidth: 0,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    top: 'auto',
    left: 'auto',
    borderRightWidth: 4,
    borderBottomWidth: 4,
    borderTopWidth: 0,
    borderLeftWidth: 0,
  },
  label: {
    color: '#FFFFFF',
    fontSize: Theme.typography.fontSize.lg,
    marginTop: Theme.spacing.xl,
    fontWeight: '600',
  },
  message: {
    fontSize: Theme.typography.fontSize.md,
    color: Theme.colors.textPrimary,
    textAlign: 'center',
    marginTop: Theme.spacing.xl,
  },
  button: {
    backgroundColor: Theme.colors.primaryGreen,
    padding: Theme.spacing.md,
    borderRadius: Theme.borderRadius.md,
    marginTop: Theme.spacing.lg,
    alignSelf: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: Theme.typography.fontSize.md,
    fontWeight: '600',
  },
  resultContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: Theme.spacing.md,
  },
  resultCard: {
    backgroundColor: Theme.colors.background,
  },
  resultTitle: {
    fontSize: Theme.typography.fontSize.lg,
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
    marginBottom: Theme.spacing.md,
  },
  resultContent: {
    flexDirection: 'row',
    marginBottom: Theme.spacing.sm,
  },
  resultLabel: {
    fontSize: Theme.typography.fontSize.md,
    color: Theme.colors.textSecondary,
    width: 120,
  },
  resultValue: {
    fontSize: Theme.typography.fontSize.md,
    color: Theme.colors.textPrimary,
    fontWeight: '600',
    flex: 1,
  },
  scanAgainButton: {
    backgroundColor: Theme.colors.primaryGreen,
    padding: Theme.spacing.md,
    borderRadius: Theme.borderRadius.md,
    marginTop: Theme.spacing.md,
    alignItems: 'center',
  },
  scanAgainText: {
    color: '#FFFFFF',
    fontSize: Theme.typography.fontSize.md,
    fontWeight: '600',
  },
  header: {
    position: 'absolute',
    top: hp(4),
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Theme.spacing.md,
    zIndex: 10,
  },
  headerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    paddingHorizontal: Theme.spacing.md,
    paddingVertical: Theme.spacing.sm,
    borderRadius: rf(20),
    gap: wp(2),
  },
  galleryButtonText: {
    color: '#FFFFFF',
    fontSize: rf(Theme.typography.fontSize.sm),
    fontWeight: '600',
    marginLeft: wp(1),
  },
  hintText: {
    color: '#FFFFFF',
    fontSize: rf(Theme.typography.fontSize.sm),
    marginTop: Theme.spacing.sm,
    textAlign: 'center',
    opacity: 0.8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: Theme.colors.background,
    borderTopLeftRadius: rf(24),
    borderTopRightRadius: rf(24),
    padding: Theme.spacing.xl,
    paddingBottom: hp(4),
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Theme.spacing.md,
  },
  modalTitle: {
    fontSize: rf(Theme.typography.fontSize.xl),
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
    flex: 1,
  },
  closeButton: {
    padding: wp(2),
  },
  modalDescription: {
    fontSize: rf(Theme.typography.fontSize.md),
    color: Theme.colors.textSecondary,
    marginBottom: Theme.spacing.xl,
    lineHeight: rf(22),
  },
  modalNote: {
    fontSize: rf(Theme.typography.fontSize.sm),
    color: Theme.colors.warning || '#FF9800',
    fontStyle: 'italic',
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Theme.colors.primaryGreen,
    paddingVertical: Theme.spacing.md,
    paddingHorizontal: Theme.spacing.lg,
    borderRadius: rf(16),
    gap: wp(2),
    marginBottom: Theme.spacing.md,
    ...Theme.shadows.md,
  },
  uploadButtonText: {
    color: '#FFFFFF',
    fontSize: rf(Theme.typography.fontSize.md),
    fontWeight: '600',
  },
  cancelButton: {
    alignItems: 'center',
    paddingVertical: Theme.spacing.md,
  },
  cancelButtonText: {
    color: Theme.colors.textSecondary,
    fontSize: rf(Theme.typography.fontSize.md),
    fontWeight: '500',
  },
});

