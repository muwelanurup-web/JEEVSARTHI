import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { aiAPI } from '../../config/api';
import { wp, hp, rf } from '../../utils/responsive';
import { Theme } from '../../constants/Theme';
import { useAuth } from '../../context/AuthContext';

// Common veterinary medicines list
const COMMON_MEDICINES = [
  // Antibiotics
  'Oxytetracycline',
  'Tetracycline',
  'Doxycycline',
  'Amoxicillin',
  'Ampicillin',
  'Penicillin G',
  'Ceftriaxone',
  'Cefotaxime',
  'Cephalexin',
  'Enrofloxacin',
  'Ciprofloxacin',
  'Levofloxacin',
  'Norfloxacin',
  'Gentamicin',
  'Neomycin',
  'Streptomycin',
  'Trimethoprim',
  'Chloramphenicol',
  'Florfenicol',
  'Amikacin',
  'Kanamycin',
  'Azithromycin',
  'Clarithromycin',
  'Erythromycin',
  'Colistin',
  'Nitrofurazone',
  'Furazolidone',
  // Anthelmintics
  'Albendazole',
  'Fenbendazole',
  'Ivermectin',
  'Moxidectin',
  'Levamisole',
  'Praziquantel',
  'Closantel',
  'Oxyclozanide',
  'Niclosamide',
  'Doramectin',
  // Anti-inflammatory
  'Meloxicam',
  'Flunixin',
  'Ketoprofen',
  'Diclofenac',
  'Phenylbutazone',
  'Aspirin',
  // Antipyretics
  'Paracetamol',
  'Acetaminophen',
  // Anti-diarrheal
  'Metronidazole',
  'Tinidazole',
  'Sulfadimidine',
  'Sulfadiazine',
  'Trimethoprim-Sulfa',
  // Reproductive
  'Oxytocin',
  'Prostaglandin',
  'Progesterone',
  // Vitamins
  'Vitamin B Complex',
  'Vitamin D3',
  'Vitamin E',
  'Calcium',
  'Phosphorus',
  // Others
  'Atropine',
  'Adrenaline',
  'Dexamethasone',
  'Prednisolone',
  'Tylosin',
  'Lincomycin',
  'Spectinomycin',
];

export default function AIMedicineGuidanceScreen({ route }) {
  const navigation = useNavigation();
  const { user } = useAuth();
  const { animalId, medicineName } = route?.params || {};

  const [medicine, setMedicine] = useState(medicineName || '');
  const [selectedAnimal, setSelectedAnimal] = useState(null);
  const [loading, setLoading] = useState(false);
  const [medicineInfo, setMedicineInfo] = useState(null);
  const [language, setLanguage] = useState('hi');
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Filter medicines based on input
  const medicineSuggestions = useMemo(() => {
    if (!medicine.trim() || medicine.length < 1) {
      return [];
    }
    
    const searchTerm = medicine.toLowerCase().trim();
    const filtered = COMMON_MEDICINES.filter((med) =>
      med.toLowerCase().includes(searchTerm)
    );
    
    // Sort: exact matches first, then starts with, then contains
    return filtered.sort((a, b) => {
      const aLower = a.toLowerCase();
      const bLower = b.toLowerCase();
      
      if (aLower === searchTerm) return -1;
      if (bLower === searchTerm) return 1;
      if (aLower.startsWith(searchTerm)) return -1;
      if (bLower.startsWith(searchTerm)) return 1;
      return aLower.localeCompare(bLower);
    }).slice(0, 8); // Limit to 8 suggestions
  }, [medicine]);

  const handleMedicineChange = (text) => {
    setMedicine(text);
    setShowSuggestions(text.length > 0 && medicineSuggestions.length > 0);
    setMedicineInfo(null); // Clear previous results
  };

  const handleSelectSuggestion = (selectedMedicine) => {
    setMedicine(selectedMedicine);
    setShowSuggestions(false);
  };

  const handleCheck = async () => {
    if (!medicine.trim()) {
      Alert.alert('Required', 'Please enter medicine name');
      return;
    }

    try {
      setLoading(true);
      setMedicineInfo(null);

      const data = {
        medicineName: medicine.trim(),
        animalId: selectedAnimal?._id || animalId,
        language,
      };

      const response = await aiAPI.checkMedicine(data);

      if (response.data.success) {
        setMedicineInfo(response.data.data);
      } else {
        Alert.alert('Error', response.data.message || 'Failed to check medicine');
      }
    } catch (error) {
      console.error('Error checking medicine:', error);
      Alert.alert(
        'Error',
        error.response?.data?.message || 'Failed to check medicine. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const getSafetyColor = (safety) => {
    switch (safety?.toLowerCase()) {
      case 'yes':
        return '#10B981';
      case 'caution':
        return '#F59E0B';
      case 'no':
        return '#EF4444';
      default:
        return '#6B7280';
    }
  };

  const getMRLRiskColor = (risk) => {
    switch (risk?.toLowerCase()) {
      case 'low':
        return '#10B981';
      case 'medium':
        return '#F59E0B';
      case 'high':
        return '#EF4444';
      default:
        return '#6B7280';
    }
  };

  return (
    <View style={styles.container}>
      {/* Modern Gradient Header - Brand Green + Blue */}
      <LinearGradient
        colors={[Theme.colors.gradientStart, Theme.colors.gradientEnd]}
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
        <View style={styles.headerContent}>
          <Ionicons name="medical" size={rf(28)} color="#FFFFFF" />
          <Text style={styles.headerTitle}>Medicine Guidance</Text>
        </View>
        <View style={styles.backButton} />
      </LinearGradient>

      <ScrollView 
        style={styles.content} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Hero Banner */}
        <View style={styles.heroCard}>
          <LinearGradient
            colors={['#ECFDF5', '#D1FAE5']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroGradient}
          >
            <View style={styles.heroIconWrapper}>
              <Text style={styles.heroEmoji}>💊</Text>
            </View>
            <View style={styles.heroTextContainer}>
              <Text style={styles.heroTitle}>AI Medicine Guide</Text>
              <Text style={styles.heroSubtitle}>
                Check safety, withdrawal period and alternatives before giving any medicine.
              </Text>
            </View>
          </LinearGradient>
        </View>

        {/* Language Selector */}
        <View style={styles.languageCard}>
          <Text style={styles.languageLabel}>🌐 Select Language</Text>
          <View style={styles.languageButtons}>
            {[
              { code: 'hi', label: 'हिन्दी', emoji: '🇮🇳' },
              { code: 'en', label: 'English', emoji: '🇬🇧' },
              { code: 'mr', label: 'मराठी', emoji: '🇮🇳' },
              { code: 'gu', label: 'ગુજરાતી', emoji: '🇮🇳' },
            ].map((lang) => (
              <TouchableOpacity
                key={lang.code}
                style={[
                  styles.languageButton,
                  language === lang.code && styles.languageButtonActive,
                ]}
                onPress={() => setLanguage(lang.code)}
                activeOpacity={0.7}
              >
                <Text style={styles.languageEmoji}>{lang.emoji}</Text>
                <Text
                  style={[
                    styles.languageButtonText,
                    language === lang.code && styles.languageButtonTextActive,
                  ]}
                >
                  {lang.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Medicine Input Card */}
        <View style={styles.inputCard}>
          <View style={styles.inputHeader}>
            <Ionicons name="medical" size={rf(22)} color={Theme.colors.primaryGreen} />
            <Text style={styles.label}>Medicine Name *</Text>
          </View>
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.textInput}
              placeholder="e.g., Oxytetracycline, Penicillin..."
              placeholderTextColor="#9CA3AF"
              value={medicine}
              onChangeText={handleMedicineChange}
              onFocus={() => setShowSuggestions(medicine.length > 0 && medicineSuggestions.length > 0)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
              autoCapitalize="none"
            />
            {medicine.length > 0 && (
              <TouchableOpacity
                style={styles.clearButton}
                onPress={() => {
                  setMedicine('');
                  setShowSuggestions(false);
                  setMedicineInfo(null);
                }}
              >
                <Ionicons name="close-circle" size={rf(20)} color="#9CA3AF" />
              </TouchableOpacity>
            )}
          </View>
          
          {/* Medicine Suggestions Dropdown */}
          {showSuggestions && medicineSuggestions.length > 0 && (
            <View style={styles.suggestionsContainer}>
              {medicineSuggestions.map((item, index) => (
                <TouchableOpacity
                  key={`${item}-${index}`}
                  style={[
                    styles.suggestionItem,
                    index === medicineSuggestions.length - 1 && styles.suggestionItemLast,
                  ]}
                  onPress={() => handleSelectSuggestion(item)}
                  activeOpacity={0.7}
                >
                  <Ionicons name="medical" size={rf(18)} color="#F59E0B" />
                  <Text style={styles.suggestionText}>{item}</Text>
                  <Ionicons name="arrow-forward" size={rf(16)} color="#9CA3AF" />
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* Check Button */}
        <TouchableOpacity
          style={[styles.checkButton, loading && styles.checkButtonDisabled]}
          onPress={handleCheck}
          disabled={loading}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={
              loading
                ? ['#9CA3AF', '#6B7280']
                : [Theme.colors.primaryGreen, Theme.colors.techBlue]
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.checkButtonGradient}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="search" size={rf(22)} color="#FFFFFF" />
                <Text style={styles.checkButtonText}>Check Medicine</Text>
                <Ionicons name="arrow-forward" size={rf(20)} color="#FFFFFF" />
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>

        {/* Medicine Information */}
        {medicineInfo && (
          <View style={styles.resultsContainer}>
            <View style={styles.resultsHeader}>
              <LinearGradient
                colors={[Theme.colors.gradientStart, Theme.colors.gradientEnd]}
                style={styles.resultsHeaderGradient}
              >
                <Ionicons name="checkmark-circle" size={rf(24)} color="#FFFFFF" />
                <Text style={styles.resultsTitle}>Medicine Information</Text>
              </LinearGradient>
            </View>

            {/* Safety Status */}
            {medicineInfo.isSafe && (
              <View style={styles.safetyCard}>
                <View style={styles.safetyHeader}>
                  <View style={[styles.safetyIconContainer, { backgroundColor: getSafetyColor(medicineInfo.isSafe) + '20' }]}>
                    <Ionicons
                      name={
                        medicineInfo.isSafe.toLowerCase() === 'yes'
                          ? 'checkmark-circle'
                          : medicineInfo.isSafe.toLowerCase() === 'caution'
                          ? 'warning'
                          : 'close-circle'
                      }
                      size={rf(28)}
                      color={getSafetyColor(medicineInfo.isSafe)}
                    />
                  </View>
                  <View style={styles.safetyContent}>
                    <Text style={styles.safetyLabel}>Safety Status</Text>
                    <View
                      style={[
                        styles.safetyBadge,
                        { backgroundColor: getSafetyColor(medicineInfo.isSafe) },
                      ]}
                    >
                      <Text style={styles.safetyText}>
                        {medicineInfo.isSafe === 'Yes'
                          ? '✅ Safe'
                          : medicineInfo.isSafe === 'Caution'
                          ? '⚠️ Use with Caution'
                          : '❌ Not Safe'}
                      </Text>
                    </View>
                  </View>
                </View>
                {medicineInfo.safetyReason && (
                  <Text style={styles.safetyReason}>{medicineInfo.safetyReason}</Text>
                )}
              </View>
            )}

            {/* Withdrawal Period */}
            {(medicineInfo.withdrawalPeriodMeat || medicineInfo.withdrawalPeriodMilk) && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="time" size={rf(22)} color={Theme.colors.primaryGreen} />
                  <Text style={styles.sectionTitle}>Withdrawal Period</Text>
                </View>
                <View style={styles.withdrawalContainer}>
                  {medicineInfo.withdrawalPeriodMeat && (
                    <View style={styles.withdrawalCard}>
                      <LinearGradient
                        colors={['#FEF3C7', '#FDE68A']}
                        style={styles.withdrawalGradient}
                      >
                        <Ionicons name="restaurant" size={rf(28)} color="#F59E0B" />
                        <Text style={styles.withdrawalLabel}>Meat</Text>
                        <Text style={styles.withdrawalValue}>
                          {medicineInfo.withdrawalPeriodMeat} days
                        </Text>
                      </LinearGradient>
                    </View>
                  )}
                  {medicineInfo.withdrawalPeriodMilk && (
                    <View style={styles.withdrawalCard}>
                      <LinearGradient
                        colors={['#DBEAFE', '#BFDBFE']}
                        style={styles.withdrawalGradient}
                      >
                        <Ionicons name="water" size={rf(28)} color="#3B82F6" />
                        <Text style={styles.withdrawalLabel}>Milk</Text>
                        <Text style={styles.withdrawalValue}>
                          {medicineInfo.withdrawalPeriodMilk} days
                        </Text>
                      </LinearGradient>
                    </View>
                  )}
                </View>
              </View>
            )}

            {/* MRL Risk */}
            {medicineInfo.mrlRisk && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="shield" size={rf(22)} color={Theme.colors.primaryGreen} />
                  <Text style={styles.sectionTitle}>MRL Compliance Risk</Text>
                </View>
                <View
                  style={[
                    styles.mrlRiskBadge,
                    { backgroundColor: getMRLRiskColor(medicineInfo.mrlRisk) },
                  ]}
                >
                  <Text style={styles.mrlRiskText}>
                    {medicineInfo.mrlRisk.toUpperCase()}
                  </Text>
                </View>
                {medicineInfo.mrlDetails && (
                  <Text style={styles.mrlDetails}>{medicineInfo.mrlDetails}</Text>
                )}
              </View>
            )}

            {/* Alternatives */}
            {medicineInfo.alternatives && medicineInfo.alternatives.length > 0 && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="swap-horizontal" size={rf(22)} color={Theme.colors.primaryGreen} />
                  <Text style={styles.sectionTitle}>Alternative Medicines</Text>
                </View>
                {medicineInfo.alternatives.map((alt, index) => (
                  <View key={index} style={styles.alternativeItem}>
                    <View style={styles.alternativeIcon}>
                      <Ionicons name="medical" size={rf(18)} color={Theme.colors.primaryGreen} />
                    </View>
                    <Text style={styles.alternativeText}>{alt}</Text>
                  </View>
                ))}
              </View>
            )}

            {/* Warnings */}
            {medicineInfo.warnings && medicineInfo.warnings.length > 0 && (
              <View style={styles.warningCard}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="alert-circle" size={rf(22)} color="#EF4444" />
                  <Text style={styles.sectionTitle}>⚠️ Important Warnings</Text>
                </View>
                {medicineInfo.warnings.map((warning, index) => (
                  <View key={index} style={styles.warningItem}>
                    <View style={styles.warningIcon}>
                      <Ionicons name="alert" size={rf(18)} color="#EF4444" />
                    </View>
                    <Text style={styles.warningText}>{warning}</Text>
                  </View>
                ))}
              </View>
            )}

            {/* Safe Sale Date */}
            {medicineInfo.safeSaleDate && (
              <View style={styles.safeSaleCard}>
                <LinearGradient
                  colors={['#D1FAE5', '#A7F3D0']}
                  style={styles.safeSaleGradient}
                >
                  <Ionicons name="calendar" size={rf(24)} color="#10B981" />
                  <View style={styles.safeSaleContent}>
                    <Text style={styles.safeSaleLabel}>Safe Sale Date</Text>
                    <Text style={styles.safeSaleText}>{medicineInfo.safeSaleDate}</Text>
                  </View>
                </LinearGradient>
              </View>
            )}

            {/* Summary */}
            {medicineInfo.summary && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="document-text" size={rf(22)} color={Theme.colors.primaryGreen} />
                  <Text style={styles.sectionTitle}>Summary</Text>
                </View>
                <Text style={styles.summaryText}>{medicineInfo.summary}</Text>
              </View>
            )}

            {/* Disclaimer */}
            <View style={styles.disclaimerCard}>
              <Ionicons name="information-circle" size={rf(18)} color="#6B7280" />
              <Text style={styles.disclaimerText}>
                This is AI-generated guidance. Always consult a qualified veterinarian before using any medicine. Do not self-prescribe.
              </Text>
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    paddingTop: hp(5),
    paddingBottom: hp(2.5),
    paddingHorizontal: wp(4),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  backButton: {
    width: rf(40),
    height: rf(40),
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: rf(20),
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
  },
  headerTitle: {
    fontSize: rf(22),
    fontWeight: 'bold',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: wp(4),
    paddingBottom: hp(4),
  },
  heroCard: {
    marginBottom: hp(2),
    borderRadius: rf(20),
    overflow: 'hidden',
    ...Theme.shadows.md,
  },
  heroGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: hp(2),
    paddingHorizontal: wp(4),
  },
  heroIconWrapper: {
    width: wp(14),
    height: wp(14),
    borderRadius: wp(7),
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: wp(3),
  },
  heroEmoji: {
    fontSize: rf(26),
  },
  heroTextContainer: {
    flex: 1,
  },
  heroTitle: {
    fontSize: rf(18),
    fontWeight: '800',
    color: Theme.colors.textPrimary,
    marginBottom: hp(0.5),
  },
  heroSubtitle: {
    fontSize: rf(13),
    color: Theme.colors.textSecondary,
    lineHeight: rf(18),
  },
  languageCard: {
    backgroundColor: '#FFFFFF',
    padding: wp(4),
    borderRadius: rf(16),
    marginBottom: hp(2),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  languageLabel: {
    fontSize: rf(15),
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: hp(1.5),
  },
  languageButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: wp(2),
  },
  languageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.2),
    borderRadius: rf(20),
    backgroundColor: '#F3F4F6',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    gap: wp(1.5),
  },
  languageButtonActive: {
    backgroundColor: '#F59E0B',
    borderColor: '#F59E0B',
  },
  languageEmoji: {
    fontSize: rf(16),
  },
  languageButtonText: {
    fontSize: rf(13),
    color: '#6B7280',
    fontWeight: '600',
  },
  languageButtonTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  inputCard: {
    backgroundColor: '#FFFFFF',
    padding: wp(4),
    borderRadius: rf(16),
    marginBottom: hp(2),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    position: 'relative',
    zIndex: 1,
  },
  inputHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
    marginBottom: hp(1.5),
  },
  label: {
    fontSize: rf(15),
    fontWeight: '700',
    color: '#1F2937',
  },
  inputContainer: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
  },
  textInput: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    borderRadius: rf(12),
    padding: wp(4),
    paddingRight: wp(12),
    fontSize: rf(14),
    color: '#1F2937',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  clearButton: {
    position: 'absolute',
    right: wp(2),
    padding: wp(1),
  },
  suggestionsContainer: {
    marginTop: hp(1),
    maxHeight: hp(30),
    borderRadius: rf(12),
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 5,
    zIndex: 10,
    overflow: 'hidden',
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: wp(4),
    paddingVertical: hp(1.5),
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    gap: wp(3),
  },
  suggestionItemLast: {
    borderBottomWidth: 0,
  },
  suggestionText: {
    flex: 1,
    fontSize: rf(14),
    color: '#1F2937',
    fontWeight: '500',
  },
  checkButton: {
    borderRadius: rf(16),
    marginBottom: hp(2),
    overflow: 'hidden',
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  checkButtonDisabled: {
    opacity: 0.7,
  },
  checkButtonGradient: {
    paddingVertical: hp(2.5),
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: wp(2),
  },
  checkButtonText: {
    fontSize: rf(17),
    fontWeight: 'bold',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  resultsContainer: {
    marginTop: hp(1),
  },
  resultsHeader: {
    borderRadius: rf(16),
    overflow: 'hidden',
    marginBottom: hp(2),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  resultsHeaderGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: wp(4),
    gap: wp(2),
  },
  resultsTitle: {
    fontSize: rf(20),
    fontWeight: 'bold',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  safetyCard: {
    backgroundColor: '#FFFFFF',
    padding: wp(4),
    borderRadius: rf(16),
    marginBottom: hp(2),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  safetyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(3),
    marginBottom: hp(1),
  },
  safetyIconContainer: {
    width: rf(56),
    height: rf(56),
    borderRadius: rf(28),
    justifyContent: 'center',
    alignItems: 'center',
  },
  safetyContent: {
    flex: 1,
  },
  safetyLabel: {
    fontSize: rf(13),
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: hp(0.5),
  },
  safetyBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: wp(4),
    paddingVertical: hp(0.8),
    borderRadius: rf(20),
  },
  safetyText: {
    fontSize: rf(13),
    fontWeight: 'bold',
    color: '#FFFFFF',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  safetyReason: {
    fontSize: rf(14),
    color: '#374151',
    lineHeight: rf(20),
    marginTop: hp(1),
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    padding: wp(4),
    borderRadius: rf(16),
    marginBottom: hp(2),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
    marginBottom: hp(2),
  },
  sectionTitle: {
    fontSize: rf(17),
    fontWeight: 'bold',
    color: '#1F2937',
    letterSpacing: 0.3,
  },
  withdrawalContainer: {
    flexDirection: 'row',
    gap: wp(3),
  },
  withdrawalCard: {
    flex: 1,
    borderRadius: rf(12),
    overflow: 'hidden',
  },
  withdrawalGradient: {
    alignItems: 'center',
    padding: wp(4),
  },
  withdrawalLabel: {
    fontSize: rf(13),
    color: '#6B7280',
    marginTop: hp(0.5),
    fontWeight: '600',
  },
  withdrawalValue: {
    fontSize: rf(18),
    fontWeight: 'bold',
    color: '#1F2937',
    marginTop: hp(0.5),
  },
  mrlRiskBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: wp(5),
    paddingVertical: hp(1),
    borderRadius: rf(20),
    marginBottom: hp(1),
  },
  mrlRiskText: {
    fontSize: rf(13),
    fontWeight: 'bold',
    color: '#FFFFFF',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  mrlDetails: {
    fontSize: rf(14),
    color: '#374151',
    lineHeight: rf(20),
  },
  alternativeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
    marginBottom: hp(1.5),
    padding: wp(3),
    backgroundColor: '#FEF3C7',
    borderRadius: rf(12),
  },
  alternativeIcon: {
    width: rf(32),
    height: rf(32),
    borderRadius: rf(16),
    backgroundColor: '#F59E0B',
    justifyContent: 'center',
    alignItems: 'center',
  },
  alternativeText: {
    flex: 1,
    fontSize: rf(14),
    color: '#1F2937',
    fontWeight: '500',
  },
  warningCard: {
    backgroundColor: '#FEF2F2',
    padding: wp(4),
    borderRadius: rf(16),
    marginBottom: hp(2),
    borderLeftWidth: 4,
    borderLeftColor: '#EF4444',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  warningItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: wp(2),
    marginBottom: hp(1.5),
  },
  warningIcon: {
    marginTop: rf(2),
  },
  warningText: {
    flex: 1,
    fontSize: rf(14),
    color: '#DC2626',
    lineHeight: rf(20),
    fontWeight: '500',
  },
  safeSaleCard: {
    borderRadius: rf(16),
    overflow: 'hidden',
    marginBottom: hp(2),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  safeSaleGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: wp(4),
    gap: wp(3),
  },
  safeSaleContent: {
    flex: 1,
  },
  safeSaleLabel: {
    fontSize: rf(13),
    fontWeight: '600',
    color: '#059669',
    marginBottom: hp(0.5),
  },
  safeSaleText: {
    fontSize: rf(15),
    color: '#047857',
    fontWeight: '600',
  },
  summaryText: {
    fontSize: rf(14),
    color: '#374151',
    lineHeight: rf(22),
  },
  disclaimerCard: {
    backgroundColor: '#F3F4F6',
    padding: wp(4),
    borderRadius: rf(16),
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: wp(2),
    marginTop: hp(1),
  },
  disclaimerText: {
    flex: 1,
    fontSize: rf(12),
    color: '#6B7280',
    lineHeight: rf(18),
    fontStyle: 'italic',
  },
});
