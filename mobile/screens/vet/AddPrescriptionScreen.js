import React, { useState, useEffect, useRef } from 'react';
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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../../constants/Theme';
import { useNavigation } from '@react-navigation/native';
import { farmerAPI, treatmentAPI, prescriptionAPI } from '../../config/api';
import { wp, hp, rf } from '../../utils/responsive';
import * as ImagePicker from 'expo-image-picker';

export default function AddPrescriptionScreen() {
  const navigation = useNavigation();
  const [formData, setFormData] = useState({
    farmerId: '',
    animalId: '',
    disease: '',
    symptoms: [],
    medicine: '',
    dosage: '',
    dosageUnit: 'ml',
    startDate: '',
    endDate: '',
    frequency: 'once',
    duration: '',
    notes: '',
  });
  const [symptomInput, setSymptomInput] = useState('');
  const [selectedFarmer, setSelectedFarmer] = useState(null);
  const [selectedAnimal, setSelectedAnimal] = useState(null);
  const [aadhaarNumber, setAadhaarNumber] = useState('');
  const [animals, setAnimals] = useState([]);
  const [totalDosage, setTotalDosage] = useState('');
  const [loading, setLoading] = useState(false);
  const [searchingFarmer, setSearchingFarmer] = useState(false);
  const [withdrawalNote, setWithdrawalNote] = useState('');
  const [mlPrediction, setMlPrediction] = useState(null);
  const [predictionAlerts, setPredictionAlerts] = useState(null);
  const [showAnimalModal, setShowAnimalModal] = useState(false);
  const [showStartDatePicker, setShowStartDatePicker] = useState(false);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);
  const [tempStartDate, setTempStartDate] = useState(new Date());
  const [tempEndDate, setTempEndDate] = useState(new Date());
  const [showDosageUnitModal, setShowDosageUnitModal] = useState(false);
  const [showFrequencyModal, setShowFrequencyModal] = useState(false);
  const [attachments, setAttachments] = useState([]);
  
  // Medicine search states
  const [medicineSuggestions, setMedicineSuggestions] = useState([]);
  const [showMedicineSuggestions, setShowMedicineSuggestions] = useState(false);
  const [searchingMedicines, setSearchingMedicines] = useState(false);
  const medicineBlurTimeoutRef = useRef(null);
  const isSelectingMedicineRef = useRef(false);

  const dosageUnits = ['ml', 'mg', 'tablets', 'cc'];
  const frequencies = ['once', 'twice', 'thrice', 'four times'];

  // Approved medicines list (model trained on these)
  // These are the exact drug names the model was trained on
  const APPROVED_MEDICINES = [
    'PenicillinG_Procaine',
    'Ivermectin',
    'Enrofloxacin',
    'Ceftiofur',
    'Oxytetracycline',
    'Amoxicillin',
    'Meloxicam',
    'Gentamicin',
    'Streptomycin',
    'Flunixin',
    'Tylosin',
  ];

  // Medicine search effect
  useEffect(() => {
    if (medicineBlurTimeoutRef.current) {
      clearTimeout(medicineBlurTimeoutRef.current);
    }

    if (!formData.medicine || formData.medicine.trim().length < 1) {
      setMedicineSuggestions([]);
      setShowMedicineSuggestions(false);
      return;
    }

    const timeoutId = setTimeout(() => {
      if (formData.medicine.length >= 1 && !isSelectingMedicineRef.current) {
        searchMedicines(formData.medicine);
      }
    }, 300);

    medicineBlurTimeoutRef.current = timeoutId;

    return () => {
      if (medicineBlurTimeoutRef.current) {
        clearTimeout(medicineBlurTimeoutRef.current);
      }
    };
  }, [formData.medicine]);

  // Auto-calculate end date when start date or duration changes
  useEffect(() => {
    if (formData.startDate && formData.duration) {
      const startDate = new Date(formData.startDate);
      const durationDays = parseInt(formData.duration, 10);
      
      if (!isNaN(durationDays) && durationDays > 0) {
        const endDate = new Date(startDate);
        endDate.setDate(endDate.getDate() + durationDays);
        const formattedEndDate = endDate.toISOString().split('T')[0];
        setFormData(prev => ({ ...prev, endDate: formattedEndDate }));
      }
    }
  }, [formData.startDate, formData.duration]);

  // Auto-calculate total dosage when dosage or animal changes
  useEffect(() => {
    const dosage = formData.dosage?.trim();
    const animalWeight = selectedAnimal?.weight;
    const animalWeightUnit = selectedAnimal?.weightUnit;

    console.log('🔄 Total Dosage Calculation Check:', {
      dosage,
      animalId: selectedAnimal?._id,
      animalName: selectedAnimal?.animalName || selectedAnimal?.name,
      animalWeight,
      animalWeightUnit
    });

    if (dosage && animalWeight != null && animalWeight > 0) {
      const dosageValue = parseFloat(dosage);
      let weightInKg = parseFloat(animalWeight);

      // Convert weight to kg if needed
      if (animalWeightUnit === 'grams') {
        weightInKg = weightInKg / 1000;
      }

      console.log('📊 Calculation values:', {
        dosageValue,
        originalWeight: animalWeight,
        weightUnit: animalWeightUnit || 'kg',
        weightInKg
      });

      if (!isNaN(dosageValue) && !isNaN(weightInKg) && dosageValue > 0 && weightInKg > 0) {
        const total = dosageValue * weightInKg;
        console.log('✅ Total Dosage Calculated:', total);
        setTotalDosage(total.toFixed(2));
      } else {
        console.log('❌ Invalid values for calculation - dosageValue:', dosageValue, 'weightInKg:', weightInKg);
        setTotalDosage('');
      }
    } else {
      console.log('⚠️ Missing values - dosage:', dosage, 'animal weight:', animalWeight);
      setTotalDosage('');
    }
  }, [formData.dosage, selectedAnimal?._id, selectedAnimal?.weight, selectedAnimal?.weightUnit]);

  const searchMedicines = async (query) => {
    if (!query || query.trim().length < 1) {
      setMedicineSuggestions([]);
      setShowMedicineSuggestions(false);
      return;
    }

    setSearchingMedicines(true);
    try {
      // Filter from approved medicines list only (model trained on these)
      const queryLower = query.toLowerCase().trim();
      const filteredMedicines = APPROVED_MEDICINES
        .filter(medicine => 
          medicine.toLowerCase().includes(queryLower) ||
          queryLower.includes(medicine.toLowerCase())
        )
        .map(medicine => ({
          drugName: medicine,
          category: 'Approved Medicine',
        }));

      setMedicineSuggestions(filteredMedicines);
      setShowMedicineSuggestions(true);
    } catch (error) {
      console.error('Error searching medicines:', error);
      setMedicineSuggestions([]);
      setShowMedicineSuggestions(false);
    } finally {
      setSearchingMedicines(false);
    }
  };

  const handleMedicineSelect = (drugName) => {
    isSelectingMedicineRef.current = true;
    setFormData(prev => ({ ...prev, medicine: drugName }));
    setShowMedicineSuggestions(false);
    setMedicineSuggestions([]);
    
    setTimeout(() => {
      isSelectingMedicineRef.current = false;
    }, 300);
  };

  const handleMedicineBlur = () => {
    medicineBlurTimeoutRef.current = setTimeout(() => {
      if (!isSelectingMedicineRef.current) {
        setShowMedicineSuggestions(false);
      }
    }, 500);
  };

  const handleMedicineFocus = () => {
    if (medicineBlurTimeoutRef.current) {
      clearTimeout(medicineBlurTimeoutRef.current);
    }
    // Show all approved medicines when focused (if no query)
    if (!formData.medicine || formData.medicine.trim().length === 0) {
      const allMedicines = APPROVED_MEDICINES.map(medicine => ({
        drugName: medicine,
        category: 'Approved Medicine',
      }));
      setMedicineSuggestions(allMedicines);
      setShowMedicineSuggestions(true);
    } else if (formData.medicine && medicineSuggestions.length > 0) {
      setShowMedicineSuggestions(true);
    }
  };

  const formatAadhaar = (value) => {
    const cleaned = value.replace(/\D/g, '');
    if (cleaned.length <= 4) return cleaned;
    if (cleaned.length <= 8) return `${cleaned.slice(0, 4)}-${cleaned.slice(4)}`;
    return `${cleaned.slice(0, 4)}-${cleaned.slice(4, 8)}-${cleaned.slice(8, 12)}`;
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
        setFormData(prev => ({ ...prev, farmerId: farmerData.farmer._id }));
        const animalsList = farmerData.animals || [];
        setAnimals(animalsList);
        // Reset selected animal when farmer changes
        setSelectedAnimal(null);
        setTotalDosage('');
        
        // Log animals with weight info for debugging
        console.log('📋 Animals loaded:', animalsList.map(a => ({
          name: a.animalName || a.name,
          id: a._id,
          weight: a.weight,
          weightUnit: a.weightUnit,
          hasWeight: !!a.weight
        })));
        
        if (animalsList.length === 0) {
          Alert.alert('Info', 'No animals found for this farmer');
        } else {
          // Show success message with animal count
          console.log(`✅ Found ${animalsList.length} animals for farmer ${farmerData.farmer.name}`);
        }
      } else {
        Alert.alert('Not Found', response.data.message || 'Farmer not found');
        setSelectedFarmer(null);
        setSelectedAnimal(null);
        setAnimals([]);
        setTotalDosage('');
        setFormData(prev => ({ ...prev, farmerId: '', animalId: '' }));
      }
    } catch (error) {
      console.error('Error searching farmer:', error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to search farmer');
      setSelectedFarmer(null);
      setSelectedAnimal(null);
      setAnimals([]);
      setTotalDosage('');
    } finally {
      setSearchingFarmer(false);
    }
  };

  const handleAnimalSelect = (animal) => {
    console.log('🐄 Animal selected:', {
      id: animal._id,
      name: animal.animalName || animal.name,
      weight: animal.weight,
      weightUnit: animal.weightUnit,
      fullAnimal: animal
    });
    setFormData(prev => ({ ...prev, animalId: animal._id }));
    setSelectedAnimal(animal);
    setShowAnimalModal(false);
    // The useEffect will handle recalculation automatically
  };

  // Calculate total dosage: dosage per kg * animal weight
  const calculateTotalDosage = (dosagePerKg, animalWeight, weightUnit = 'kg') => {
    if (!dosagePerKg || !animalWeight) {
      setTotalDosage('');
      return;
    }

    const dosageValue = parseFloat(dosagePerKg);
    let weightInKg = parseFloat(animalWeight);

    // Convert weight to kg if needed
    if (weightUnit === 'grams') {
      weightInKg = weightInKg / 1000;
    }

    if (isNaN(dosageValue) || isNaN(weightInKg) || dosageValue <= 0 || weightInKg <= 0) {
      setTotalDosage('');
      return;
    }

    const total = dosageValue * weightInKg;
    setTotalDosage(total.toFixed(2));
  };

  const handleDateSelect = (type) => {
    const date = type === 'start' ? tempStartDate : tempEndDate;
    const formatted = date.toISOString().split('T')[0];
    if (type === 'start') {
      setFormData(prev => ({ ...prev, startDate: formatted }));
      setShowStartDatePicker(false);
      // End date will be auto-calculated by useEffect
    } else {
      setFormData(prev => ({ ...prev, endDate: formatted }));
      setShowEndDatePicker(false);
      calculateWithdrawal();
    }
  };

  const calculateWithdrawal = () => {
    // AI withdrawal note calculation
    if (mlPrediction) {
      setWithdrawalNote(
        `AI predicts withdrawal range ${mlPrediction.withdrawalRange} (${mlPrediction.withdrawalDaysMin}-${mlPrediction.withdrawalDaysMax} days). Follow alerts below before clearing milk/meat sales.`
      );
    } else if (formData.medicine && formData.endDate) {
      setWithdrawalNote(
        'Based on the prescribed medication, it is advised to observe a withdrawal period of 72 hours for milk and 7 days for meat to ensure consumer safety.'
      );
    } else {
      setWithdrawalNote('');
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

  const handleAddSymptom = () => {
    if (symptomInput.trim()) {
      setFormData(prev => ({
        ...prev,
        symptoms: [...prev.symptoms, symptomInput.trim()],
      }));
      setSymptomInput('');
    }
  };

  const handleRemoveSymptom = (index) => {
    setFormData(prev => ({
      ...prev,
      symptoms: prev.symptoms.filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = async () => {
    if (!selectedFarmer) {
      Alert.alert('Error', 'Please search and select a farmer');
      return;
    }
    if (!formData.animalId) {
      Alert.alert('Error', 'Please select an animal');
      return;
    }
    if (!formData.disease) {
      Alert.alert('Error', 'Please enter the disease name');
      return;
    }
    if (!formData.medicine || !formData.dosage || !formData.frequency || !formData.duration) {
      Alert.alert('Error', 'Please fill in all required fields (Medicine, Dosage, Frequency, Duration)');
      return;
    }

    // Validate that medicine is from approved list
    const medicineName = formData.medicine.trim();
    if (!APPROVED_MEDICINES.some(med => med.toLowerCase() === medicineName.toLowerCase())) {
      Alert.alert(
        'Invalid Medicine',
        `Only approved medicines are allowed:\n${APPROVED_MEDICINES.join(', ')}\n\nPlease select from the list.`
      );
      return;
    }

    setLoading(true);
    try {
      // Parse dosage to number (extract just the number part)
      const dosageValue = parseFloat(formData.dosage);
      const quantityValue = parseFloat(formData.dosage); // Using dosage as quantity for now
      
      if (isNaN(dosageValue) || dosageValue <= 0) {
        Alert.alert('Error', 'Please enter a valid dosage amount');
        setLoading(false);
        return;
      }

      // Format dosage with unit
      const dosageString = `${dosageValue} ${formData.dosageUnit}/kg`;
      
      // Calculate total dosage if animal weight is available
      let totalDosageValue = null;
      if (selectedAnimal?.weight) {
        let weightInKg = parseFloat(selectedAnimal.weight);
        if (selectedAnimal.weightUnit === 'grams') {
          weightInKg = weightInKg / 1000;
        }
        if (!isNaN(weightInKg) && weightInKg > 0) {
          totalDosageValue = dosageValue * weightInKg;
        }
      }

      // Validate duration
      const durationDays = parseInt(formData.duration, 10);
      if (isNaN(durationDays) || durationDays <= 0) {
        Alert.alert('Error', 'Please enter a valid duration in days');
        setLoading(false);
        return;
      }

      // Ensure quantity is a valid number (use totalDosage if available, otherwise use dosage value)
      let finalQuantity = quantityValue;
      if (totalDosageValue && !isNaN(totalDosageValue) && totalDosageValue > 0) {
        finalQuantity = totalDosageValue;
      } else if (isNaN(quantityValue) || quantityValue <= 0) {
        Alert.alert('Error', 'Please enter a valid dosage amount');
        setLoading(false);
        return;
      }

      // Create prescription data in the correct format
      const medicineData = {
        name: formData.medicine.trim(),
        quantity: finalQuantity,
        dosage: dosageString,
        days: durationDays,
        frequency: formData.frequency,
        notes: withdrawalNote || formData.notes || '',
      };

      // Only add dosagePerKg and totalDosage if they have valid values
      if (dosageValue && !isNaN(dosageValue)) {
        medicineData.dosagePerKg = dosageValue;
      }
      if (totalDosageValue && !isNaN(totalDosageValue) && totalDosageValue > 0) {
        medicineData.totalDosage = totalDosageValue;
        medicineData.totalDosageUnit = formData.dosageUnit;
      }

      const prescriptionData = {
        animalId: formData.animalId,
        disease: formData.disease.trim(),
        symptoms: formData.symptoms.length > 0 ? formData.symptoms : [],
        medicines: [medicineData],
        notes: formData.notes || withdrawalNote || '',
      };

      console.log('📤 Sending prescription data:', JSON.stringify(prescriptionData, null, 2));

      const response = await prescriptionAPI.createPrescription(prescriptionData);
      if (response.data.success) {
        Alert.alert('Success', 'Prescription created successfully!', [
          { text: 'OK', onPress: () => navigation.goBack() },
        ]);
      } else {
        Alert.alert('Error', response.data.message || 'Failed to create prescription');
      }
    } catch (error) {
      console.error('❌ Prescription creation error:', error);
      console.error('Error details:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
        code: error.code,
        config: {
          url: error.config?.url,
          method: error.config?.method,
          baseURL: error.config?.baseURL,
        }
      });

      let errorMessage = 'Failed to create prescription';
      
      if (error.response) {
        // Server responded with error
        errorMessage = error.response.data?.message || error.response.data?.error || `Server error: ${error.response.status}`;
      } else if (error.request) {
        // Request made but no response
        errorMessage = 'Network error: Could not connect to server. Please check:\n1. Backend server is running\n2. Correct IP address in config\n3. Device and computer on same network';
      } else {
        // Error in request setup
        errorMessage = error.message || 'Failed to create prescription';
      }

      Alert.alert('Error', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Select date';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  return (
    <View style={styles.container}>
      {/* Modern Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerButton}>
          <Ionicons name="arrow-back" size={rf(24)} color="#333333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Add Prescription</Text>
        <View style={styles.headerButton} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Farmer & Animal Selection Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Farmer & Animal Selection</Text>
          
          {/* Aadhaar Input */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Select Farmer (Aadhaar Card)</Text>
            <View style={styles.inputWrapper}>
              <TextInput
                style={styles.input}
                placeholder="Enter 12-digit Aadhaar number"
                placeholderTextColor="#6c757d"
                value={aadhaarNumber}
                onChangeText={handleAadhaarChange}
                keyboardType="numeric"
                maxLength={14}
              />
              {searchingFarmer ? (
                <ActivityIndicator size="small" color="#10B981" style={styles.searchIcon} />
              ) : (
                <TouchableOpacity
                  onPress={() => searchFarmerByAadhaar(aadhaarNumber.replace(/\D/g, ''))}
                  style={styles.searchButton}
                >
                  <Ionicons name="search" size={rf(20)} color="#10B981" />
                </TouchableOpacity>
              )}
            </View>
            {selectedFarmer && (
              <View style={styles.farmerInfo}>
                <Ionicons name="checkmark-circle" size={rf(16)} color="#28A745" />
                <Text style={styles.farmerName}>{selectedFarmer.name}</Text>
              </View>
            )}
          </View>

          {/* Animal Selection */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Select Animal</Text>
            <TouchableOpacity
              style={styles.selectButton}
              onPress={() => {
                if (!selectedFarmer) {
                  Alert.alert('Error', 'Please search farmer first');
                  return;
                }
                if (animals.length === 0) {
                  Alert.alert('No Animals', 'This farmer has no registered animals');
                  return;
                }
                setShowAnimalModal(true);
              }}
              disabled={Boolean(!selectedFarmer || animals.length === 0)}
            >
              <Text style={[styles.selectButtonText, (!selectedFarmer || animals.length === 0) && styles.disabledText]}>
                {formData.animalId
                  ? animals.find(a => a._id === formData.animalId)?.animalName || 'Select animal'
                  : animals.length > 0
                  ? `Choose an animal (${animals.length} available)`
                  : selectedFarmer
                  ? 'No animals available'
                  : 'Choose an animal'}
              </Text>
              <Ionicons name="chevron-down" size={rf(20)} color={(!selectedFarmer || animals.length === 0) ? "#9CA3AF" : "#10B981"} />
            </TouchableOpacity>
            {selectedFarmer && animals.length > 0 && (
              <Text style={styles.helperText}>
                {animals.length} animal{animals.length > 1 ? 's' : ''} found for this farmer
              </Text>
            )}
          </View>
        </View>

        {/* Prescription Details Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Prescription Details</Text>
          
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Disease Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter disease name"
              placeholderTextColor="#6c757d"
              value={formData.disease}
              onChangeText={(text) => setFormData(prev => ({ ...prev, disease: text }))}
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Symptoms</Text>
            <View style={styles.symptomsContainer}>
              <View style={styles.symptomInputRow}>
                <TextInput
                  style={[styles.input, styles.symptomInput]}
                  placeholder="Enter symptom and press +"
                  placeholderTextColor="#6c757d"
                  value={symptomInput}
                  onChangeText={setSymptomInput}
                  onSubmitEditing={handleAddSymptom}
                />
                <TouchableOpacity
                  style={styles.addSymptomButton}
                  onPress={handleAddSymptom}
                >
                  <Ionicons name="add-circle" size={rf(28)} color="#10B981" />
                </TouchableOpacity>
              </View>
              {formData.symptoms.length > 0 && (
                <View style={styles.symptomsList}>
                  {formData.symptoms.map((symptom, index) => (
                    <View key={index} style={styles.symptomTag}>
                      <Text style={styles.symptomText}>{symptom}</Text>
                      <TouchableOpacity onPress={() => handleRemoveSymptom(index)}>
                        <Ionicons name="close-circle" size={rf(18)} color="#EF4444" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}
            </View>
          </View>
          
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Medicine Name *</Text>
            <View style={styles.medicineInputWrapper}>
              <TextInput
                style={styles.input}
                placeholder="Search medicine name..."
                placeholderTextColor="#6c757d"
          value={formData.medicine}
                onChangeText={(text) => {
                  setFormData(prev => ({ ...prev, medicine: text }));
                  setShowMedicineSuggestions(true);
                }}
                onFocus={handleMedicineFocus}
                onBlur={handleMedicineBlur}
              />
              {searchingMedicines && (
                <ActivityIndicator size="small" color="#13ec5b" style={styles.searchIcon} />
              )}
            </View>
            {showMedicineSuggestions && medicineSuggestions.length > 0 && (
              <View
                style={styles.medicineSuggestions}
                onStartShouldSetResponder={() => true}
                onResponderGrant={() => {
                  isSelectingMedicineRef.current = true;
                }}
              >
                <ScrollView style={styles.suggestionsScroll} nestedScrollEnabled>
                  {medicineSuggestions.map((drug, index) => (
                    <Pressable
                      key={index}
                      style={styles.suggestionItem}
                      onPress={() => handleMedicineSelect(drug.drugName)}
                      delayPressIn={0}
                    >
                      <Ionicons name="medical" size={rf(18)} color="#10B981" />
                      <View style={styles.suggestionTextContainer}>
                        <Text style={styles.suggestionText}>{drug.drugName}</Text>
                        {drug.category && (
                          <Text style={styles.suggestionCategory}>{drug.category}</Text>
                        )}
                      </View>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            )}
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Dosage per kg</Text>
            <View style={styles.dosageContainer}>
              <TextInput
                style={[styles.input, styles.dosageInput]}
                placeholder="e.g., 10"
                placeholderTextColor="#6c757d"
                value={formData.dosage}
                onChangeText={(text) => {
                  setFormData(prev => ({ ...prev, dosage: text }));
                  // The useEffect will handle recalculation automatically
                }}
                keyboardType="numeric"
              />
              <TouchableOpacity
                style={styles.unitButton}
                onPress={() => setShowDosageUnitModal(true)}
              >
                <Text style={styles.unitText}>{formData.dosageUnit}</Text>
                <Ionicons name="chevron-down" size={rf(16)} color="#10B981" />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Total Dosage</Text>
            <View style={styles.totalDosageContainer}>
              <TextInput
                style={[styles.input, styles.totalDosageInput]}
                placeholder="Auto-calculated (dosage/kg × animal weight)"
                placeholderTextColor="#6c757d"
                value={totalDosage}
                editable={false}
              />
              <Text style={styles.totalDosageUnit}>{formData.dosageUnit}</Text>
            </View>
            {!selectedAnimal && (
              <Text style={styles.helperText}>
                Select an animal to calculate total dosage
              </Text>
            )}
            {selectedAnimal && !selectedAnimal.weight && (
              <Text style={[styles.helperText, { color: '#EF4444' }]}>
                ⚠️ Selected animal does not have weight information. Please update animal weight.
              </Text>
            )}
            {selectedAnimal?.weight && formData.dosage && !totalDosage && (
              <Text style={styles.helperText}>
                Enter dosage per kg to calculate total dosage
              </Text>
            )}
            {selectedAnimal?.weight && totalDosage && (
              <Text style={styles.helperText}>
                Calculated: {formData.dosage} {formData.dosageUnit}/kg × {selectedAnimal.weight} {selectedAnimal.weightUnit || 'kg'} = {totalDosage} {formData.dosageUnit}
              </Text>
            )}
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Frequency</Text>
            <TouchableOpacity
              style={styles.selectButton}
              onPress={() => setShowFrequencyModal(true)}
            >
              <Text style={styles.selectButtonText}>
                {formData.frequency.charAt(0).toUpperCase() + formData.frequency.slice(1)} a day
              </Text>
              <Ionicons name="chevron-down" size={rf(20)} color="#10B981" />
            </TouchableOpacity>
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Duration (Days)</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter duration in days"
              placeholderTextColor="#6c757d"
              value={formData.duration}
          onChangeText={(text) => {
                // Only allow numbers
                const numericValue = text.replace(/[^0-9]/g, '');
                setFormData(prev => ({ ...prev, duration: numericValue }));
              }}
              keyboardType="numeric"
            />
            {formData.duration && formData.startDate && (
              <Text style={styles.helperText}>
                End date will be automatically calculated
              </Text>
            )}
          </View>

          <View style={styles.dateRow}>
            <View style={[styles.inputContainer, styles.dateInput]}>
              <Text style={styles.label}>Start Date</Text>
              <TouchableOpacity
                style={styles.dateButton}
                onPress={() => {
                  setTempStartDate(formData.startDate ? new Date(formData.startDate) : new Date());
                  setShowStartDatePicker(true);
                }}
              >
                <Text style={styles.dateText}>{formatDate(formData.startDate)}</Text>
                <Ionicons name="calendar" size={rf(20)} color="#10B981" />
              </TouchableOpacity>
            </View>
            <View style={[styles.inputContainer, styles.dateInput]}>
              <Text style={styles.label}>End Date {formData.duration && formData.startDate && '(Auto-calculated)'}</Text>
              <TouchableOpacity
                style={[styles.dateButton, formData.duration && formData.startDate && styles.autoCalculatedDate]}
                onPress={() => {
                  if (formData.duration && formData.startDate) {
                    Alert.alert('Info', 'End date is auto-calculated from start date and duration. Change duration to modify end date.');
                    return;
                  }
                  setTempEndDate(formData.endDate ? new Date(formData.endDate) : new Date());
                  setShowEndDatePicker(true);
                }}
                disabled={Boolean(formData.duration && formData.startDate)}
              >
                <Text style={[styles.dateText, formData.duration && formData.startDate && styles.autoCalculatedText]}>
                  {formData.endDate ? formatDate(formData.endDate) : 'Auto-calculated'}
                </Text>
                <Ionicons name="calendar" size={rf(20)} color={formData.duration && formData.startDate ? "#6c757d" : "#10B981"} />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Attachment Card */}
        <View style={styles.card}>
          <TouchableOpacity style={styles.uploadContainer} onPress={handleImagePick}>
            <Ionicons name="cloud-upload" size={rf(48)} color="#10B981" />
            <Text style={styles.uploadTitle}>Upload Photo/File</Text>
            <Text style={styles.uploadSubtitle}>Lab reports, photos, etc.</Text>
          </TouchableOpacity>
          {attachments.length > 0 && (
            <View style={styles.attachmentsList}>
              {attachments.map((uri, index) => (
                <View key={index} style={styles.attachmentItem}>
                  <Ionicons name="document" size={rf(20)} color="#10B981" />
                  <Text style={styles.attachmentText} numberOfLines={1}>
                    Attachment {index + 1}
                  </Text>
                  <TouchableOpacity
                    onPress={() => setAttachments(prev => prev.filter((_, i) => i !== index))}
                  >
                    <Ionicons name="close-circle" size={rf(20)} color="#DC3545" />
        </TouchableOpacity>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* AI Prediction Card */}
        {mlPrediction && (
          <View style={styles.aiPredictionCard}>
            <View style={styles.aiNoteHeader}>
              <Ionicons name="analytics" size={rf(24)} color="#2563EB" />
              <Text style={styles.aiNoteTitle}>AI Prediction</Text>
            </View>
            <Text style={styles.aiPredictionText}>
              Withdrawal Range: {mlPrediction.withdrawalRange} ({mlPrediction.withdrawalDaysMin}-{mlPrediction.withdrawalDaysMax} days)
            </Text>
            <View style={styles.riskRow}>
              <View style={[
                styles.riskBadge,
                mlPrediction.mrlRisk === 'critical' && styles.riskBadgeCritical,
                mlPrediction.mrlRisk === 'high' && styles.riskBadgeHigh,
                mlPrediction.mrlRisk === 'medium' && styles.riskBadgeMedium,
                mlPrediction.mrlRisk === 'low' && styles.riskBadgeLow,
              ]}>
                <Text style={styles.riskLabel}>MRL</Text>
                <Text style={styles.riskValue}>{mlPrediction.mrlRisk.toUpperCase()}</Text>
              </View>
              <View style={[
                styles.riskBadge,
                mlPrediction.amuRisk === 'high' && styles.riskBadgeHigh,
                mlPrediction.amuRisk === 'medium' && styles.riskBadgeMedium,
                mlPrediction.amuRisk === 'low' && styles.riskBadgeLow,
              ]}>
                <Text style={styles.riskLabel}>AMU</Text>
                <Text style={styles.riskValue}>{mlPrediction.amuRisk.toUpperCase()}</Text>
              </View>
            </View>
            {mlPrediction.confidence && (
              <Text style={styles.aiConfidenceText}>
                Confidence: {(mlPrediction.confidence * 100).toFixed(0)}%
              </Text>
            )}
          </View>
        )}

        {/* AI Note Card */}
        {withdrawalNote && (
          <View style={styles.aiNoteCard}>
            <View style={styles.aiNoteHeader}>
              <Ionicons name="sparkles" size={rf(24)} color="#10B981" />
              <Text style={styles.aiNoteTitle}>AI Withdrawal Note</Text>
            </View>
            <Text style={styles.aiNoteText}>{withdrawalNote}</Text>
            {predictionAlerts && (
              <View style={styles.alertSummary}>
                <Text style={styles.alertSummaryTitle}>Alerts:</Text>
                {!!predictionAlerts.overdose && <Text style={styles.alertSummaryItem}>• Overdose detected</Text>}
                {!!predictionAlerts.mrlRisk && <Text style={styles.alertSummaryItem}>• High MRL risk</Text>}
                {!!predictionAlerts.amuRisk && <Text style={styles.alertSummaryItem}>• High AMU risk</Text>}
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* Footer Submit Button */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.submitButton}
          onPress={handleSubmit}
          disabled={Boolean(loading)}
          activeOpacity={0.8}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.submitButtonText}>Submit Prescription</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Animal Selection Modal */}
      <Modal
        visible={showAnimalModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAnimalModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Animal</Text>
              <TouchableOpacity onPress={() => setShowAnimalModal(false)}>
                <Ionicons name="close" size={rf(24)} color="#333333" />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalList}>
              {animals.length > 0 ? (
                animals.map((animal) => (
                  <TouchableOpacity
                    key={animal._id}
                    style={styles.animalItem}
                    onPress={() => handleAnimalSelect(animal)}
                  >
                    <View style={styles.animalInfo}>
                      <Text style={styles.animalName}>{animal.animalName || 'Unknown'}</Text>
                      <Text style={styles.animalDetails}>
                        {animal.species} - {animal.breed} (ID: {animal.pashuAadhaarId || 'N/A'})
                      </Text>
                      {animal.weight ? (
                        <Text style={styles.animalWeight}>
                          Weight: {animal.weight} {animal.weightUnit || 'kg'}
                        </Text>
                      ) : (
                        <Text style={[styles.animalWeight, { color: '#EF4444' }]}>
                          ⚠️ Weight not available
                        </Text>
                      )}
                    </View>
                    {formData.animalId === animal._id && (
                      <Ionicons name="checkmark-circle" size={rf(24)} color="#10B981" />
                    )}
                  </TouchableOpacity>
                ))
              ) : (
                <Text style={styles.emptyText}>No animals found</Text>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Date Picker Modals */}
      <Modal
        visible={showStartDatePicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowStartDatePicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Start Date</Text>
              <TouchableOpacity onPress={() => setShowStartDatePicker(false)}>
                <Ionicons name="close" size={rf(24)} color="#333333" />
              </TouchableOpacity>
            </View>
            <View style={styles.datePickerContainer}>
              <Text style={styles.datePickerLabel}>Enter date in YYYY-MM-DD format</Text>
              <TextInput
                style={styles.dateInput}
                placeholder="YYYY-MM-DD"
                value={tempStartDate.toISOString().split('T')[0]}
                onChangeText={(text) => {
                  if (text.match(/^\d{4}-\d{2}-\d{2}$/)) {
                    const date = new Date(text);
                    if (!isNaN(date.getTime())) {
                      setTempStartDate(date);
                    }
                  }
                }}
                keyboardType="default"
              />
              <View style={styles.datePickerButtons}>
                <TouchableOpacity
                  style={[styles.datePickerButton, styles.cancelButton]}
                  onPress={() => setShowStartDatePicker(false)}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.datePickerButton, styles.confirmButton]}
                  onPress={() => handleDateSelect('start')}
                >
                  <Text style={styles.confirmButtonText}>Confirm</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showEndDatePicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowEndDatePicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select End Date</Text>
              <TouchableOpacity onPress={() => setShowEndDatePicker(false)}>
                <Ionicons name="close" size={rf(24)} color="#333333" />
              </TouchableOpacity>
            </View>
            <View style={styles.datePickerContainer}>
              <Text style={styles.datePickerLabel}>Enter date in YYYY-MM-DD format</Text>
              <TextInput
                style={styles.dateInput}
                placeholder="YYYY-MM-DD"
                value={tempEndDate.toISOString().split('T')[0]}
                onChangeText={(text) => {
                  if (text.match(/^\d{4}-\d{2}-\d{2}$/)) {
                    const date = new Date(text);
                    if (!isNaN(date.getTime())) {
                      setTempEndDate(date);
                    }
                  }
                }}
                keyboardType="default"
              />
              <View style={styles.datePickerButtons}>
                <TouchableOpacity
                  style={[styles.datePickerButton, styles.cancelButton]}
                  onPress={() => setShowEndDatePicker(false)}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.datePickerButton, styles.confirmButton]}
                  onPress={() => handleDateSelect('end')}
                >
                  <Text style={styles.confirmButtonText}>Confirm</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </Modal>

      {/* Dosage Unit Modal */}
      <Modal
        visible={showDosageUnitModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowDosageUnitModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Unit</Text>
              <TouchableOpacity onPress={() => setShowDosageUnitModal(false)}>
                <Ionicons name="close" size={rf(24)} color="#333333" />
              </TouchableOpacity>
            </View>
            <View style={styles.modalList}>
              {dosageUnits.map((unit) => (
                <TouchableOpacity
                  key={unit}
                  style={styles.animalItem}
                  onPress={() => {
                    setFormData(prev => ({ ...prev, dosageUnit: unit }));
                    setShowDosageUnitModal(false);
                  }}
                >
                  <Text style={styles.animalName}>{unit.toUpperCase()}</Text>
                  {formData.dosageUnit === unit && (
                    <Ionicons name="checkmark-circle" size={rf(24)} color="#10B981" />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </Modal>

      {/* Frequency Modal */}
      <Modal
        visible={showFrequencyModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowFrequencyModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Frequency</Text>
              <TouchableOpacity onPress={() => setShowFrequencyModal(false)}>
                <Ionicons name="close" size={rf(24)} color="#333333" />
              </TouchableOpacity>
            </View>
            <View style={styles.modalList}>
              {frequencies.map((freq) => (
                <TouchableOpacity
                  key={freq}
                  style={styles.animalItem}
                  onPress={() => {
                    setFormData(prev => ({ ...prev, frequency: freq }));
                    setShowFrequencyModal(false);
                  }}
                >
                  <Text style={styles.animalName}>
                    {freq.charAt(0).toUpperCase() + freq.slice(1)} a day
                  </Text>
                  {formData.frequency === freq && (
                    <Ionicons name="checkmark-circle" size={rf(24)} color="#10B981" />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F0FDF4', // Light green background
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: wp(4),
    paddingVertical: hp(2.5),
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#D1FAE5',
    ...Theme.shadows.sm,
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
    color: '#333333',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: wp(4),
    paddingBottom: hp(20),
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: rf(16),
    padding: wp(6),
    marginBottom: hp(2),
    ...Theme.shadows.md,
    borderWidth: 1.5,
    borderColor: '#D1FAE5',
    elevation: 3,
  },
  cardTitle: {
    fontSize: rf(18),
    fontWeight: '700',
    color: '#065F46', // Dark green
    marginBottom: hp(2.5),
    letterSpacing: 0.3,
  },
  inputContainer: {
    marginBottom: hp(2),
  },
  label: {
    fontSize: rf(15),
    fontWeight: '600',
    color: '#065F46', // Dark green
    marginBottom: hp(1),
    letterSpacing: 0.2,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#10B981', // Emerald green
    borderRadius: rf(12),
    backgroundColor: '#FFFFFF',
    paddingHorizontal: wp(4),
    ...Theme.shadows.sm,
  },
  input: {
    flex: 1,
    fontSize: rf(15),
    color: '#1F2937',
    paddingVertical: hp(1.5),
  },
  medicineInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#10B981', // Emerald green
    borderRadius: rf(12),
    backgroundColor: '#FFFFFF',
    paddingHorizontal: wp(4),
    ...Theme.shadows.sm,
  },
  symptomsContainer: {
    marginTop: hp(0.5),
  },
  symptomInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#10B981',
    borderRadius: rf(12),
    backgroundColor: '#FFFFFF',
    paddingHorizontal: wp(3),
    ...Theme.shadows.sm,
  },
  symptomInput: {
    flex: 1,
    paddingVertical: hp(1.5),
    marginRight: wp(2),
  },
  addSymptomButton: {
    padding: hp(0.5),
  },
  symptomsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: hp(1),
    gap: wp(2),
  },
  symptomTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#10B981',
    borderRadius: rf(20),
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.8),
    marginRight: wp(1.5),
    marginBottom: hp(0.5),
  },
  symptomText: {
    fontSize: rf(13),
    color: '#065F46',
    marginRight: wp(1.5),
  },
  medicineSuggestions: {
    marginTop: hp(0.5),
    backgroundColor: '#FFFFFF',
    borderRadius: rf(12),
    borderWidth: 1,
    borderColor: '#E5E7EB',
    maxHeight: hp(25),
    ...Theme.shadows.lg,
    zIndex: 1000,
  },
  suggestionsScroll: {
    maxHeight: hp(25),
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: wp(4),
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    gap: wp(3),
  },
  suggestionTextContainer: {
    flex: 1,
  },
  suggestionText: {
    fontSize: rf(15),
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: hp(0.2),
  },
  suggestionCategory: {
    fontSize: rf(12),
    color: '#6c757d',
  },
  searchButton: {
    padding: wp(2),
  },
  searchIcon: {
    marginRight: wp(2),
  },
  farmerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
    marginTop: hp(0.5),
    padding: wp(3),
    backgroundColor: 'rgba(16, 185, 129, 0.1)', // Emerald green with opacity
    borderRadius: rf(12),
    borderWidth: 1.5,
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  farmerName: {
    fontSize: rf(14),
    fontWeight: '700',
    color: '#10B981', // Emerald green
  },
  selectButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#10B981', // Emerald green
    borderRadius: rf(12),
    backgroundColor: '#FFFFFF',
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.5),
    ...Theme.shadows.sm,
  },
  selectButtonText: {
    fontSize: rf(15),
    color: '#333333',
  },
  disabledText: {
    color: '#9CA3AF',
  },
  helperText: {
    fontSize: rf(12),
    color: '#10B981', // Emerald green
    marginTop: hp(0.5),
    fontWeight: '600',
    fontStyle: 'italic',
  },
  dosageContainer: {
    flexDirection: 'row',
    gap: wp(2),
  },
  dosageInput: {
    flex: 1,
    borderWidth: 2,
    borderColor: '#10B981', // Emerald green
    borderRadius: rf(12),
    backgroundColor: '#FFFFFF',
    paddingHorizontal: wp(4),
    ...Theme.shadows.sm,
  },
  unitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(1),
    borderWidth: 2,
    borderColor: '#10B981', // Emerald green
    borderRadius: rf(12),
    backgroundColor: '#FFFFFF',
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.5),
    ...Theme.shadows.sm,
  },
  totalDosageContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: rf(12),
    paddingHorizontal: wp(4),
    borderWidth: 2,
    borderColor: '#D1D5DB',
  },
  totalDosageInput: {
    flex: 1,
    backgroundColor: 'transparent',
    color: '#6B7280',
    fontSize: rf(14),
    paddingVertical: hp(1.5),
  },
  totalDosageUnit: {
    fontSize: rf(14),
    color: '#6B7280',
    fontWeight: '600',
    marginLeft: wp(2),
  },
  unitText: {
    fontSize: rf(14),
    fontWeight: '700',
    color: '#10B981', // Emerald green
  },
  dateRow: {
    flexDirection: 'row',
    gap: wp(3),
  },
  dateInput: {
    flex: 1,
  },
  dateButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#10B981', // Emerald green
    borderRadius: rf(12),
    backgroundColor: '#FFFFFF',
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.5),
    ...Theme.shadows.sm,
  },
  autoCalculatedDate: {
    borderColor: '#9CA3AF',
    backgroundColor: '#F9FAFB',
  },
  autoCalculatedText: {
    color: '#6c757d',
    fontStyle: 'italic',
  },
  dateText: {
    fontSize: rf(15),
    color: '#333333',
  },
  uploadContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#10B981', // Emerald green
    borderRadius: rf(12),
    padding: wp(6),
    backgroundColor: '#F0FDF4',
  },
  uploadTitle: {
    fontSize: rf(16),
    fontWeight: '700',
    color: '#10B981', // Emerald green
    marginTop: hp(1),
  },
  uploadSubtitle: {
    fontSize: rf(12),
    color: '#6c757d',
    marginTop: hp(0.5),
  },
  attachmentsList: {
    marginTop: hp(1),
    gap: hp(0.5),
  },
  attachmentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
    padding: wp(2),
    backgroundColor: '#F8FAFC',
    borderRadius: rf(8),
  },
  attachmentText: {
    flex: 1,
    fontSize: rf(13),
    color: '#333333',
  },
  aiNoteCard: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)', // Emerald green with opacity
    borderWidth: 2,
    borderColor: 'rgba(16, 185, 129, 0.3)',
    borderRadius: rf(16),
    padding: wp(5),
    marginBottom: hp(2),
  },
  aiNoteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
    marginBottom: hp(1),
  },
  aiNoteTitle: {
    fontSize: rf(16),
    fontWeight: '700',
    color: '#333333',
  },
  aiNoteText: {
    fontSize: rf(13),
    color: '#6c757d',
    lineHeight: rf(20),
  },
  aiPredictionCard: {
    backgroundColor: '#EEF2FF',
    borderWidth: 2,
    borderColor: '#C7D2FE',
    borderRadius: rf(16),
    padding: wp(5),
    marginBottom: hp(2),
  },
  aiPredictionText: {
    fontSize: rf(13),
    color: '#1F2937',
    marginBottom: hp(1.5),
  },
  riskRow: {
    flexDirection: 'row',
    gap: wp(3),
    marginBottom: hp(1),
  },
  riskBadge: {
    flex: 1,
    borderRadius: rf(12),
    paddingVertical: hp(1.2),
    paddingHorizontal: wp(3),
    alignItems: 'center',
  },
  riskBadgeCritical: {
    backgroundColor: 'rgba(220, 38, 38, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(220, 38, 38, 0.4)',
  },
  riskBadgeHigh: {
    backgroundColor: 'rgba(249, 115, 22, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(249, 115, 22, 0.4)',
  },
  riskBadgeMedium: {
    backgroundColor: 'rgba(251, 191, 36, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.4)',
  },
  riskBadgeLow: {
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.4)',
  },
  riskLabel: {
    fontSize: rf(11),
    color: '#4B5563',
    marginBottom: hp(0.5),
  },
  riskValue: {
    fontSize: rf(13),
    fontWeight: '700',
    color: '#111827',
  },
  aiConfidenceText: {
    fontSize: rf(12),
    color: '#4B5563',
  },
  alertSummary: {
    marginTop: hp(1.5),
    backgroundColor: '#FEF3C7',
    borderRadius: rf(10),
    padding: wp(3),
  },
  alertSummaryTitle: {
    fontSize: rf(12),
    fontWeight: '700',
    color: '#92400E',
    marginBottom: hp(0.3),
  },
  alertSummaryItem: {
    fontSize: rf(12),
    color: '#92400E',
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    padding: wp(4),
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    ...Theme.shadows.lg,
  },
  submitButton: {
    backgroundColor: '#10B981', // Emerald green
    borderRadius: rf(12),
    paddingVertical: hp(2),
    alignItems: 'center',
    justifyContent: 'center',
    ...Theme.shadows.lg,
    elevation: 4,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: rf(16),
    fontWeight: '700',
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
    paddingTop: hp(2),
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: wp(4),
    paddingBottom: hp(2),
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: rf(18),
    fontWeight: '700',
    color: '#333333',
  },
  modalList: {
    padding: wp(4),
  },
  animalItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: hp(1.5),
    paddingHorizontal: wp(3),
    borderRadius: rf(8),
    marginBottom: hp(0.5),
    backgroundColor: '#F8FAFC',
  },
  animalInfo: {
    flex: 1,
  },
  animalName: {
    fontSize: rf(15),
    fontWeight: '600',
    color: '#333333',
    marginBottom: hp(0.3),
  },
  animalDetails: {
    fontSize: rf(12),
    color: '#6c757d',
  },
  animalWeight: {
    fontSize: rf(11),
    color: '#10B981',
    marginTop: hp(0.3),
    fontWeight: '600',
  },
  emptyText: {
    textAlign: 'center',
    color: '#6c757d',
    padding: wp(4),
  },
  datePickerContainer: {
    padding: wp(4),
    gap: hp(1.5),
  },
  datePickerLabel: {
    fontSize: rf(13),
    color: '#6c757d',
    marginBottom: hp(0.5),
  },
  dateInput: {
    borderWidth: 1,
    borderColor: '#CED4DA',
    borderRadius: rf(8),
    backgroundColor: '#f6f8f6',
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.2),
    fontSize: rf(15),
    color: '#333333',
  },
  datePickerButtons: {
    flexDirection: 'row',
    gap: wp(3),
    marginTop: hp(1),
  },
  datePickerButton: {
    flex: 1,
    borderRadius: rf(8),
    paddingVertical: hp(1.2),
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#E5E7EB',
  },
  cancelButtonText: {
    color: '#6B7280',
    fontSize: rf(15),
    fontWeight: '600',
  },
  confirmButton: {
    backgroundColor: '#10B981', // Emerald green
  },
  confirmButtonText: {
    color: '#FFFFFF',
    fontSize: rf(15),
    fontWeight: '600',
  },
});
