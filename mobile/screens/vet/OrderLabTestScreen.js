import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  TextInput,
  Modal,
  ActivityIndicator,
  Pressable,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../../constants/Theme';
import { useNavigation } from '@react-navigation/native';
import { farmerAPI, vetAPI } from '../../config/api';
import { wp, hp, rf } from '../../utils/responsive';
import * as ImagePicker from 'expo-image-picker';

export default function OrderLabTestScreen() {
  const navigation = useNavigation();
  const [aadhaarNumber, setAadhaarNumber] = useState('');
  const [searchingFarmer, setSearchingFarmer] = useState(false);
  const [selectedFarmer, setSelectedFarmer] = useState(null);
  const [animals, setAnimals] = useState([]);
  const [selectedAnimal, setSelectedAnimal] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showAnimalModal, setShowAnimalModal] = useState(false);
  const [showTestTypeModal, setShowTestTypeModal] = useState(false);
  const [showSampleTypeModal, setShowSampleTypeModal] = useState(false);
  const [showUrgencyModal, setShowUrgencyModal] = useState(false);
  const [testSearchQuery, setTestSearchQuery] = useState('');
  const [attachedImages, setAttachedImages] = useState([]);
  
  // Test details form
  const [formData, setFormData] = useState({
    testTypes: [], // Multi-select
    sampleType: '',
    symptoms: '',
    selectedSymptoms: [], // Chips
    notes: '',
    urgencyLevel: 'normal',
    expectedDueTime: '',
    estimatedCost: '',
  });

  const testTypes = [
    'CBC (Complete Blood Count)',
    'Mastitis Test (Milk Test)',
    'FMD Antibody Test',
    'Stool Test',
    'Urine Test',
    'Calcium Deficiency Test',
    'Parasite Detection',
    'Bacterial Culture',
    'Liver Function Test',
    'Kidney Function Test',
    'Fecal Egg Count',
    'MRL Test',
    'Other',
  ];

  const sampleTypes = [
    'Blood',
    'Serum',
    'Urine',
    'Fecal',
    'Milk',
    'Skin scraping',
    'Nasal swab',
    'Tissue biopsy',
  ];

  const urgencyLevels = [
    { 
      value: 'normal', 
      label: 'Normal', 
      color: '#3B82F6', 
      icon: 'time-outline',
      hint: '24-48 hrs'
    },
    { 
      value: 'urgent', 
      label: 'Urgent', 
      color: '#F59E0B', 
      icon: 'warning-outline',
      hint: 'Same day'
    },
    { 
      value: 'critical', 
      label: 'Critical', 
      color: '#EF4444', 
      icon: 'alert-circle-outline',
      hint: '2-4 hrs'
    },
  ];

  const symptomChips = [
    'Fever',
    'Diarrhea',
    'Coughing',
    'Nasal discharge',
    'Mastitis signs',
    'Skin lesions',
    'Loss of appetite',
  ];

  const formatAadhaar = (text) => {
    const numbers = text.replace(/\D/g, '');
    if (numbers.length > 12) return aadhaarNumber;
    
    let formatted = numbers;
    if (numbers.length > 4) {
      formatted = numbers.slice(0, 4) + '-' + numbers.slice(4);
    }
    if (numbers.length > 8) {
      formatted = numbers.slice(0, 4) + '-' + numbers.slice(4, 8) + '-' + numbers.slice(8);
    }
    return formatted;
  };

  const handleAadhaarChange = (text) => {
    const formatted = formatAadhaar(text);
    setAadhaarNumber(formatted);
    
    // Auto-search when 12 digits entered
    if (formatted.replace(/\D/g, '').length === 12) {
      searchFarmerByAadhaar(formatted.replace(/\D/g, ''));
    }
  };

  const searchFarmerByAadhaar = async (aadhaar) => {
    if (!aadhaar || aadhaar.length !== 12) {
      Alert.alert('Error', 'Please enter a valid 12-digit Aadhaar number');
      return;
    }

    setSearchingFarmer(true);
    try {
      const response = await farmerAPI.getFarmerByAadhaar(aadhaar);
      if (response.data.success) {
        const farmerData = response.data.data;
        setSelectedFarmer(farmerData.farmer);
        const animalsList = farmerData.animals || [];
        setAnimals(animalsList);
        
        if (animalsList.length === 0) {
          Alert.alert('Info', 'No animals found for this farmer');
        }
      } else {
        Alert.alert('Not Found', response.data.message || 'Farmer not found');
        setSelectedFarmer(null);
        setAnimals([]);
      }
    } catch (error) {
      console.error('Error searching farmer:', error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to search farmer');
      setSelectedFarmer(null);
      setAnimals([]);
    } finally {
      setSearchingFarmer(false);
    }
  };

  const handleAnimalSelect = (animal) => {
    setSelectedAnimal(animal);
    setShowAnimalModal(false);
  };

  const toggleTestType = (testType) => {
    setFormData((prev) => {
      const isSelected = prev.testTypes.includes(testType);
      return {
        ...prev,
        testTypes: isSelected
          ? prev.testTypes.filter((t) => t !== testType)
          : [...prev.testTypes, testType],
      };
    });
  };

  const toggleSymptom = (symptom) => {
    setFormData((prev) => {
      const isSelected = prev.selectedSymptoms.includes(symptom);
      const newSymptoms = isSelected
        ? prev.selectedSymptoms.filter((s) => s !== symptom)
        : [...prev.selectedSymptoms, symptom];
      
      // Update symptoms text
      const symptomsText = newSymptoms.join(', ') + 
        (prev.symptoms && !newSymptoms.includes(prev.symptoms.split(', ')[0]) 
          ? (newSymptoms.length > 0 ? ', ' : '') + prev.symptoms 
          : '');
      
      return {
        ...prev,
        selectedSymptoms: newSymptoms,
        symptoms: symptomsText.trim(),
      };
    });
  };

  const handleImagePick = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Please grant camera roll permissions');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.8,
        allowsMultipleSelection: true,
      });

      if (!result.canceled && result.assets) {
        setAttachedImages((prev) => [...prev, ...result.assets.map((asset) => asset.uri)]);
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const removeImage = (index) => {
    setAttachedImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (!selectedAnimal) {
      Alert.alert('Error', 'Please select an animal');
      return;
    }

    if (formData.testTypes.length === 0) {
      Alert.alert('Error', 'Please select at least one test type');
      return;
    }

    if (!formData.sampleType) {
      Alert.alert('Error', 'Please select sample type');
      return;
    }

    if (!formData.symptoms.trim()) {
      Alert.alert('Error', 'Please describe symptoms');
      return;
    }

    try {
      setLoading(true);

      // Parse and validate expected due time
      let expectedDueTimeISO = undefined;
      if (formData.expectedDueTime && formData.expectedDueTime.trim()) {
        try {
          const parsedDate = new Date(formData.expectedDueTime);
          // Check if date is valid
          if (!isNaN(parsedDate.getTime()) && parsedDate.getTime() > 0) {
            expectedDueTimeISO = parsedDate.toISOString();
          } else {
            console.warn('Invalid date format, skipping expectedDueTime');
          }
        } catch (error) {
          console.warn('Error parsing date:', error);
          // Continue without expectedDueTime if parsing fails
        }
      }

      const testOrderData = {
        animalId: selectedAnimal._id,
        testType: formData.testTypes.join(', '), // Combine multiple test types
        sampleType: formData.sampleType,
        symptoms: formData.symptoms,
        notes: formData.notes || '',
        urgencyLevel: formData.urgencyLevel,
        expectedDueTime: expectedDueTimeISO,
        images: attachedImages, // Include images if backend supports
      };

      const response = await vetAPI.orderLabTest(testOrderData);

      if (response.data.success) {
        Alert.alert(
          'Success',
          'Lab test ordered successfully! Lab request will be visible on Lab Dashboard and Farmer Health Card.',
          [
            {
              text: 'OK',
              onPress: () => {
                // Reset form
                setAadhaarNumber('');
                setSelectedFarmer(null);
                setAnimals([]);
                setSelectedAnimal(null);
                setAttachedImages([]);
                setFormData({
                  testTypes: [],
                  sampleType: '',
                  symptoms: '',
                  selectedSymptoms: [],
                  notes: '',
                  urgencyLevel: 'normal',
                  expectedDueTime: '',
                  estimatedCost: '',
                });
                navigation.goBack();
              },
            },
          ]
        );
      } else {
        Alert.alert('Error', response.data.message || 'Failed to order lab test');
      }
    } catch (error) {
      console.error('Error ordering lab test:', error);
      Alert.alert(
        'Error',
        error.response?.data?.message || 'Failed to order lab test. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const filteredTestTypes = testTypes.filter((type) =>
    type.toLowerCase().includes(testSearchQuery.toLowerCase())
  );

  const getUrgencyHint = () => {
    const urgency = urgencyLevels.find((u) => u.value === formData.urgencyLevel);
    return urgency ? `${urgency.label}: ${urgency.hint}` : '';
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerBackButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={rf(24)} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Order Lab Test</Text>
          <Text style={styles.headerSubtitle}>Request laboratory tests for animal diagnosis</Text>
        </View>
        <View style={styles.headerPlaceholder} />
      </View>

      <ScrollView 
        style={styles.content} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.contentContainer}
      >
        {/* Aadhaar Search Section */}
        {!selectedFarmer && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons name="id-card-outline" size={rf(24)} color={Theme.colors.primaryGreen} />
              <Text style={styles.cardTitle}>Search Farmer</Text>
            </View>
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Aadhaar Number *</Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="id-card" size={rf(20)} color={Theme.colors.textSecondary} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="XXXX-XXXX-XXXX"
                  value={aadhaarNumber}
                  onChangeText={handleAadhaarChange}
                  keyboardType="number-pad"
                  maxLength={14}
                  editable={!searchingFarmer}
                />
                {searchingFarmer && (
                  <ActivityIndicator size="small" color={Theme.colors.primaryGreen} style={styles.loader} />
                )}
              </View>
            </View>
          </View>
        )}

        {/* Animal Information Card */}
        {selectedFarmer && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons name="paw-outline" size={rf(24)} color={Theme.colors.primaryGreen} />
              <Text style={styles.cardTitle}>Animal Information</Text>
            </View>
            
            {/* Farmer Info Display */}
            <View style={styles.farmerInfoCard}>
              <View style={styles.farmerInfoRow}>
                <Ionicons name="person" size={rf(18)} color={Theme.colors.primaryGreen} />
                <Text style={styles.farmerInfoText}>
                  {selectedFarmer.name || 'N/A'} • {selectedFarmer.village || 'N/A'}
                </Text>
              </View>
              <View style={styles.farmerInfoRow}>
                <Ionicons name="id-card" size={rf(18)} color={Theme.colors.textSecondary} />
                <Text style={styles.farmerInfoText}>
                  {selectedFarmer.aadhaarNumber
                    ? `XXXX-XXXX-${selectedFarmer.aadhaarNumber.slice(-4)}`
                    : 'N/A'}
                </Text>
              </View>
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Select Animal *</Text>
              <TouchableOpacity
                style={styles.selectButton}
                onPress={() => setShowAnimalModal(true)}
              >
                <Text style={[styles.selectButtonText, !selectedAnimal && styles.placeholder]}>
                  {selectedAnimal
                    ? `${selectedAnimal.animalName || 'Unnamed'} - ${selectedAnimal.species} (${selectedAnimal.pashuAadhaarId || selectedAnimal.tagId || 'N/A'})`
                    : 'Select an animal (Tag ID / Name)'}
                </Text>
                <Ionicons name="chevron-down" size={rf(20)} color={Theme.colors.textSecondary} />
              </TouchableOpacity>
              <Text style={styles.helperText}>
                Owner name and village auto-fill after animal selection
              </Text>
            </View>
          </View>
        )}

        {/* Test Details Card */}
        {selectedAnimal && (
          <>
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Ionicons name="flask-outline" size={rf(24)} color={Theme.colors.primaryGreen} />
                <Text style={styles.cardTitle}>Test Details</Text>
              </View>

              {/* Test Name - Multi-select with search */}
              <View style={styles.inputContainer}>
                <Text style={styles.label}>Test Name (Search) *</Text>
                <TouchableOpacity
                  style={styles.selectButton}
                  onPress={() => setShowTestTypeModal(true)}
                >
                  <View style={styles.chipsContainer}>
                    {formData.testTypes.length > 0 ? (
                      <View style={styles.chipsRow}>
                        {formData.testTypes.slice(0, 2).map((type, index) => (
                          <View key={index} style={styles.chip}>
                            <Text style={styles.chipText}>{type}</Text>
                          </View>
                        ))}
                        {formData.testTypes.length > 2 && (
                          <Text style={styles.chipMore}>+{formData.testTypes.length - 2} more</Text>
                        )}
                      </View>
                    ) : (
                      <Text style={styles.placeholder}>
                        e.g. CBC, Mastitis Test, Fecal Egg Count
                      </Text>
                    )}
                  </View>
                  <Ionicons name="chevron-down" size={rf(20)} color={Theme.colors.textSecondary} />
                </TouchableOpacity>
              </View>

              {/* Sample Type */}
              <View style={styles.inputContainer}>
                <Text style={styles.label}>Sample Type *</Text>
                <TouchableOpacity
                  style={styles.selectButton}
                  onPress={() => setShowSampleTypeModal(true)}
                >
                  <Text style={[styles.selectButtonText, !formData.sampleType && styles.placeholder]}>
                    {formData.sampleType || 'Select sample type'}
                  </Text>
                  <Ionicons name="chevron-down" size={rf(20)} color={Theme.colors.textSecondary} />
                </TouchableOpacity>
              </View>

              {/* Urgency Level */}
              <View style={styles.inputContainer}>
                <Text style={styles.label}>Urgency Level *</Text>
                <TouchableOpacity
                  style={styles.selectButton}
                  onPress={() => setShowUrgencyModal(true)}
                >
                  <View style={styles.urgencyButtonContent}>
                    <Ionicons
                      name={urgencyLevels.find((u) => u.value === formData.urgencyLevel)?.icon || 'time-outline'}
                      size={rf(20)}
                      color={urgencyLevels.find((u) => u.value === formData.urgencyLevel)?.color || Theme.colors.textSecondary}
                    />
                    <Text style={styles.selectButtonText}>
                      {urgencyLevels.find((u) => u.value === formData.urgencyLevel)?.label || 'Normal'}
                    </Text>
                  </View>
                  <Ionicons name="chevron-down" size={rf(20)} color={Theme.colors.textSecondary} />
                </TouchableOpacity>
                <Text style={styles.helperText}>{getUrgencyHint()}</Text>
              </View>

              {/* Expected Due Time */}
              <View style={styles.inputContainer}>
                <Text style={styles.label}>Expected Due Time</Text>
                <View style={styles.inputWrapper}>
                  <Ionicons name="calendar-outline" size={rf(20)} color={Theme.colors.textSecondary} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="mm/dd/yyyy, --:-- --"
                    value={formData.expectedDueTime}
                    onChangeText={(text) => setFormData((prev) => ({ ...prev, expectedDueTime: text }))}
                  />
                </View>
              </View>

              {/* Estimated Test Cost */}
              <View style={styles.inputContainer}>
                <Text style={styles.label}>Estimated Test Cost</Text>
                <View style={[styles.inputWrapper, styles.readOnlyInput]}>
                  <Text style={styles.readOnlyText}>
                    {formData.estimatedCost || 'Auto-calculated after selecting tests'}
                  </Text>
                </View>
              </View>

              {/* Attach Files */}
              <View style={styles.inputContainer}>
                <Text style={styles.label}>Attach Files / Images</Text>
                <TouchableOpacity style={styles.uploadArea} onPress={handleImagePick}>
                  <Ionicons name="cloud-upload-outline" size={rf(32)} color={Theme.colors.textSecondary} />
                  <Text style={styles.uploadText}>Attach wound or udder images (optional)</Text>
                  <Text style={styles.uploadSubtext}>Tap to browse</Text>
                </TouchableOpacity>
                {attachedImages.length > 0 && (
                  <View style={styles.imagesPreview}>
                    {attachedImages.map((uri, index) => (
                      <View key={index} style={styles.imagePreviewItem}>
                        <Image source={{ uri }} style={styles.previewImage} />
                        <TouchableOpacity
                          style={styles.removeImageButton}
                          onPress={() => removeImage(index)}
                        >
                          <Ionicons name="close-circle" size={rf(20)} color="#EF4444" />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            </View>

            {/* Symptoms & Notes Card */}
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Ionicons name="medical-outline" size={rf(24)} color={Theme.colors.primaryGreen} />
                <Text style={styles.cardTitle}>Symptoms & Notes</Text>
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Symptoms *</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="Describe the symptoms observed in the animal..."
                  value={formData.symptoms}
                  onChangeText={(text) => setFormData((prev) => ({ ...prev, symptoms: text }))}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                />
                <View style={styles.symptomChipsContainer}>
                  {symptomChips.map((symptom) => {
                    const isSelected = formData.selectedSymptoms.includes(symptom);
                    return (
                      <TouchableOpacity
                        key={symptom}
                        style={[styles.symptomChip, isSelected && styles.symptomChipSelected]}
                        onPress={() => toggleSymptom(symptom)}
                      >
                        <Text
                          style={[
                            styles.symptomChipText,
                            isSelected && styles.symptomChipTextSelected,
                          ]}
                        >
                          {symptom}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Additional Notes</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="Any additional observations, history, or previous treatment..."
                  value={formData.notes}
                  onChangeText={(text) => setFormData((prev) => ({ ...prev, notes: text }))}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                />
              </View>
            </View>

            {/* Footer Actions */}
            <View style={styles.footer}>
              <Text style={styles.footerHint}>
                Lab request will be visible on Lab Dashboard and Farmer Health Card.
              </Text>
              <View style={styles.footerButtons}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={() => navigation.goBack()}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.submitButton, loading && styles.submitButtonDisabled]}
                  onPress={handleSubmit}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Ionicons name="flask" size={rf(18)} color="#FFFFFF" />
                      <Text style={styles.submitButtonText}>Order Lab Test</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </>
        )}
      </ScrollView>

      {/* Animal Selection Modal */}
      <Modal
        visible={showAnimalModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAnimalModal(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setShowAnimalModal(false)}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Select Animal</Text>
            <ScrollView style={styles.modalList}>
              {animals.map((animal) => (
                <TouchableOpacity
                  key={animal._id}
                  style={[
                    styles.modalItem,
                    selectedAnimal?._id === animal._id && styles.modalItemSelected,
                  ]}
                  onPress={() => handleAnimalSelect(animal)}
                >
                  <View style={styles.modalItemContent}>
                    <Text style={styles.modalItemTitle}>
                      {animal.animalName || 'Unnamed Animal'}
                    </Text>
                    <Text style={styles.modalItemSubtitle}>
                      {animal.species} • {animal.pashuAadhaarId || animal.tagId || 'N/A'}
                    </Text>
                  </View>
                  {selectedAnimal?._id === animal._id && (
                    <Ionicons name="checkmark-circle" size={rf(24)} color={Theme.colors.primaryGreen} />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>

      {/* Test Type Multi-Select Modal */}
      <Modal
        visible={showTestTypeModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowTestTypeModal(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setShowTestTypeModal(false)}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Select Test Types</Text>
            <View style={styles.searchContainer}>
              <Ionicons name="search" size={rf(20)} color={Theme.colors.textSecondary} style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search tests..."
                value={testSearchQuery}
                onChangeText={setTestSearchQuery}
              />
            </View>
            <ScrollView style={styles.modalList}>
              {filteredTestTypes.map((type) => {
                const isSelected = formData.testTypes.includes(type);
                return (
                  <TouchableOpacity
                    key={type}
                    style={[styles.modalItem, isSelected && styles.modalItemSelected]}
                    onPress={() => toggleTestType(type)}
                  >
                    <Text
                      style={[
                        styles.modalItemText,
                        isSelected && styles.modalItemTextSelected,
                      ]}
                    >
                      {type}
                    </Text>
                    {isSelected && (
                      <Ionicons name="checkmark" size={rf(20)} color={Theme.colors.primaryGreen} />
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            <TouchableOpacity
              style={styles.modalDoneButton}
              onPress={() => setShowTestTypeModal(false)}
            >
              <Text style={styles.modalDoneButtonText}>Done</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Modal>

      {/* Sample Type Modal */}
      <Modal
        visible={showSampleTypeModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowSampleTypeModal(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setShowSampleTypeModal(false)}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Select Sample Type</Text>
            <View style={styles.modalList}>
              {sampleTypes.map((type) => (
                <TouchableOpacity
                  key={type}
                  style={[
                    styles.modalItem,
                    formData.sampleType === type && styles.modalItemSelected,
                  ]}
                  onPress={() => {
                    setFormData((prev) => ({ ...prev, sampleType: type }));
                    setShowSampleTypeModal(false);
                  }}
                >
                  <Text
                    style={[
                      styles.modalItemText,
                      formData.sampleType === type && styles.modalItemTextSelected,
                    ]}
                  >
                    {type}
                  </Text>
                  {formData.sampleType === type && (
                    <Ionicons name="checkmark" size={rf(20)} color={Theme.colors.primaryGreen} />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </Pressable>
      </Modal>

      {/* Urgency Level Modal */}
      <Modal
        visible={showUrgencyModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowUrgencyModal(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setShowUrgencyModal(false)}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Select Urgency Level</Text>
            <View style={styles.modalList}>
              {urgencyLevels.map((level) => (
                <TouchableOpacity
                  key={level.value}
                  style={[
                    styles.modalItem,
                    formData.urgencyLevel === level.value && styles.modalItemSelected,
                  ]}
                  onPress={() => {
                    setFormData((prev) => ({ ...prev, urgencyLevel: level.value }));
                    setShowUrgencyModal(false);
                  }}
                >
                  <Ionicons
                    name={level.icon}
                    size={rf(24)}
                    color={formData.urgencyLevel === level.value ? '#FFFFFF' : level.color}
                  />
                  <View style={styles.modalItemContent}>
                    <Text
                      style={[
                        styles.modalItemText,
                        formData.urgencyLevel === level.value && styles.modalItemTextSelected,
                      ]}
                    >
                      {level.label}
                    </Text>
                    <Text style={styles.modalItemSubtitle}>{level.hint}</Text>
                  </View>
                  {formData.urgencyLevel === level.value && (
                    <Ionicons name="checkmark" size={rf(20)} color="#FFFFFF" />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f7f8f5',
  },
  header: {
    backgroundColor: Theme.colors.primaryGreen,
    paddingTop: hp(6),
    paddingBottom: hp(2),
    paddingHorizontal: wp(4),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerBackButton: {
    padding: wp(2),
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: rf(22),
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: rf(12),
    color: '#FFFFFF',
    opacity: 0.9,
    marginTop: hp(0.3),
  },
  headerPlaceholder: {
    width: wp(12),
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: wp(4),
    paddingBottom: hp(8),
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: wp(4),
    marginBottom: hp(2),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: hp(2),
    paddingBottom: hp(1.5),
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  cardTitle: {
    fontSize: rf(18),
    fontWeight: 'bold',
    color: Theme.colors.text,
    marginLeft: wp(2),
  },
  inputContainer: {
    marginBottom: hp(2),
  },
  label: {
    fontSize: rf(14),
    fontWeight: '600',
    color: Theme.colors.text,
    marginBottom: hp(1),
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: wp(4),
    minHeight: hp(6),
  },
  inputIcon: {
    marginRight: wp(2),
  },
  input: {
    flex: 1,
    fontSize: rf(16),
    color: Theme.colors.text,
    paddingVertical: hp(1.5),
  },
  textArea: {
    minHeight: hp(12),
    paddingTop: hp(1.5),
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: wp(4),
  },
  loader: {
    marginLeft: wp(2),
  },
  selectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: wp(4),
    minHeight: hp(6),
  },
  selectButtonText: {
    fontSize: rf(16),
    color: Theme.colors.text,
    flex: 1,
  },
  placeholder: {
    color: Theme.colors.textSecondary,
  },
  helperText: {
    fontSize: rf(11),
    color: Theme.colors.textSecondary,
    marginTop: hp(0.5),
    fontStyle: 'italic',
  },
  readOnlyInput: {
    backgroundColor: '#E5E7EB',
  },
  readOnlyText: {
    fontSize: rf(16),
    color: Theme.colors.textSecondary,
  },
  farmerInfoCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: wp(3),
    marginBottom: hp(2),
  },
  farmerInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: hp(0.5),
    gap: wp(2),
  },
  farmerInfoText: {
    fontSize: rf(14),
    color: Theme.colors.text,
    fontWeight: '500',
  },
  chipsContainer: {
    flex: 1,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: wp(1.5),
  },
  chip: {
    backgroundColor: Theme.colors.primaryGreen + '20',
    borderRadius: 16,
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.5),
  },
  chipText: {
    fontSize: rf(12),
    color: Theme.colors.primaryGreen,
    fontWeight: '500',
  },
  chipMore: {
    fontSize: rf(12),
    color: Theme.colors.textSecondary,
    fontStyle: 'italic',
  },
  urgencyButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
    flex: 1,
  },
  uploadArea: {
    borderWidth: 2,
    borderColor: '#D1D5DB',
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: wp(6),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F9FAFB',
    minHeight: hp(15),
  },
  uploadText: {
    fontSize: rf(14),
    color: Theme.colors.text,
    marginTop: hp(1),
    fontWeight: '500',
  },
  uploadSubtext: {
    fontSize: rf(12),
    color: Theme.colors.textSecondary,
    marginTop: hp(0.5),
  },
  imagesPreview: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: hp(1),
    gap: wp(2),
  },
  imagePreviewItem: {
    position: 'relative',
    width: wp(20),
    height: wp(20),
    borderRadius: 8,
    overflow: 'hidden',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  removeImageButton: {
    position: 'absolute',
    top: -hp(0.5),
    right: -wp(1),
  },
  symptomChipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: hp(1),
    gap: wp(2),
  },
  symptomChip: {
    backgroundColor: '#F3F4F6',
    borderRadius: 20,
    paddingHorizontal: wp(4),
    paddingVertical: hp(0.8),
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  symptomChipSelected: {
    backgroundColor: Theme.colors.primaryGreen,
    borderColor: Theme.colors.primaryGreen,
  },
  symptomChipText: {
    fontSize: rf(13),
    color: Theme.colors.text,
  },
  symptomChipTextSelected: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  footer: {
    marginTop: hp(2),
    paddingTop: hp(2),
  },
  footerHint: {
    fontSize: rf(11),
    color: Theme.colors.textSecondary,
    textAlign: 'center',
    marginBottom: hp(2),
    fontStyle: 'italic',
  },
  footerButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: wp(3),
  },
  cancelButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    paddingVertical: hp(2),
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  cancelButtonText: {
    fontSize: rf(16),
    color: Theme.colors.text,
    fontWeight: '600',
  },
  submitButton: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Theme.colors.primaryGreen,
    borderRadius: 12,
    paddingVertical: hp(2),
    gap: wp(2),
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: rf(16),
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: hp(2),
    paddingBottom: hp(4),
    maxHeight: hp(70),
  },
  modalTitle: {
    fontSize: rf(18),
    fontWeight: 'bold',
    color: Theme.colors.text,
    textAlign: 'center',
    marginBottom: hp(2),
    paddingHorizontal: wp(4),
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    marginHorizontal: wp(4),
    marginBottom: hp(2),
    paddingHorizontal: wp(3),
    minHeight: hp(5.5),
  },
  searchIcon: {
    marginRight: wp(2),
  },
  searchInput: {
    flex: 1,
    fontSize: rf(16),
    color: Theme.colors.text,
    paddingVertical: hp(1),
  },
  modalList: {
    maxHeight: hp(50),
  },
  modalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: hp(2),
    paddingHorizontal: wp(4),
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalItemSelected: {
    backgroundColor: Theme.colors.primaryGreen + '20',
  },
  modalItemContent: {
    flex: 1,
    marginLeft: wp(2),
  },
  modalItemTitle: {
    fontSize: rf(16),
    fontWeight: '600',
    color: Theme.colors.text,
  },
  modalItemSubtitle: {
    fontSize: rf(12),
    color: Theme.colors.textSecondary,
    marginTop: hp(0.3),
  },
  modalItemText: {
    fontSize: rf(16),
    color: Theme.colors.text,
    flex: 1,
  },
  modalItemTextSelected: {
    color: Theme.colors.primaryGreen,
    fontWeight: '600',
  },
  modalDoneButton: {
    marginTop: hp(2),
    marginHorizontal: wp(4),
    backgroundColor: Theme.colors.primaryGreen,
    borderRadius: 12,
    paddingVertical: hp(1.5),
    alignItems: 'center',
  },
  modalDoneButtonText: {
    color: '#FFFFFF',
    fontSize: rf(16),
    fontWeight: 'bold',
  },
});
