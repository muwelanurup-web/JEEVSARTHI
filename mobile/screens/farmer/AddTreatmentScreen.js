import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../../constants/Theme';
import { useNavigation } from '@react-navigation/native';
import { farmerAPI, treatmentAPI } from '../../config/api';
import { wp, hp, rf } from '../../utils/responsive';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../../context/AuthContext';
import { checkProfileCompletion } from '../../utils/profileCompletion';

export default function AddTreatmentScreen() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [animals, setAnimals] = useState([]);
  const [drugs, setDrugs] = useState([]);
  const [searchingDrugs, setSearchingDrugs] = useState(false);
  
  // Form state
  const [selectedAnimals, setSelectedAnimals] = useState([]);
  const [selectedDrug, setSelectedDrug] = useState(null);
  const [drugQuery, setDrugQuery] = useState('');
  const [dosage, setDosage] = useState('');
  const [dosageUnit, setDosageUnit] = useState('ml');
  const [frequency, setFrequency] = useState('once');
  const [duration, setDuration] = useState('');
  const [startDate, setStartDate] = useState(new Date());
  const [endDate, setEndDate] = useState(null);
  const [showStartDatePicker, setShowStartDatePicker] = useState(false);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);
  const [showFrequencyModal, setShowFrequencyModal] = useState(false);
  const [attachments, setAttachments] = useState([]);
  
  // Modal states
  const [showAnimalModal, setShowAnimalModal] = useState(false);
  const [showDrugModal, setShowDrugModal] = useState(false);
  const [showDosageUnitModal, setShowDosageUnitModal] = useState(false);
  
  const drugSearchTimeoutRef = useRef(null);

  useEffect(() => {
    loadAnimals();
  }, []);

  // Drug search with debounce
  useEffect(() => {
    if (drugSearchTimeoutRef.current) {
      clearTimeout(drugSearchTimeoutRef.current);
    }

    if (!drugQuery || drugQuery.length < 2) {
      setDrugs([]);
      return;
    }

    drugSearchTimeoutRef.current = setTimeout(async () => {
      await searchDrugs(drugQuery);
    }, 300);

    return () => {
      if (drugSearchTimeoutRef.current) {
        clearTimeout(drugSearchTimeoutRef.current);
      }
    };
  }, [drugQuery]);

  const loadAnimals = async () => {
    try {
      const response = await farmerAPI.getAnimals();
      if (response.data.success) {
        setAnimals(response.data.data || []);
      }
    } catch (error) {
      console.error('Error loading animals:', error);
    }
  };

  const searchDrugs = async (query) => {
    try {
      setSearchingDrugs(true);
      const response = await treatmentAPI.searchDrugs(query);
      if (response.data.success) {
        setDrugs(response.data.data || []);
      }
    } catch (error) {
      console.error('Error searching drugs:', error);
    } finally {
      setSearchingDrugs(false);
    }
  };

  const handleAnimalSelect = (animal) => {
    const isSelected = selectedAnimals.some(a => a._id === animal._id);
    if (isSelected) {
      setSelectedAnimals(selectedAnimals.filter(a => a._id !== animal._id));
    } else {
      setSelectedAnimals([...selectedAnimals, animal]);
    }
  };

  const handleDrugSelect = (drug) => {
    setSelectedDrug(drug);
    setDrugQuery(drug.drugName);
    setShowDrugModal(false);
  };

  const handleFileUpload = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Camera roll permission is required');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: true,
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets) {
        const newAttachments = result.assets.map(asset => ({
          uri: asset.uri,
          name: asset.fileName || `image_${Date.now()}.jpg`,
          type: asset.mimeType || 'image/jpeg',
          base64: asset.base64,
        }));
        setAttachments([...attachments, ...newAttachments]);
      }
    } catch (error) {
      console.error('Error picking file:', error);
      Alert.alert('Error', 'Failed to pick file');
    }
  };

  const formatDate = (date) => {
    if (!date) return '';
    const d = new Date(date);
    return d.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const formatDateForInput = (date) => {
    if (!date) return '';
    const d = new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const handleSubmit = async () => {
    // Check profile completion first
    if (user?.role === 'farmer') {
      const profileCheck = await checkProfileCompletion('farmer');
      if (!profileCheck.isComplete) {
        Alert.alert(
          'Profile Incomplete',
          `Please complete your profile before adding treatments.\n\nMissing fields:\n${profileCheck.missingFields.join('\n')}`,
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

    if (selectedAnimals.length === 0) {
      Alert.alert('Error', 'Please select at least one animal');
      return;
    }

    if (!selectedDrug) {
      Alert.alert('Error', 'Please select a medicine/drug');
      return;
    }

    if (!dosage) {
      Alert.alert('Error', 'Please enter dosage');
      return;
    }

    if (!frequency) {
      Alert.alert('Error', 'Please select frequency');
      return;
    }

    if (!duration || parseInt(duration) < 1) {
      Alert.alert('Error', 'Please enter duration (minimum 1 day)');
      return;
    }

    if (!startDate) {
      Alert.alert('Error', 'Please select start date');
      return;
    }

    setLoading(true);
    try {
      // Submit treatment for each selected animal
      const promises = selectedAnimals.map(animal =>
        treatmentAPI.addTreatment({
          animalId: animal._id,
          medicine: selectedDrug.drugName,
          dosage: parseFloat(dosage),
          dosageUnit: dosageUnit,
          frequency: frequency,
          duration: parseInt(duration),
          dateGiven: startDate,
          endDate: endDate || undefined,
          notes: '',
          images: attachments.map(att => att.uri),
        })
      );

      const results = await Promise.all(promises);
      const allSuccess = results.every(r => r.data.success);

      if (allSuccess) {
        // Check for ML predictions and alerts
        const firstResult = results[0]?.data?.data;
        let alertMessage = 'Treatment added successfully!';
        
        if (firstResult?.mlPrediction) {
          const ml = firstResult.mlPrediction;
          alertMessage += `\n\nAI Prediction:\n• Withdrawal: ${ml.withdrawalRange} (${ml.withdrawalDaysMin}-${ml.withdrawalDaysMax} days)\n• MRL Risk: ${ml.mrlRisk.toUpperCase()}\n• AMU Risk: ${ml.amuRisk.toUpperCase()}`;
        }
        
        if (firstResult?.alerts) {
          const alerts = firstResult.alerts;
          if (alerts.mrlRisk || alerts.amuRisk || alerts.overdose) {
            alertMessage += '\n\n⚠️ Alerts Generated:';
            if (alerts.overdose) alertMessage += '\n• Overdose detected';
            if (alerts.mrlRisk) alertMessage += '\n• High MRL risk';
            if (alerts.amuRisk) alertMessage += '\n• High AMU risk';
          }
        }

        Alert.alert('Success', alertMessage, [
          { 
            text: 'OK', 
            onPress: () => {
              // Navigate to Active Treatments screen to show the new treatment
              navigation.navigate('ActiveTreatments');
            }
          },
        ]);
      } else {
        Alert.alert('Error', 'Some treatments failed to add');
      }
    } catch (error) {
      console.error('Error adding treatment:', error);
      Alert.alert(
        'Error',
        error.response?.data?.message || 'Failed to add treatment'
      );
    } finally {
      setLoading(false);
    }
  };

  const getAnimalDisplayName = (animal) => {
    return `${animal.species || 'Animal'} - ${animal.pashuAadhaarId || animal._id.slice(-3)}`;
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={rf(24)} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Add New Treatment</Text>
        <TouchableOpacity>
          <Ionicons name="help-outline" size={rf(24)} color="#111827" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Select Animal(s) */}
        <View style={styles.formGroup}>
          <Text style={styles.label}>Select Animal(s)</Text>
          <TouchableOpacity
            style={styles.selectInput}
            onPress={() => setShowAnimalModal(true)}
          >
            <Text
              style={[
                styles.selectText,
                selectedAnimals.length === 0 && styles.placeholderText,
              ]}
            >
              {selectedAnimals.length > 0
                ? `${selectedAnimals.length} animal(s) selected`
                : 'Tap to choose from your livestock'}
            </Text>
            <Ionicons name="chevron-down" size={rf(20)} color="#6B7280" />
          </TouchableOpacity>
          <Text style={styles.helperText}>
            You can select multiple animals.
          </Text>
        </View>

        {/* Medicine / Drug */}
        <View style={styles.formGroup}>
          <Text style={styles.label}>Medicine / Drug</Text>
          <TouchableOpacity
            style={styles.selectInput}
            onPress={() => setShowDrugModal(true)}
          >
            <Text
              style={[
                styles.selectText,
                !selectedDrug && styles.placeholderText,
              ]}
            >
              {selectedDrug ? selectedDrug.drugName : 'Search for a medicine...'}
            </Text>
            <Ionicons name="chevron-down" size={rf(20)} color="#6B7280" />
          </TouchableOpacity>
        </View>

        {/* Dosage */}
        <View style={styles.formGroup}>
          <Text style={styles.label}>Dosage</Text>
          <View style={styles.dosageContainer}>
            <TextInput
              style={styles.dosageInput}
              placeholder="e.g., 10"
              value={dosage}
              onChangeText={setDosage}
              keyboardType="decimal-pad"
              placeholderTextColor="#6B7280"
            />
            <TouchableOpacity
              style={styles.unitSelector}
              onPress={() => setShowDosageUnitModal(true)}
            >
              <Text style={styles.unitText}>{dosageUnit}</Text>
              <Ionicons name="chevron-down" size={rf(16)} color="#2563EB" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Frequency */}
        <View style={styles.formGroup}>
          <Text style={styles.label}>Frequency</Text>
          <TouchableOpacity
            style={styles.selectInput}
            onPress={() => setShowFrequencyModal(true)}
          >
            <Text style={styles.selectText}>
              {frequency === 'once' ? 'Once' :
               frequency === 'twice' ? 'Twice Daily' :
               frequency === 'thrice' ? 'Thrice Daily' :
               frequency === 'daily' ? 'Daily' :
               frequency === 'weekly' ? 'Weekly' : 'Once'}
            </Text>
            <Ionicons name="chevron-down" size={rf(20)} color="#6B7280" />
          </TouchableOpacity>
        </View>

        {/* Duration */}
        <View style={styles.formGroup}>
          <Text style={styles.label}>Duration (days)</Text>
          <TextInput
            style={styles.textInput}
            placeholder="e.g., 5"
            value={duration}
            onChangeText={setDuration}
            keyboardType="number-pad"
            placeholderTextColor="#6B7280"
          />
        </View>

        {/* Start & End Date */}
        <View style={styles.dateRow}>
          <View style={styles.dateGroup}>
            <Text style={styles.label}>Start Date</Text>
            <TouchableOpacity
              style={styles.dateInput}
              onPress={() => setShowStartDatePicker(true)}
            >
              <Text
                style={[
                  styles.dateText,
                  !startDate && styles.placeholderText,
                ]}
              >
                {startDate ? formatDate(startDate) : 'Select a date'}
              </Text>
              <Ionicons name="calendar-outline" size={rf(20)} color="#2563EB" />
            </TouchableOpacity>
          </View>

          <View style={styles.dateGroup}>
            <Text style={styles.label}>End Date</Text>
            <TouchableOpacity
              style={styles.dateInput}
              onPress={() => setShowEndDatePicker(true)}
            >
              <Text
                style={[
                  styles.dateText,
                  !endDate && styles.placeholderText,
                ]}
              >
                {endDate ? formatDate(endDate) : 'Select a date'}
              </Text>
              <Ionicons name="calendar-outline" size={rf(20)} color="#2563EB" />
            </TouchableOpacity>
          </View>
        </View>

        {/* File Upload */}
        <View style={styles.formGroup}>
          <Text style={styles.label}>Upload Attachments (Optional)</Text>
          <TouchableOpacity
            style={styles.uploadContainer}
            onPress={handleFileUpload}
          >
            <Ionicons name="cloud-upload-outline" size={rf(40)} color="#2563EB" />
            <Text style={styles.uploadText}>Tap to upload files</Text>
            <Text style={styles.uploadSubtext}>
              Photos, prescriptions, or reports
            </Text>
            {attachments.length > 0 && (
              <Text style={styles.attachmentCount}>
                {attachments.length} file(s) selected
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Submit Button */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.submitButton, loading && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text style={styles.submitButtonText}>Submit Treatment</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Animal Selection Modal */}
      <Modal
        visible={showAnimalModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowAnimalModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Animals</Text>
              <TouchableOpacity onPress={() => setShowAnimalModal(false)}>
                <Ionicons name="close" size={rf(24)} color="#111827" />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalScrollView}>
              {animals.map((animal) => {
                const isSelected = selectedAnimals.some(a => a._id === animal._id);
                return (
                  <TouchableOpacity
                    key={animal._id}
                    style={[
                      styles.modalItem,
                      isSelected && styles.modalItemSelected,
                    ]}
                    onPress={() => handleAnimalSelect(animal)}
                  >
                    <Text style={styles.modalItemText}>
                      {getAnimalDisplayName(animal)}
                    </Text>
                    {isSelected && (
                      <Ionicons name="checkmark" size={rf(20)} color="#16A34A" />
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            <TouchableOpacity
              style={styles.modalButton}
              onPress={() => setShowAnimalModal(false)}
            >
              <Text style={styles.modalButtonText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Drug Selection Modal */}
      <Modal
        visible={showDrugModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowDrugModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Search Medicine</Text>
              <TouchableOpacity onPress={() => setShowDrugModal(false)}>
                <Ionicons name="close" size={rf(24)} color="#111827" />
              </TouchableOpacity>
            </View>
            <View style={styles.searchContainer}>
              <TextInput
                style={styles.searchInput}
                placeholder="Search for a medicine..."
                value={drugQuery}
                onChangeText={setDrugQuery}
                placeholderTextColor="#6B7280"
                autoFocus
              />
              {searchingDrugs && (
                <ActivityIndicator size="small" color="#2563EB" />
              )}
            </View>
            <ScrollView style={styles.modalScrollView}>
              {drugs.length > 0 ? (
                drugs.map((drug) => (
                  <TouchableOpacity
                    key={drug._id || drug.drugName}
                    style={styles.modalItem}
                    onPress={() => handleDrugSelect(drug)}
                  >
                    <Text style={styles.modalItemText}>{drug.drugName}</Text>
                    {drug.category && (
                      <Text style={styles.modalItemSubtext}>{drug.category}</Text>
                    )}
                  </TouchableOpacity>
                ))
              ) : (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyStateText}>
                    {drugQuery.length < 2
                      ? 'Type at least 2 characters to search'
                      : 'No medicines found'}
                  </Text>
                </View>
              )}
            </ScrollView>
            <TouchableOpacity
              style={styles.modalButton}
              onPress={() => setShowDrugModal(false)}
            >
              <Text style={styles.modalButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Dosage Unit Modal */}
      <Modal
        visible={showDosageUnitModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowDosageUnitModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Unit</Text>
              <TouchableOpacity onPress={() => setShowDosageUnitModal(false)}>
                <Ionicons name="close" size={rf(24)} color="#111827" />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalScrollView}>
              {['ml', 'mg', 'tablets', 'cc'].map((unit) => (
                <TouchableOpacity
                  key={unit}
                  style={[
                    styles.modalItem,
                    dosageUnit === unit && styles.modalItemSelected,
                  ]}
                  onPress={() => {
                    setDosageUnit(unit);
                    setShowDosageUnitModal(false);
                  }}
                >
                  <Text style={styles.modalItemText}>{unit}</Text>
                  {dosageUnit === unit && (
                    <Ionicons name="checkmark" size={rf(20)} color="#16A34A" />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Frequency Modal */}
      <Modal
        visible={showFrequencyModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowFrequencyModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Frequency</Text>
              <TouchableOpacity onPress={() => setShowFrequencyModal(false)}>
                <Ionicons name="close" size={rf(24)} color="#111827" />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalScrollView}>
              {[
                { value: 'once', label: 'Once' },
                { value: 'twice', label: 'Twice Daily' },
                { value: 'thrice', label: 'Thrice Daily' },
                { value: 'daily', label: 'Daily' },
                { value: 'weekly', label: 'Weekly' },
              ].map((freq) => (
                <TouchableOpacity
                  key={freq.value}
                  style={[
                    styles.modalItem,
                    frequency === freq.value && styles.modalItemSelected,
                  ]}
                  onPress={() => {
                    setFrequency(freq.value);
                    setShowFrequencyModal(false);
                  }}
                >
                  <Text style={styles.modalItemText}>{freq.label}</Text>
                  {frequency === freq.value && (
                    <Ionicons name="checkmark" size={rf(20)} color="#16A34A" />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Date Picker Modals */}
      <Modal
        visible={showStartDatePicker}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowStartDatePicker(false)}
      >
        <View style={styles.datePickerOverlay}>
          <View style={styles.datePickerContent}>
            <View style={styles.datePickerHeader}>
              <Text style={styles.datePickerTitle}>Select Start Date</Text>
              <TouchableOpacity onPress={() => setShowStartDatePicker(false)}>
                <Ionicons name="close" size={rf(24)} color="#111827" />
              </TouchableOpacity>
            </View>
            <View style={styles.datePickerBody}>
              <TextInput
                style={styles.dateInputField}
                placeholder="YYYY-MM-DD"
                value={formatDateForInput(startDate)}
                onChangeText={(text) => {
                  if (text.length === 10) {
                    const parts = text.split('-');
                    if (parts.length === 3) {
                      const year = parseInt(parts[0]);
                      const month = parseInt(parts[1]) - 1;
                      const day = parseInt(parts[2]);
                      const date = new Date(year, month, day);
                      if (!isNaN(date.getTime())) {
                        setStartDate(date);
                      }
                    }
                  }
                }}
                keyboardType="numeric"
                maxLength={10}
                placeholderTextColor="#6B7280"
              />
              <Text style={styles.dateHelperText}>
                Current: {formatDate(startDate)}
              </Text>
              <View style={styles.dateQuickButtons}>
                <TouchableOpacity
                  style={styles.dateQuickButton}
                  onPress={() => setStartDate(new Date())}
                >
                  <Text style={styles.dateQuickButtonText}>Today</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.dateQuickButton}
                  onPress={() => {
                    const tomorrow = new Date();
                    tomorrow.setDate(tomorrow.getDate() + 1);
                    setStartDate(tomorrow);
                  }}
                >
                  <Text style={styles.dateQuickButtonText}>Tomorrow</Text>
                </TouchableOpacity>
              </View>
            </View>
            <TouchableOpacity
              style={styles.datePickerButton}
              onPress={() => setShowStartDatePicker(false)}
            >
              <Text style={styles.datePickerButtonText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showEndDatePicker}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowEndDatePicker(false)}
      >
        <View style={styles.datePickerOverlay}>
          <View style={styles.datePickerContent}>
            <View style={styles.datePickerHeader}>
              <Text style={styles.datePickerTitle}>Select End Date (Optional)</Text>
              <TouchableOpacity onPress={() => setShowEndDatePicker(false)}>
                <Ionicons name="close" size={rf(24)} color="#111827" />
              </TouchableOpacity>
            </View>
            <View style={styles.datePickerBody}>
              {endDate ? (
                <>
                  <TextInput
                    style={styles.dateInputField}
                    placeholder="YYYY-MM-DD"
                    value={formatDateForInput(endDate)}
                    onChangeText={(text) => {
                      if (text.length === 10) {
                        const parts = text.split('-');
                        if (parts.length === 3) {
                          const year = parseInt(parts[0]);
                          const month = parseInt(parts[1]) - 1;
                          const day = parseInt(parts[2]);
                          const date = new Date(year, month, day);
                          if (!isNaN(date.getTime())) {
                            setEndDate(date);
                          }
                        }
                      }
                    }}
                    keyboardType="numeric"
                    maxLength={10}
                    placeholderTextColor="#6B7280"
                  />
                  <Text style={styles.dateHelperText}>
                    Current: {formatDate(endDate)}
                  </Text>
                </>
              ) : (
                <Text style={styles.placeholderText}>No end date selected</Text>
              )}
              <View style={styles.dateQuickButtons}>
                {!endDate && (
                  <TouchableOpacity
                    style={styles.dateQuickButton}
                    onPress={() => {
                      const date = new Date(startDate);
                      date.setDate(date.getDate() + parseInt(duration || 1));
                      setEndDate(date);
                    }}
                  >
                    <Text style={styles.dateQuickButtonText}>
                      Start Date + {duration || 1} days
                    </Text>
                  </TouchableOpacity>
                )}
                {endDate && (
                  <TouchableOpacity
                    style={[styles.dateQuickButton, styles.clearButton]}
                    onPress={() => setEndDate(null)}
                  >
                    <Text style={[styles.dateQuickButtonText, styles.clearButtonText]}>
                      Clear End Date
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
            <TouchableOpacity
              style={styles.datePickerButton}
              onPress={() => setShowEndDatePicker(false)}
            >
              <Text style={styles.datePickerButtonText}>Done</Text>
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
    backgroundColor: '#F9FAFB',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.5),
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTitle: {
    fontSize: rf(18),
    fontWeight: '600',
    color: '#111827',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: wp(4),
    paddingBottom: hp(20),
    gap: hp(2),
  },
  formGroup: {
    marginBottom: hp(1),
  },
  label: {
    fontSize: rf(16),
    fontWeight: '500',
    color: '#111827',
    marginBottom: hp(1),
  },
  selectInput: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    height: hp(7),
    backgroundColor: '#FFFFFF',
    borderRadius: rf(16),
    paddingHorizontal: wp(4),
    borderWidth: 1,
    borderColor: '#E5E7EB',
    ...Theme.shadows.sm,
  },
  selectText: {
    fontSize: rf(16),
    color: '#111827',
    flex: 1,
  },
  placeholderText: {
    color: '#6B7280',
  },
  helperText: {
    fontSize: rf(12),
    color: '#6B7280',
    marginTop: hp(0.5),
  },
  dosageContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: rf(16),
    borderWidth: 1,
    borderColor: '#E5E7EB',
    overflow: 'hidden',
    ...Theme.shadows.sm,
  },
  dosageInput: {
    flex: 1,
    height: hp(7),
    paddingHorizontal: wp(4),
    fontSize: rf(16),
    color: '#111827',
  },
  unitSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: wp(3),
    paddingVertical: hp(1.5),
    borderLeftWidth: 1,
    borderLeftColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
  },
  unitText: {
    fontSize: rf(14),
    fontWeight: '600',
    color: '#2563EB',
    marginRight: wp(1),
  },
  dateRow: {
    flexDirection: 'row',
    gap: wp(4),
  },
  dateGroup: {
    flex: 1,
  },
  dateInput: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    height: hp(7),
    backgroundColor: '#FFFFFF',
    borderRadius: rf(16),
    paddingHorizontal: wp(4),
    borderWidth: 1,
    borderColor: '#E5E7EB',
    ...Theme.shadows.sm,
  },
  dateText: {
    fontSize: rf(16),
    color: '#111827',
  },
  uploadContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: wp(6),
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#E5E7EB',
    borderRadius: rf(16),
    backgroundColor: '#FFFFFF',
    gap: hp(1),
  },
  uploadText: {
    fontSize: rf(16),
    fontWeight: '600',
    color: '#2563EB',
  },
  uploadSubtext: {
    fontSize: rf(14),
    color: '#6B7280',
  },
  attachmentCount: {
    fontSize: rf(12),
    color: '#16A34A',
    marginTop: hp(0.5),
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: wp(4),
    backgroundColor: '#F9FAFB',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  submitButton: {
    backgroundColor: '#16A34A',
    borderRadius: rf(16),
    height: hp(7),
    justifyContent: 'center',
    alignItems: 'center',
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    fontSize: rf(18),
    fontWeight: 'bold',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: rf(20),
    borderTopRightRadius: rf(20),
    maxHeight: hp(70),
    paddingBottom: hp(2),
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: wp(4),
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: rf(18),
    fontWeight: '600',
    color: '#111827',
  },
  modalScrollView: {
    maxHeight: hp(50),
  },
  modalItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: wp(4),
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  modalItemSelected: {
    backgroundColor: '#F0FDF4',
  },
  modalItemText: {
    fontSize: rf(16),
    color: '#111827',
    flex: 1,
  },
  modalItemSubtext: {
    fontSize: rf(12),
    color: '#6B7280',
    marginTop: hp(0.25),
  },
  modalButton: {
    backgroundColor: '#16A34A',
    borderRadius: rf(12),
    height: hp(6),
    justifyContent: 'center',
    alignItems: 'center',
    margin: wp(4),
  },
  modalButtonText: {
    fontSize: rf(16),
    fontWeight: '600',
    color: '#FFFFFF',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: wp(4),
    paddingVertical: hp(1),
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  searchInput: {
    flex: 1,
    height: hp(5),
    fontSize: rf(16),
    color: '#111827',
  },
  emptyState: {
    padding: wp(8),
    alignItems: 'center',
  },
  emptyStateText: {
    fontSize: rf(14),
    color: '#6B7280',
    textAlign: 'center',
  },
  datePickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  datePickerContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: rf(20),
    borderTopRightRadius: rf(20),
    paddingBottom: hp(2),
  },
  datePickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: wp(4),
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  datePickerTitle: {
    fontSize: rf(18),
    fontWeight: '600',
    color: '#111827',
  },
  textInput: {
    height: hp(7),
    backgroundColor: '#FFFFFF',
    borderRadius: rf(16),
    paddingHorizontal: wp(4),
    borderWidth: 1,
    borderColor: '#E5E7EB',
    fontSize: rf(16),
    color: '#111827',
    ...Theme.shadows.sm,
  },
  datePickerBody: {
    padding: wp(4),
  },
  dateInputField: {
    height: hp(7),
    paddingHorizontal: wp(4),
    backgroundColor: '#FFFFFF',
    borderRadius: rf(12),
    borderWidth: 1,
    borderColor: '#E5E7EB',
    fontSize: rf(16),
    color: '#111827',
    marginBottom: hp(1),
  },
  dateHelperText: {
    fontSize: rf(14),
    color: '#6B7280',
    marginBottom: hp(1.5),
    textAlign: 'center',
  },
  dateQuickButtons: {
    flexDirection: 'row',
    gap: wp(2),
    marginTop: hp(1),
  },
  dateQuickButton: {
    flex: 1,
    paddingVertical: hp(1.5),
    backgroundColor: '#2563EB',
    borderRadius: rf(8),
    alignItems: 'center',
  },
  dateQuickButtonText: {
    fontSize: rf(14),
    fontWeight: '600',
    color: '#FFFFFF',
  },
  clearButton: {
    backgroundColor: '#EF4444',
  },
  clearButtonText: {
    color: '#FFFFFF',
  },
  datePickerButton: {
    backgroundColor: '#16A34A',
    borderRadius: rf(12),
    height: hp(6),
    justifyContent: 'center',
    alignItems: 'center',
    margin: wp(4),
  },
  datePickerButtonText: {
    fontSize: rf(16),
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

