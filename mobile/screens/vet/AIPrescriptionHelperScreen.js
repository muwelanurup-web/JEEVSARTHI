import React, { useState } from 'react';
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

export default function AIPrescriptionHelperScreen({ route }) {
  const navigation = useNavigation();
  const { animalId } = route?.params || {};

  const [symptoms, setSymptoms] = useState('');
  const [selectedAnimal, setSelectedAnimal] = useState(null);
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState(null);

  const handleAnalyze = async () => {
    if (!symptoms.trim()) {
      Alert.alert('Required', 'Please enter symptoms');
      return;
    }

    try {
      setLoading(true);
      setSuggestions(null);

      const data = {
        symptoms: symptoms.trim(),
        animalId: selectedAnimal?._id || animalId,
      };

      const response = await aiAPI.suggestPrescription(data);

      if (response.data.success) {
        setSuggestions(response.data.data);
      } else {
        Alert.alert('Error', response.data.message || 'Failed to get prescription suggestions');
      }
    } catch (error) {
      console.error('Error getting prescription suggestions:', error);
      Alert.alert(
        'Error',
        error.response?.data?.message || 'Failed to get suggestions. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const getConfidenceColor = (confidence) => {
    if (confidence >= 70) return '#28A745';
    if (confidence >= 40) return '#FFC107';
    return '#FF9800';
  };

  const getMRLRiskColor = (risk) => {
    switch (risk?.toLowerCase()) {
      case 'low':
        return '#28A745';
      case 'medium':
        return '#FFC107';
      case 'high':
        return '#DC3545';
      default:
        return '#6C757D';
    }
  };

  return (
    <View style={styles.container}>
      {/* Modern Gradient Header */}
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
            <Ionicons name="sparkles" size={rf(28)} color="#FFFFFF" />
          <Text style={styles.headerTitle}>AI Prescription Helper</Text>
        </View>
        <View style={styles.backButton} />
      </LinearGradient>

      <ScrollView 
        style={styles.content} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Animal Info (if selected) */}
        {selectedAnimal && (
          <View style={styles.animalInfoCard}>
            <LinearGradient
              colors={['#ECFDF3', '#D1FAE5']}
              style={styles.animalInfoGradient}
            >
              <Ionicons name="paw" size={rf(24)} color={Theme.colors.primaryGreen} />
              <Text style={styles.animalInfoText}>
                Animal: {selectedAnimal.animalName || 'Selected Animal'}
              </Text>
            </LinearGradient>
          </View>
        )}

        {/* Symptoms Input Card */}
        <View style={styles.inputCard}>
          <View style={styles.inputHeader}>
            <Ionicons name="document-text" size={rf(22)} color={Theme.colors.primaryGreen} />
            <Text style={styles.label}>Enter Symptoms *</Text>
          </View>
          <TextInput
            style={styles.textInput}
            placeholder="e.g., High fever, loss of appetite, nasal discharge, coughing..."
            placeholderTextColor="#9CA3AF"
            multiline
            numberOfLines={6}
            value={symptoms}
            onChangeText={setSymptoms}
            textAlignVertical="top"
          />
        </View>

        {/* Analyze Button - Modern Gradient */}
        <TouchableOpacity
          style={[styles.analyzeButton, loading && styles.analyzeButtonDisabled]}
          onPress={handleAnalyze}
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
            style={styles.analyzeButtonGradient}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="sparkles" size={rf(22)} color="#FFFFFF" />
                <Text style={styles.analyzeButtonText}>Get Prescription Suggestions</Text>
                <Ionicons name="arrow-forward" size={rf(20)} color="#FFFFFF" />
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>

        {/* Suggestions Results */}
        {suggestions && (
          <View style={styles.resultsContainer}>
            <Text style={styles.resultsTitle}>AI Prescription Suggestions</Text>

            {/* Probable Diagnosis */}
            {suggestions.probableDiagnosis &&
              suggestions.probableDiagnosis.length > 0 && (
                <View style={styles.sectionCard}>
                  <Text style={styles.sectionTitle}>Probable Diagnosis</Text>
                  {suggestions.probableDiagnosis.map((diagnosis, index) => (
                    <View key={index} style={styles.diagnosisItem}>
                      <View style={styles.diagnosisHeader}>
                        <Text style={styles.diagnosisName}>{diagnosis.condition}</Text>
                        {diagnosis.confidence && (
                          <View
                            style={[
                              styles.confidenceBadge,
                              { backgroundColor: getConfidenceColor(diagnosis.confidence) },
                            ]}
                          >
                            <Text style={styles.confidenceText}>
                              {diagnosis.confidence}%
                            </Text>
                          </View>
                        )}
                      </View>
                      {diagnosis.description && (
                        <Text style={styles.diagnosisDescription}>
                          {diagnosis.description}
                        </Text>
                      )}
                    </View>
                  ))}
                </View>
              )}

            {/* Recommended Medicines */}
            {suggestions.recommendedMedicines &&
              suggestions.recommendedMedicines.length > 0 && (
                <View style={styles.sectionCard}>
                  <Text style={styles.sectionTitle}>Recommended Medicines</Text>
                  {suggestions.recommendedMedicines.map((medicine, index) => (
                    <View key={index} style={styles.medicineCard}>
                      <View style={styles.medicineHeader}>
                        <Ionicons
                          name="medical"
                          size={rf(20)}
                          color={Theme.colors.primaryGreen}
                        />
                        <Text style={styles.medicineName}>{medicine.drugName}</Text>
                      </View>

                      <View style={styles.medicineDetails}>
                        {medicine.dosage && (
                          <View style={styles.detailRow}>
                            <Text style={styles.detailLabel}>Dosage:</Text>
                            <Text style={styles.detailValue}>{medicine.dosage}</Text>
                          </View>
                        )}
                        {medicine.frequency && (
                          <View style={styles.detailRow}>
                            <Text style={styles.detailLabel}>Frequency:</Text>
                            <Text style={styles.detailValue}>{medicine.frequency}</Text>
                          </View>
                        )}
                        {medicine.duration && (
                          <View style={styles.detailRow}>
                            <Text style={styles.detailLabel}>Duration:</Text>
                            <Text style={styles.detailValue}>{medicine.duration}</Text>
                          </View>
                        )}
                      </View>

                      {/* Withdrawal Period */}
                      {(medicine.withdrawalPeriodMeat ||
                        medicine.withdrawalPeriodMilk) && (
                        <View style={styles.withdrawalSection}>
                          <Text style={styles.withdrawalTitle}>Withdrawal Period:</Text>
                          <View style={styles.withdrawalRow}>
                            {medicine.withdrawalPeriodMeat && (
                              <View style={styles.withdrawalItem}>
                                <Text style={styles.withdrawalLabel}>Meat</Text>
                                <Text style={styles.withdrawalValue}>
                                  {medicine.withdrawalPeriodMeat} days
                                </Text>
                              </View>
                            )}
                            {medicine.withdrawalPeriodMilk && (
                              <View style={styles.withdrawalItem}>
                                <Text style={styles.withdrawalLabel}>Milk</Text>
                                <Text style={styles.withdrawalValue}>
                                  {medicine.withdrawalPeriodMilk} days
                                </Text>
                              </View>
                            )}
                          </View>
                        </View>
                      )}

                      {/* MRL Risk */}
                      {medicine.mrlRisk && (
                        <View style={styles.mrlSection}>
                          <Text style={styles.mrlLabel}>MRL Risk:</Text>
                          <View
                            style={[
                              styles.mrlBadge,
                              { backgroundColor: getMRLRiskColor(medicine.mrlRisk) },
                            ]}
                          >
                            <Text style={styles.mrlText}>
                              {medicine.mrlRisk.toUpperCase()}
                            </Text>
                          </View>
                        </View>
                      )}

                      {/* AMR Compliance */}
                      {medicine.amrCompliance && (
                        <View style={styles.amrSection}>
                          <Ionicons
                            name={
                              medicine.amrCompliance.toLowerCase() === 'yes'
                                ? 'checkmark-circle'
                                : 'close-circle'
                            }
                            size={rf(16)}
                            color={
                              medicine.amrCompliance.toLowerCase() === 'yes'
                                ? '#28A745'
                                : '#DC3545'
                            }
                          />
                          <Text style={styles.amrText}>
                            AMR Guidelines: {medicine.amrCompliance}
                          </Text>
                        </View>
                      )}

                      {/* Alternatives */}
                      {medicine.alternatives && medicine.alternatives.length > 0 && (
                        <View style={styles.alternativesSection}>
                          <Text style={styles.alternativesLabel}>Alternatives:</Text>
                          {medicine.alternatives.map((alt, altIndex) => (
                            <Text key={altIndex} style={styles.alternativeText}>
                              • {alt}
                            </Text>
                          ))}
                        </View>
                      )}
                    </View>
                  ))}
                </View>
              )}

            {/* Drug Interactions */}
            {suggestions.drugInteractions &&
              suggestions.drugInteractions.length > 0 && (
                <View style={[styles.sectionCard, styles.interactionsCard]}>
                  <Text style={styles.sectionTitle}>⚠️ Drug Interactions</Text>
                  {suggestions.drugInteractions.map((interaction, index) => (
                    <View key={index} style={styles.interactionItem}>
                      <Ionicons name="warning" size={rf(16)} color="#FF9800" />
                      <Text style={styles.interactionText}>{interaction}</Text>
                    </View>
                  ))}
                </View>
              )}

            {/* AMR Guidelines */}
            {suggestions.amrGuidelines && (
              <View style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>AMR Guidelines Compliance</Text>
                <Text style={styles.amrGuidelinesText}>
                  {suggestions.amrGuidelines}
                </Text>
              </View>
            )}

            {/* Summary */}
            {suggestions.summary && (
              <View style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>Summary</Text>
                <Text style={styles.summaryText}>{suggestions.summary}</Text>
              </View>
            )}

            {/* Disclaimer */}
            <View style={styles.disclaimerCard}>
              <Ionicons name="information-circle" size={rf(16)} color="#6C757D" />
              <Text style={styles.disclaimerText}>
                These are AI-generated suggestions for professional reference only.
                Final prescription decisions should be based on clinical examination
                and professional judgment.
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
    backgroundColor: Theme.colors.backgroundLight,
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
  animalInfoCard: {
    borderRadius: rf(16),
    overflow: 'hidden',
    marginBottom: hp(2),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  animalInfoGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: wp(4),
    gap: wp(2),
  },
  animalInfoText: {
    fontSize: rf(14),
    color: Theme.colors.textPrimary,
    fontWeight: '600',
    flex: 1,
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
  textInput: {
    backgroundColor: '#F9FAFB',
    borderRadius: rf(12),
    padding: wp(4),
    fontSize: rf(14),
    color: '#1F2937',
    minHeight: hp(15),
    textAlignVertical: 'top',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  analyzeButton: {
    borderRadius: rf(16),
    marginBottom: hp(2),
    overflow: 'hidden',
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  analyzeButtonDisabled: {
    opacity: 0.7,
  },
  analyzeButtonGradient: {
    paddingVertical: hp(2.5),
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: wp(2),
  },
  analyzeButtonText: {
    fontSize: rf(17),
    fontWeight: 'bold',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  resultsContainer: {
    marginTop: hp(1),
  },
  resultsTitle: {
    fontSize: rf(20),
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: hp(2),
    letterSpacing: 0.5,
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
  sectionTitle: {
    fontSize: rf(17),
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: hp(2),
    letterSpacing: 0.3,
  },
  diagnosisItem: {
    marginBottom: hp(2),
    paddingBottom: hp(2),
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  diagnosisHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: hp(0.5),
  },
  diagnosisName: {
    fontSize: rf(16),
    fontWeight: '700',
    color: '#1F2937',
    flex: 1,
  },
  confidenceBadge: {
    paddingHorizontal: wp(4),
    paddingVertical: hp(0.5),
    borderRadius: rf(20),
  },
  confidenceText: {
    fontSize: rf(12),
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  diagnosisDescription: {
    fontSize: rf(14),
    color: '#374151',
    lineHeight: rf(20),
    marginTop: hp(0.5),
  },
  medicineCard: {
    backgroundColor: '#F9FAFB',
    padding: wp(4),
    borderRadius: rf(12),
    marginBottom: hp(2),
    borderLeftWidth: 4,
    borderLeftColor: '#8B5CF6',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  medicineHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
    marginBottom: hp(1),
  },
  medicineName: {
    fontSize: rf(16),
    fontWeight: 'bold',
    color: '#333',
  },
  medicineDetails: {
    marginBottom: hp(1),
  },
  detailRow: {
    flexDirection: 'row',
    marginBottom: hp(0.5),
  },
  detailLabel: {
    fontSize: rf(13),
    color: '#666',
    width: wp(25),
  },
  detailValue: {
    fontSize: rf(13),
    color: '#333',
    fontWeight: '500',
    flex: 1,
  },
  withdrawalSection: {
    marginTop: hp(1),
    marginBottom: hp(1),
  },
  withdrawalTitle: {
    fontSize: rf(13),
    fontWeight: '600',
    color: '#333',
    marginBottom: hp(0.5),
  },
  withdrawalRow: {
    flexDirection: 'row',
    gap: wp(4),
  },
  withdrawalItem: {
    flex: 1,
    backgroundColor: '#E3F2FD',
    padding: wp(2),
    borderRadius: rf(6),
    alignItems: 'center',
  },
  withdrawalLabel: {
    fontSize: rf(11),
    color: '#666',
  },
  withdrawalValue: {
    fontSize: rf(14),
    fontWeight: 'bold',
    color: Theme.colors.primary,
  },
  mrlSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
    marginTop: hp(0.5),
  },
  mrlLabel: {
    fontSize: rf(13),
    color: '#666',
  },
  mrlBadge: {
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.3),
    borderRadius: rf(12),
  },
  mrlText: {
    fontSize: rf(11),
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  amrSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
    marginTop: hp(0.5),
  },
  amrText: {
    fontSize: rf(12),
    color: '#666',
  },
  alternativesSection: {
    marginTop: hp(1),
    paddingTop: hp(1),
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  alternativesLabel: {
    fontSize: rf(13),
    fontWeight: '600',
    color: '#333',
    marginBottom: hp(0.5),
  },
  alternativeText: {
    fontSize: rf(12),
    color: '#666',
    marginLeft: wp(2),
  },
  interactionsCard: {
    backgroundColor: '#FFF3E0',
    borderLeftWidth: 4,
    borderLeftColor: '#FF9800',
  },
  interactionItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: wp(2),
    marginBottom: hp(1),
  },
  interactionText: {
    flex: 1,
    fontSize: rf(13),
    color: '#FF9800',
    lineHeight: rf(20),
  },
  amrGuidelinesText: {
    fontSize: rf(13),
    color: '#666',
    lineHeight: rf(20),
  },
  summaryText: {
    fontSize: rf(14),
    color: '#666',
    lineHeight: rf(22),
  },
  disclaimerCard: {
    backgroundColor: '#F5F5F5',
    padding: wp(4),
    borderRadius: rf(12),
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: wp(2),
    marginTop: hp(1),
  },
  disclaimerText: {
    flex: 1,
    fontSize: rf(12),
    color: '#666',
    lineHeight: rf(18),
    fontStyle: 'italic',
  },
});

