import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  Alert,
  ActivityIndicator,
  Modal,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../../constants/Theme';
import { useNavigation, useRoute } from '@react-navigation/native';
import { consultationAPI, farmerAPI } from '../../config/api';
import { useAuth } from '../../context/AuthContext';
import { wp, hp, rf } from '../../utils/responsive';
import * as ImagePicker from 'expo-image-picker';
import { checkProfileCompletion } from '../../utils/profileCompletion';

export default function RequestConsultationScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { user } = useAuth();
  const { vetId, vetName, latitude, longitude, allVets } = route.params || {};
  const [selectedAnimal, setSelectedAnimal] = useState(null);
  const [animals, setAnimals] = useState([]);
  const [symptoms, setSymptoms] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingAnimals, setLoadingAnimals] = useState(true);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showAnimalModal, setShowAnimalModal] = useState(false);

  useEffect(() => {
    // Initialize mobile number from user profile
    if (user?.phone) {
      let phone = user.phone.replace(/\D/g, '');
      if (phone.length > 10) {
        phone = phone.slice(-10);
      }
      setMobileNumber(phone);
    }
  }, [user]);

  useEffect(() => {
    loadAnimals();
  }, []);

  const loadAnimals = async () => {
    try {
      setLoadingAnimals(true);
      const response = await farmerAPI.getAnimals();
      if (response.data.success) {
        setAnimals(response.data.data || []);
      }
    } catch (error) {
      console.error('Error loading animals:', error);
    } finally {
      setLoadingAnimals(false);
    }
  };

  const handleImagePick = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Please grant camera roll permissions');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.All,
        allowsEditing: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setAttachments(prev => [...prev, result.assets[0].uri]);
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to pick file');
    }
  };

  const removeAttachment = (index) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    // Check profile completion first
    if (user?.role === 'farmer') {
      const profileCheck = await checkProfileCompletion('farmer');
      if (!profileCheck.isComplete) {
        Alert.alert(
          'Profile Incomplete',
          `Please complete your profile before requesting consultation.\n\nMissing fields:\n${profileCheck.missingFields.join('\n')}`,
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

    if (!selectedAnimal) {
      Alert.alert('Error', 'Please select an animal');
      return;
    }
    if (!symptoms.trim()) {
      Alert.alert('Error', 'Please describe the symptoms or concern');
      return;
    }
    if (!latitude || !longitude) {
      Alert.alert('Error', 'Location not available');
      return;
    }

    // Format and validate mobile number
    let formattedMobile = mobileNumber.replace(/\D/g, ''); // Remove non-digits
    if (formattedMobile.length > 10) {
      formattedMobile = formattedMobile.slice(-10); // Take last 10 digits
    }
    
    // Validate mobile number
    if (!formattedMobile || formattedMobile.length !== 10) {
      Alert.alert('Error', 'Please enter a valid 10-digit mobile number');
      return;
    }

    setLoading(true);
    try {
      // Create FormData for file upload (FormData is global in React Native)
      const formData = new FormData();

      // Add text fields
      formData.append('symptom', symptoms.trim());
      formData.append('mobileNumber', formattedMobile);
      formData.append('location[lat]', latitude.toString());
      formData.append('location[lng]', longitude.toString());
      formData.append('animalId', selectedAnimal._id);
      formData.append('radius', '25000');
      
      // Add selected vet IDs
      const vetIds = vetId ? [vetId] : (allVets || []);
      if (vetIds.length > 0) {
        vetIds.forEach((id, index) => {
          formData.append(`selectedVetIds[${index}]`, id);
        });
      }

      // Add images
      if (attachments.length > 0) {
        for (let i = 0; i < attachments.length; i++) {
          const uri = attachments[i];
          const filename = uri.split('/').pop() || `image_${i}.jpg`;
          const match = /\.(\w+)$/.exec(filename);
          const type = match ? `image/${match[1]}` : `image/jpeg`;
          
          // React Native FormData format
          formData.append('images', {
            uri: Platform.OS === 'ios' ? uri.replace('file://', '') : uri,
            type: type,
            name: filename,
          });
        }
      }

      const response = await consultationAPI.createConsultation(formData);
      
      if (response.data.success) {
        setShowSuccessModal(true);
      } else {
        Alert.alert('Error', response.data.message || 'Failed to submit consultation request');
      }
    } catch (error) {
      console.error('Error submitting consultation:', error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to submit consultation request');
    } finally {
      setLoading(false);
    }
  };

  const handleSuccessOk = () => {
    setShowSuccessModal(false);
    navigation.goBack();
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerButton}>
          <Ionicons name="arrow-back" size={rf(24)} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Request Consultation</Text>
        <View style={styles.headerButton} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Animal Selector Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Which animal needs help?</Text>
          <View style={styles.animalSelector}>
            {animals.map((animal) => (
              <TouchableOpacity
                key={animal._id}
                style={[
                  styles.animalChip,
                  selectedAnimal?._id === animal._id && styles.animalChipSelected,
                ]}
                onPress={() => setSelectedAnimal(animal)}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.animalChipText,
                    selectedAnimal?._id === animal._id && styles.animalChipTextSelected,
                  ]}
                >
                  {animal.animalName} - #{animal.pashuAadhaarId || 'N/A'}
                </Text>
                {selectedAnimal?._id === animal._id && (
                  <Ionicons name="checkmark-circle" size={rf(20)} color="#16A34A" />
                )}
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={styles.addAnimalChip}
              onPress={() => navigation.navigate('AddAnimal')}
              activeOpacity={0.7}
            >
              <Ionicons name="add" size={rf(20)} color={Theme.colors.primaryGreen} />
              <Text style={styles.addAnimalText}>Add Animal</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Mobile Number Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Mobile Number</Text>
          <View style={styles.inputContainer}>
            <Ionicons name="call-outline" size={rf(20)} color="#6B7280" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Enter 10-digit mobile number"
              placeholderTextColor="#9CA3AF"
              value={mobileNumber}
              onChangeText={(text) => {
                // Only allow digits and limit to 10
                const digits = text.replace(/\D/g, '').slice(0, 10);
                setMobileNumber(digits);
              }}
              keyboardType="phone-pad"
              maxLength={10}
            />
          </View>
        </View>

        {/* Symptoms Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Symptoms or Concern</Text>
          <TextInput
            style={styles.textArea}
            placeholder="Describe the symptoms, behavior changes, or any concerns you have..."
            placeholderTextColor="#9CA3AF"
            value={symptoms}
            onChangeText={setSymptoms}
            multiline
            numberOfLines={5}
            textAlignVertical="top"
          />
        </View>

        {/* Media Upload Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Upload Photos or Videos</Text>
          <TouchableOpacity style={styles.uploadContainer} onPress={handleImagePick}>
            <Ionicons name="cloud-upload" size={rf(48)} color="#2563EB" />
            <Text style={styles.uploadText}>
              <Text style={styles.uploadBold}>Click to upload</Text> or drag and drop
            </Text>
            <Text style={styles.uploadSubtext}>
              This helps the veterinarian understand the issue better.
            </Text>
          </TouchableOpacity>

          {attachments.length > 0 && (
            <View style={styles.attachmentsContainer}>
              {attachments.map((uri, index) => (
                <View key={index} style={styles.attachmentItem}>
                  <Image source={{ uri }} style={styles.attachmentImage} />
                  <TouchableOpacity
                    style={styles.removeAttachmentButton}
                    onPress={() => removeAttachment(index)}
                  >
                    <Ionicons name="close-circle" size={rf(20)} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Submit Button */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.submitButton}
          onPress={handleSubmit}
          disabled={loading || !selectedAnimal || !symptoms.trim() || mobileNumber.length !== 10}
          activeOpacity={0.8}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.submitButtonText}>Submit Consultation Request</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Success Modal */}
      <Modal
        visible={showSuccessModal}
        transparent
        animationType="fade"
        onRequestClose={handleSuccessOk}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.successIconContainer}>
              <Ionicons name="checkmark-circle" size={rf(64)} color={Theme.colors.primaryGreen} />
            </View>
            <Text style={styles.modalTitle}>Request Submitted!</Text>
            <Text style={styles.modalText}>
              Your consultation request has been sent successfully. A veterinarian will review your case and get back to you shortly.
            </Text>
            <TouchableOpacity style={styles.modalButton} onPress={handleSuccessOk}>
              <Text style={styles.modalButtonText}>OK</Text>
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
    backgroundColor: Theme.colors.backgroundLight,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: wp(4),
    paddingVertical: hp(2),
    backgroundColor: Theme.colors.primaryGreen,
    borderBottomWidth: 0,
  },
  headerButton: {
    width: wp(10),
    height: wp(10),
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: rf(20),
    fontWeight: '700',
    color: '#FFFFFF',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: wp(4),
    paddingBottom: hp(20),
  },
  section: {
    marginBottom: hp(3),
  },
  sectionTitle: {
    fontSize: rf(18),
    fontWeight: '700',
    color: Theme.colors.textPrimary,
    marginBottom: hp(1.5),
    letterSpacing: -0.3,
  },
  animalSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: wp(3),
  },
  animalChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.2),
    borderRadius: rf(16),
    backgroundColor: Theme.colors.backgroundLight,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  animalChipSelected: {
    backgroundColor: 'rgba(46, 125, 50, 0.08)',
    borderColor: Theme.colors.primaryGreen,
  },
  animalChipText: {
    fontSize: rf(14),
    fontWeight: '500',
    color: Theme.colors.textPrimary,
  },
  animalChipTextSelected: {
    color: Theme.colors.primaryGreen,
  },
  addAnimalChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.2),
    borderRadius: rf(16),
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Theme.colors.border,
  },
  addAnimalText: {
    fontSize: rf(14),
    fontWeight: '500',
    color: Theme.colors.textPrimary,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: rf(16),
    borderWidth: 1,
    borderColor: Theme.colors.border,
    backgroundColor: Theme.colors.backgroundLight,
    paddingHorizontal: wp(4),
    ...Theme.shadows.sm,
  },
  inputIcon: {
    marginRight: wp(2),
  },
  input: {
    flex: 1,
    fontSize: rf(15),
    color: Theme.colors.textPrimary,
    paddingVertical: hp(1.5),
  },
  textArea: {
    width: '100%',
    minHeight: hp(12),
    borderRadius: rf(16),
    borderWidth: 1,
    borderColor: Theme.colors.border,
    backgroundColor: Theme.colors.backgroundLight,
    padding: wp(4),
    fontSize: rf(15),
    color: Theme.colors.textPrimary,
    ...Theme.shadows.sm,
  },
  uploadContainer: {
    width: '100%',
    padding: wp(6),
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: Theme.colors.border,
    borderRadius: rf(16),
    backgroundColor: Theme.colors.backgroundLight,
    alignItems: 'center',
    justifyContent: 'center',
    gap: hp(1),
  },
  uploadText: {
    fontSize: rf(14),
    color: Theme.colors.textPrimary,
    textAlign: 'center',
  },
  uploadBold: {
    fontWeight: '600',
    color: Theme.colors.techBlue,
  },
  uploadSubtext: {
    fontSize: rf(12),
    color: Theme.colors.textSecondary,
    textAlign: 'center',
    marginTop: hp(0.5),
  },
  attachmentsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: wp(3),
    marginTop: hp(2),
  },
  attachmentItem: {
    position: 'relative',
    width: wp(20),
    height: wp(20),
    borderRadius: rf(16),
    overflow: 'hidden',
  },
  attachmentImage: {
    width: '100%',
    height: '100%',
  },
  removeAttachmentButton: {
    position: 'absolute',
    top: wp(1),
    right: wp(1),
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: rf(999),
    width: wp(5),
    height: wp(5),
    justifyContent: 'center',
    alignItems: 'center',
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: wp(4),
    backgroundColor: Theme.colors.background,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
    ...Theme.shadows.lg,
  },
  submitButton: {
    width: '100%',
    height: hp(6),
    backgroundColor: Theme.colors.primaryGreen,
    borderRadius: rf(16),
    justifyContent: 'center',
    alignItems: 'center',
    ...Theme.shadows.lg,
  },
  submitButtonText: {
    fontSize: rf(16),
    fontWeight: '700',
    color: '#FFFFFF',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: wp(4),
  },
  modalContent: {
    width: '100%',
    maxWidth: wp(90),
    backgroundColor: Theme.colors.background,
    borderRadius: rf(16),
    padding: wp(6),
    alignItems: 'center',
    ...Theme.shadows.xl,
  },
  successIconContainer: {
    width: wp(16),
    height: wp(16),
    borderRadius: wp(8),
    backgroundColor: 'rgba(22, 163, 74, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: hp(2),
  },
  modalTitle: {
    fontSize: rf(20),
    fontWeight: '700',
    color: Theme.colors.textPrimary,
    marginBottom: hp(1),
  },
  modalText: {
    fontSize: rf(14),
    color: Theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: rf(20),
    marginBottom: hp(3),
  },
  modalButton: {
    width: '100%',
    height: hp(5.5),
    backgroundColor: Theme.colors.primaryGreen,
    borderRadius: rf(16),
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalButtonText: {
    fontSize: rf(16),
    fontWeight: '700',
    color: '#FFFFFF',
  },
});

