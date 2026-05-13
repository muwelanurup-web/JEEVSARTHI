import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useNavigation } from '@react-navigation/native';
import { aiAPI, animalAPI } from '../../config/api';
import { wp, hp, rf } from '../../utils/responsive';
import { Theme } from '../../constants/Theme';
import { useAuth } from '../../context/AuthContext';

export default function AISymptomCheckerScreen({ route }) {
  const navigation = useNavigation();
  const { user } = useAuth();
  const { animalId } = route?.params || {};

  const [symptoms, setSymptoms] = useState('');
  const [selectedAnimal, setSelectedAnimal] = useState(null);
  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [language, setLanguage] = useState('hi');

  React.useEffect(() => {
    if (animalId) {
      loadAnimalData();
    }
  }, [animalId]);

  const loadAnimalData = async () => {
    try {
      setSelectedAnimal({ _id: animalId });
    } catch (error) {
      console.error('Error loading animal data:', error);
    }
  };

  const pickImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'We need camera roll permissions to select images.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setImage(result.assets[0]);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const takePhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'We need camera permissions to take photos.');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setImage(result.assets[0]);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to take photo');
    }
  };

  const showImageOptions = () => {
    Alert.alert(
      'Select Image',
      'Choose an option',
      [
        { text: 'Camera', onPress: takePhoto },
        { text: 'Gallery', onPress: pickImage },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const handleAnalyze = async () => {
    if (!symptoms.trim()) {
      Alert.alert('Required', 'Please enter symptoms');
      return;
    }

    try {
      setLoading(true);
      setAnalysis(null);

      const data = {
        symptoms: symptoms.trim(),
        animalId: selectedAnimal?._id || animalId,
        language,
      };

      let response;
      if (image) {
        response = await aiAPI.analyzeSymptoms(data, image);
      } else {
        response = await aiAPI.analyzeSymptoms(data);
      }

      if (response.data.success) {
        setAnalysis(response.data.data);
      } else {
        Alert.alert('Error', response.data.message || 'Failed to analyze symptoms');
      }
    } catch (error) {
      console.error('Error analyzing symptoms:', error);
      Alert.alert(
        'Error',
        error.response?.data?.message || 'Failed to analyze symptoms. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const getSeverityColor = (severity) => {
    switch (severity?.toLowerCase()) {
      case 'low':
        return '#10B981';
      case 'medium':
        return '#F59E0B';
      case 'high':
        return '#EF4444';
      case 'critical':
        return '#DC2626';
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
          <Text style={styles.headerTitle}>AI Symptom Checker</Text>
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
            colors={['#ECFDF3', '#D1FAE5']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroGradient}
          >
            <View style={styles.heroIconWrapper}>
              <Text style={styles.heroEmoji}>🐄</Text>
            </View>
            <View style={styles.heroTextContainer}>
              <Text style={styles.heroTitle}>AI Symptom Check</Text>
              <Text style={styles.heroSubtitle}>
                Smart guidance for your animals, designed for farmers. Always cross-check with your vet.
              </Text>
            </View>
          </LinearGradient>
        </View>

        {/* Language Selector - Modern Card */}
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

        {/* Animal Info Card */}
        {selectedAnimal && (
          <View style={styles.animalInfoCard}>
            <LinearGradient
              colors={['#E0F2FE', '#BAE6FD']}
              style={styles.animalInfoGradient}
            >
              <Ionicons name="paw" size={rf(24)} color="#0284C7" />
              <Text style={styles.animalInfoText}>
                Analyzing for: {selectedAnimal.animalName || 'Selected Animal'}
              </Text>
            </LinearGradient>
          </View>
        )}

        {/* Symptoms Input - Modern Card */}
        <View style={styles.inputCard}>
          <View style={styles.inputHeader}>
            <Ionicons name="document-text" size={rf(20)} color={Theme.colors.primaryGreen} />
            <Text style={styles.label}>Describe Symptoms *</Text>
          </View>
          <TextInput
            style={styles.textInput}
            placeholder="e.g., Animal has fever, not eating, low milk production..."
            placeholderTextColor="#9CA3AF"
            multiline
            numberOfLines={6}
            value={symptoms}
            onChangeText={setSymptoms}
            textAlignVertical="top"
          />
        </View>

        {/* Image Section - Modern Card */}
        <View style={styles.imageCard}>
          <View style={styles.inputHeader}>
            <Ionicons name="camera" size={rf(20)} color={Theme.colors.primaryGreen} />
            <Text style={styles.label}>Add Photo (Optional)</Text>
          </View>
          <TouchableOpacity
            style={styles.imageButton}
            onPress={showImageOptions}
            activeOpacity={0.7}
          >
            {image ? (
              <View style={styles.imagePreview}>
                <Image source={{ uri: image.uri }} style={styles.previewImage} />
                <TouchableOpacity
                  style={styles.removeImageButton}
                  onPress={() => setImage(null)}
                >
                  <LinearGradient
                    colors={['#EF4444', '#DC2626']}
                    style={styles.removeButtonGradient}
                  >
                    <Ionicons name="close" size={rf(18)} color="#FFFFFF" />
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            ) : (
              <LinearGradient
                colors={['#ECFDF3', '#D1FAE5']}
                style={styles.imagePlaceholder}
              >
                <Ionicons name="camera-outline" size={rf(48)} color={Theme.colors.primaryGreen} />
                <Text style={styles.imagePlaceholderText}>Tap to add photo</Text>
                <Text style={styles.imagePlaceholderSubtext}>Camera or Gallery</Text>
              </LinearGradient>
            )}
          </TouchableOpacity>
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
                <Text style={styles.analyzeButtonText}>Analyze Symptoms</Text>
                <Ionicons name="arrow-forward" size={rf(20)} color="#FFFFFF" />
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>

        {/* Analysis Results */}
        {analysis && (
          <View style={styles.resultsContainer}>
            <View style={styles.resultsHeader}>
              <LinearGradient
                colors={[Theme.colors.gradientStart, Theme.colors.gradientEnd]}
                style={styles.resultsHeaderGradient}
              >
                <Ionicons name="checkmark-circle" size={rf(24)} color="#FFFFFF" />
                <Text style={styles.resultsTitle}>Analysis Results</Text>
              </LinearGradient>
            </View>

            {/* Severity Card */}
            {analysis.severity && (
              <View style={styles.severityCard}>
                <View style={styles.severityHeader}>
                  <View style={[styles.severityIconContainer, { backgroundColor: getSeverityColor(analysis.severity) + '20' }]}>
                    <Ionicons
                      name="alert-circle"
                      size={rf(24)}
                      color={getSeverityColor(analysis.severity)}
                    />
                  </View>
                  <View style={styles.severityContent}>
                    <Text style={styles.severityLabel}>Severity Level</Text>
                    <View
                      style={[
                        styles.severityBadge,
                        { backgroundColor: getSeverityColor(analysis.severity) },
                      ]}
                    >
                      <Text style={styles.severityText}>{analysis.severity.toUpperCase()}</Text>
                    </View>
                  </View>
                </View>
              </View>
            )}

            {/* Possible Diseases */}
            {analysis.possibleDiseases && analysis.possibleDiseases.length > 0 && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="medical" size={rf(22)} color={Theme.colors.primaryGreen} />
                  <Text style={styles.sectionTitle}>Possible Diseases</Text>
                </View>
                {analysis.possibleDiseases.map((disease, index) => (
                  <View key={index} style={styles.diseaseItem}>
                    <View style={styles.diseaseHeader}>
                      <View style={styles.diseaseNumber}>
                        <Text style={styles.diseaseNumberText}>{index + 1}</Text>
                      </View>
                      <View style={styles.diseaseContent}>
                        <Text style={styles.diseaseName}>{disease.name}</Text>
                        {disease.likelihood && (
                          <View style={styles.likelihoodContainer}>
                            <View style={styles.likelihoodBar}>
                              <View
                                style={[
                                  styles.likelihoodFill,
                                  {
                                    width: `${disease.likelihood}%`,
                                    backgroundColor: disease.likelihood >= 70 ? '#10B981' : disease.likelihood >= 40 ? '#F59E0B' : '#EF4444',
                                  },
                                ]}
                              />
                            </View>
                            <Text style={styles.likelihoodText}>{disease.likelihood}%</Text>
                          </View>
                        )}
                      </View>
                    </View>
                    {disease.description && (
                      <Text style={styles.diseaseDescription}>{disease.description}</Text>
                    )}
                  </View>
                ))}
              </View>
            )}

            {/* First Aid Steps */}
            {analysis.firstAidSteps && analysis.firstAidSteps.length > 0 && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="bandage" size={rf(22)} color={Theme.colors.primaryGreen} />
                  <Text style={styles.sectionTitle}>Immediate First Aid</Text>
                </View>
                {analysis.firstAidSteps.map((step, index) => (
                  <View key={index} style={styles.stepItem}>
                    <LinearGradient
                      colors={['#667EEA', '#764BA2']}
                      style={styles.stepNumber}
                    >
                      <Text style={styles.stepNumberText}>{index + 1}</Text>
                    </LinearGradient>
                    <Text style={styles.stepText}>{step}</Text>
                  </View>
                ))}
              </View>
            )}

            {/* When to Call Vet */}
            {analysis.whenToCallVet && (
              <View style={styles.vetTimingCard}>
                <LinearGradient
                  colors={['#E0F2FE', '#BAE6FD']}
                  style={styles.vetTimingGradient}
                >
                  <Ionicons name="time" size={rf(24)} color="#0284C7" />
                  <View style={styles.vetTimingContent}>
                    <Text style={styles.vetTimingLabel}>When to Call Veterinarian</Text>
                    <Text style={styles.vetTimingText}>{analysis.whenToCallVet}</Text>
                  </View>
                </LinearGradient>
              </View>
            )}

            {/* Red Flags */}
            {analysis.redFlags && analysis.redFlags.length > 0 && (
              <View style={styles.redFlagsCard}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="warning" size={rf(22)} color="#EF4444" />
                  <Text style={styles.sectionTitle}>⚠️ Emergency Signs</Text>
                </View>
                {analysis.redFlags.map((flag, index) => (
                  <View key={index} style={styles.redFlagItem}>
                    <View style={styles.redFlagIcon}>
                      <Ionicons name="alert-circle" size={rf(18)} color="#EF4444" />
                    </View>
                    <Text style={styles.redFlagText}>{flag}</Text>
                  </View>
                ))}
              </View>
            )}

            {/* Withdrawal Warning */}
            {analysis.withdrawalWarning && (
              <View style={styles.warningCard}>
                <LinearGradient
                  colors={['#FEF3C7', '#FDE68A']}
                  style={styles.warningGradient}
                >
                  <Ionicons name="information-circle" size={rf(24)} color="#F59E0B" />
                  <Text style={styles.warningText}>{analysis.withdrawalWarning}</Text>
                </LinearGradient>
              </View>
            )}

            {/* Summary */}
            {analysis.summary && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="document-text" size={rf(22)} color={Theme.colors.primaryGreen} />
                  <Text style={styles.sectionTitle}>Summary</Text>
                </View>
                <Text style={styles.summaryText}>{analysis.summary}</Text>
              </View>
            )}

            {/* Disclaimer */}
            <View style={styles.disclaimerCard}>
              <Ionicons name="information-circle" size={rf(18)} color="#6B7280" />
              <Text style={styles.disclaimerText}>
                This is AI-generated guidance. Always consult a qualified veterinarian for proper diagnosis and treatment.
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
    backgroundColor: 'rgba(22, 163, 74, 0.12)',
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
    backgroundColor: '#667EEA',
    borderColor: '#667EEA',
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
  animalInfoCard: {
    marginBottom: hp(2),
    borderRadius: rf(16),
    overflow: 'hidden',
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
    color: '#0284C7',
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
    fontFamily: 'System',
  },
  imageCard: {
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
  imageButton: {
    width: '100%',
    height: hp(20),
    borderRadius: rf(12),
    overflow: 'hidden',
  },
  imagePlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderStyle: 'dashed',
    borderRadius: rf(12),
  },
  imagePlaceholderText: {
    marginTop: hp(1),
    fontSize: rf(14),
    color: '#667EEA',
    fontWeight: '600',
  },
  imagePlaceholderSubtext: {
    fontSize: rf(12),
    color: '#9CA3AF',
    marginTop: hp(0.5),
  },
  imagePreview: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  previewImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  removeImageButton: {
    position: 'absolute',
    top: wp(2),
    right: wp(2),
  },
  removeButtonGradient: {
    width: rf(32),
    height: rf(32),
    borderRadius: rf(16),
    justifyContent: 'center',
    alignItems: 'center',
  },
  analyzeButton: {
    borderRadius: rf(16),
    marginBottom: hp(2),
    overflow: 'hidden',
    shadowColor: '#667EEA',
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
  severityCard: {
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
  severityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(3),
  },
  severityIconContainer: {
    width: rf(48),
    height: rf(48),
    borderRadius: rf(24),
    justifyContent: 'center',
    alignItems: 'center',
  },
  severityContent: {
    flex: 1,
  },
  severityLabel: {
    fontSize: rf(13),
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: hp(0.5),
  },
  severityBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: wp(4),
    paddingVertical: hp(0.8),
    borderRadius: rf(20),
  },
  severityText: {
    fontSize: rf(13),
    fontWeight: 'bold',
    color: '#FFFFFF',
    textTransform: 'uppercase',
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
  diseaseItem: {
    marginBottom: hp(2),
    paddingBottom: hp(2),
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  diseaseHeader: {
    flexDirection: 'row',
    gap: wp(3),
    marginBottom: hp(1),
  },
  diseaseNumber: {
    width: rf(32),
    height: rf(32),
    borderRadius: rf(16),
    backgroundColor: '#667EEA',
    justifyContent: 'center',
    alignItems: 'center',
  },
  diseaseNumberText: {
    fontSize: rf(14),
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  diseaseContent: {
    flex: 1,
  },
  diseaseName: {
    fontSize: rf(16),
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: hp(0.5),
  },
  likelihoodContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
  },
  likelihoodBar: {
    flex: 1,
    height: rf(6),
    backgroundColor: '#E5E7EB',
    borderRadius: rf(3),
    overflow: 'hidden',
  },
  likelihoodFill: {
    height: '100%',
    borderRadius: rf(3),
  },
  likelihoodText: {
    fontSize: rf(12),
    fontWeight: '700',
    color: '#6B7280',
    minWidth: rf(40),
  },
  diseaseDescription: {
    fontSize: rf(13),
    color: '#6B7280',
    lineHeight: rf(20),
    marginTop: hp(0.5),
  },
  stepItem: {
    flexDirection: 'row',
    marginBottom: hp(1.5),
    gap: wp(3),
  },
  stepNumber: {
    width: rf(28),
    height: rf(28),
    borderRadius: rf(14),
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepNumberText: {
    fontSize: rf(13),
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  stepText: {
    flex: 1,
    fontSize: rf(14),
    color: '#374151',
    lineHeight: rf(22),
    paddingTop: rf(4),
  },
  vetTimingCard: {
    borderRadius: rf(16),
    overflow: 'hidden',
    marginBottom: hp(2),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  vetTimingGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: wp(4),
    gap: wp(3),
  },
  vetTimingContent: {
    flex: 1,
  },
  vetTimingLabel: {
    fontSize: rf(13),
    fontWeight: '600',
    color: '#0284C7',
    marginBottom: hp(0.5),
  },
  vetTimingText: {
    fontSize: rf(15),
    color: '#0C4A6E',
    fontWeight: '600',
  },
  redFlagsCard: {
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
  redFlagItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: wp(2),
    marginBottom: hp(1.5),
  },
  redFlagIcon: {
    marginTop: rf(2),
  },
  redFlagText: {
    flex: 1,
    fontSize: rf(14),
    color: '#DC2626',
    lineHeight: rf(20),
    fontWeight: '500',
  },
  warningCard: {
    borderRadius: rf(16),
    overflow: 'hidden',
    marginBottom: hp(2),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  warningGradient: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: wp(4),
    gap: wp(2),
  },
  warningText: {
    flex: 1,
    fontSize: rf(14),
    color: '#92400E',
    lineHeight: rf(20),
    fontWeight: '500',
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
