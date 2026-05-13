import React, { useState, useEffect, useRef } from 'react';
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
import { aiAPI, treatmentAPI } from '../../config/api';
import { wp, hp, rf } from '../../utils/responsive';
import { Theme } from '../../constants/Theme';

export default function AIMRLHelperScreen() {
  const navigation = useNavigation();
  const [medicineName, setMedicineName] = useState('');
  const [species, setSpecies] = useState('cow');
  const [productType, setProductType] = useState('milk');
  const [loading, setLoading] = useState(false);
  const [mrlInfo, setMrlInfo] = useState(null);
  const [drugSuggestions, setDrugSuggestions] = useState([]);
  const [searchingDrugs, setSearchingDrugs] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchTimeoutRef = useRef(null);

  const handleGetMRLInfo = async () => {
    if (!medicineName.trim()) {
      Alert.alert('Required', 'Please enter medicine name');
      return;
    }

    try {
      setLoading(true);
      setMrlInfo(null);

      const data = {
        medicineName: medicineName.trim(),
        species,
        productType,
      };

      const response = await aiAPI.getMRLInfo(data);

      if (response.data.success) {
        setMrlInfo(response.data.data);
      } else {
        Alert.alert('Error', response.data.message || 'Failed to get MRL information');
      }
    } catch (error) {
      console.error('Error getting MRL info:', error);
      Alert.alert(
        'Error',
        error.response?.data?.message || 'Failed to get MRL information. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const getRiskColor = (risk) => {
    switch (risk?.toLowerCase()) {
      case 'low':
        return '#28A745';
      case 'medium':
        return '#FFC107';
      case 'high':
        return '#FF9800';
      case 'critical':
        return '#DC3545';
      default:
        return '#6C757D';
    }
  };

  const formatHours = (hours) => {
    if (hours < 24) return `${hours} hours`;
    const days = Math.floor(hours / 24);
    const remainingHours = hours % 24;
    if (remainingHours === 0) return `${days} days`;
    return `${days} days ${remainingHours} hours`;
  };

  // Search drugs when medicine name changes
  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    if (!medicineName || medicineName.length < 2) {
      setDrugSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    searchTimeoutRef.current = setTimeout(async () => {
      await searchDrugs(medicineName);
    }, 300);

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [medicineName]);

  const searchDrugs = async (query) => {
    try {
      setSearchingDrugs(true);
      const response = await treatmentAPI.searchDrugs(query);
      if (response.data.success) {
        const drugs = response.data.data || [];
        setDrugSuggestions(drugs);
        setShowSuggestions(drugs.length > 0);
      } else {
        setDrugSuggestions([]);
        setShowSuggestions(false);
      }
    } catch (error) {
      console.error('Error searching drugs:', error);
      setDrugSuggestions([]);
      setShowSuggestions(false);
    } finally {
      setSearchingDrugs(false);
    }
  };

  const handleDrugSelect = (drug) => {
    setMedicineName(drug.drugName);
    setDrugSuggestions([]);
    setShowSuggestions(false);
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
          <Ionicons name="shield" size={rf(28)} color="#FFFFFF" />
          <Text style={styles.headerTitle}>MRL Helper</Text>
        </View>
        <View style={styles.backButton} />
      </LinearGradient>

      <ScrollView 
        style={styles.content} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Medicine Input */}
        <View style={styles.inputSection}>
          <Text style={styles.label}>Medicine Name *</Text>
          <View style={styles.inputContainer}>
          <TextInput
            style={styles.textInput}
            placeholder="e.g., Oxytetracycline, Enrofloxacin..."
            placeholderTextColor="#9E9E9E"
            value={medicineName}
              onChangeText={(text) => {
                setMedicineName(text);
                setShowSuggestions(text.length >= 2);
              }}
              onFocus={() => {
                if (medicineName.length >= 2 && drugSuggestions.length > 0) {
                  setShowSuggestions(true);
                }
              }}
              onBlur={() => {
                // Delay hiding suggestions to allow selection
                setTimeout(() => setShowSuggestions(false), 200);
              }}
            autoCapitalize="none"
          />
            {searchingDrugs && (
              <ActivityIndicator
                size="small"
                color="#E91E63"
                style={styles.searchIndicator}
              />
            )}
          </View>
          
          {/* Drug Suggestions Dropdown - Right below input field */}
          {showSuggestions && drugSuggestions.length > 0 && (
            <View style={styles.suggestionsContainer}>
              {drugSuggestions.slice(0, 5).map((item, index) => (
                <TouchableOpacity
                  key={item._id || item.drugName || index.toString()}
                  style={styles.suggestionItem}
                  onPress={() => handleDrugSelect(item)}
                  activeOpacity={0.7}
                >
                  <Ionicons name="medical" size={rf(18)} color="#E91E63" />
                  <View style={styles.suggestionTextContainer}>
                    <Text style={styles.suggestionDrugName}>{item.drugName}</Text>
                    {item.drugType && (
                      <Text style={styles.suggestionDrugType}>{item.drugType}</Text>
                    )}
                  </View>
                  <Ionicons name="chevron-forward" size={rf(16)} color="#9E9E9E" />
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* Species Selector */}
        <View style={styles.inputSection}>
          <Text style={styles.label}>Species</Text>
          <View style={styles.selectorRow}>
            {['cow', 'buffalo', 'goat', 'sheep'].map((spec) => (
              <TouchableOpacity
                key={spec}
                style={[
                  styles.selectorButton,
                  species === spec && styles.selectorButtonActive,
                ]}
                onPress={() => setSpecies(spec)}
              >
                <Text
                  style={[
                    styles.selectorButtonText,
                    species === spec && styles.selectorButtonTextActive,
                  ]}
                >
                  {spec.charAt(0).toUpperCase() + spec.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Product Type Selector */}
        <View style={styles.inputSection}>
          <Text style={styles.label}>Product Type</Text>
          <View style={styles.selectorRow}>
            {['milk', 'meat'].map((type) => (
              <TouchableOpacity
                key={type}
                style={[
                  styles.selectorButton,
                  productType === type && styles.selectorButtonActive,
                ]}
                onPress={() => setProductType(type)}
              >
                <Text
                  style={[
                    styles.selectorButtonText,
                    productType === type && styles.selectorButtonTextActive,
                  ]}
                >
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Get Info Button - Modern Gradient */}
        <TouchableOpacity
          style={[styles.getInfoButton, loading && styles.getInfoButtonDisabled]}
          onPress={handleGetMRLInfo}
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
            style={styles.getInfoButtonGradient}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="search" size={rf(22)} color="#FFFFFF" />
                <Text style={styles.getInfoButtonText}>Get MRL Information</Text>
                <Ionicons name="arrow-forward" size={rf(20)} color="#FFFFFF" />
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>

        {/* MRL Information */}
        {mrlInfo && (
          <View style={styles.resultsContainer}>
            <Text style={styles.resultsTitle}>MRL Information</Text>

            {/* MRL Limit */}
            {mrlInfo.mrlLimit !== undefined && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <View style={styles.sectionIconContainer}>
                    <Ionicons name="shield" size={rf(22)} color={Theme.colors.primaryGreen} />
                  </View>
                  <Text style={styles.sectionTitle}>MRL Limit</Text>
                </View>
                <View style={styles.mrlLimitCard}>
                  <LinearGradient
                    colors={['#ECFDF3', '#D1FAE5']}
                    style={styles.mrlLimitGradient}
                  >
                    <Text style={styles.mrlLimitValue}>
                      {mrlInfo.mrlLimit} {mrlInfo.mrlUnit || 'mg/kg'}
                    </Text>
                    <Text style={styles.mrlLimitLabel}>
                      Maximum Residue Limit for {productType}
                    </Text>
                  </LinearGradient>
                </View>
              </View>
            )}

            {/* Safe Sale Hours */}
            {mrlInfo.safeSaleHours !== undefined && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="time" size={rf(20)} color={Theme.colors.primary} />
                  <Text style={styles.sectionTitle}>Safe Sale Time</Text>
                </View>
                <View style={styles.safeSaleCard}>
                  <Text style={styles.safeSaleValue}>
                    {formatHours(mrlInfo.safeSaleHours)}
                  </Text>
                  <Text style={styles.safeSaleLabel}>
                    After last dose administration
                  </Text>
                </View>
              </View>
            )}

            {/* Chemical Group */}
            {mrlInfo.chemicalGroup && (
              <View style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>Chemical Group</Text>
                <Text style={styles.chemicalGroupText}>{mrlInfo.chemicalGroup}</Text>
              </View>
            )}

            {/* Regulatory Compliance */}
            {mrlInfo.regulatoryCompliance && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="checkmark-circle" size={rf(20)} color="#28A745" />
                  <Text style={styles.sectionTitle}>Regulatory Compliance</Text>
                </View>
                <Text style={styles.complianceText}>
                  {mrlInfo.regulatoryCompliance}
                </Text>
              </View>
            )}

            {/* Risk Level */}
            {mrlInfo.riskLevel && (
              <View style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>Risk Level</Text>
                <View
                  style={[
                    styles.riskBadge,
                    { backgroundColor: getRiskColor(mrlInfo.riskLevel) },
                  ]}
                >
                  <Text style={styles.riskText}>
                    {mrlInfo.riskLevel.toUpperCase()}
                  </Text>
                </View>
              </View>
            )}

            {/* Testing Recommendations */}
            {mrlInfo.testingRecommendations && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="flask" size={rf(20)} color={Theme.colors.primary} />
                  <Text style={styles.sectionTitle}>Testing Recommendations</Text>
                </View>
                <Text style={styles.testingText}>
                  {mrlInfo.testingRecommendations}
                </Text>
              </View>
            )}

            {/* MRL Table */}
            {mrlInfo.mrlTable && (
              <View style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>MRL Details</Text>
                <Text style={styles.mrlTableText}>{mrlInfo.mrlTable}</Text>
              </View>
            )}

            {/* Summary */}
            {mrlInfo.summary && (
              <View style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>Summary</Text>
                <Text style={styles.summaryText}>{mrlInfo.summary}</Text>
              </View>
            )}

            {/* Disclaimer */}
            <View style={styles.disclaimerCard}>
              <Ionicons name="information-circle" size={rf(16)} color="#6C757D" />
              <Text style={styles.disclaimerText}>
                This is AI-generated MRL information for professional reference. Always verify
                with official regulatory guidelines (FSSAI/WHO) before making decisions.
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
  inputSection: {
    marginBottom: hp(2),
    zIndex: 1,
  },
  label: {
    fontSize: rf(15),
    fontWeight: '700',
    color: Theme.colors.textPrimary,
    marginBottom: hp(1.5),
  },
  inputContainer: {
    position: 'relative',
  },
  textInput: {
    backgroundColor: Theme.colors.background,
    borderRadius: rf(12),
    padding: wp(4),
    paddingRight: wp(10),
    fontSize: rf(14),
    color: Theme.colors.textPrimary,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  searchIndicator: {
    position: 'absolute',
    right: wp(4),
    top: '50%',
    transform: [{ translateY: -rf(10) }],
  },
  suggestionsContainer: {
    marginTop: hp(0.5),
    backgroundColor: '#FFFFFF',
    borderRadius: rf(12),
    borderWidth: 1,
    borderColor: '#E5E7EB',
    maxHeight: hp(25),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 1000,
    overflow: 'hidden',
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
    marginLeft: wp(2),
  },
  suggestionDrugName: {
    fontSize: rf(14),
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: hp(0.3),
  },
  suggestionDrugType: {
    fontSize: rf(12),
    color: '#6B7280',
  },
  selectorRow: {
    flexDirection: 'row',
    gap: wp(2),
    flexWrap: 'wrap',
  },
  selectorButton: {
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.2),
    borderRadius: rf(20),
    backgroundColor: '#F3F4F6',
    borderWidth: 2,
    borderColor: '#E5E7EB',
  },
  selectorButtonActive: {
    backgroundColor: '#E91E63',
    borderColor: '#E91E63',
  },
  selectorButtonText: {
    fontSize: rf(13),
    color: '#6B7280',
    fontWeight: '600',
  },
  selectorButtonTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  getInfoButton: {
    borderRadius: rf(16),
    marginBottom: hp(2),
    overflow: 'hidden',
    shadowColor: '#E91E63',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  getInfoButtonDisabled: {
    opacity: 0.7,
  },
  getInfoButtonGradient: {
    paddingVertical: hp(2.5),
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: wp(2),
  },
  getInfoButtonText: {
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
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(3),
    marginBottom: hp(2),
  },
  sectionIconContainer: {
    width: rf(40),
    height: rf(40),
    borderRadius: rf(20),
    backgroundColor: '#E91E6320',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: rf(17),
    fontWeight: 'bold',
    color: '#1F2937',
    letterSpacing: 0.3,
  },
  mrlLimitCard: {
    borderRadius: rf(12),
    overflow: 'hidden',
    alignItems: 'center',
  },
  mrlLimitGradient: {
    padding: wp(5),
    width: '100%',
    alignItems: 'center',
  },
  mrlLimitValue: {
    fontSize: rf(28),
    fontWeight: 'bold',
    color: '#1F2937',
  },
  mrlLimitLabel: {
    fontSize: rf(13),
    color: '#6B7280',
    marginTop: hp(0.5),
    fontWeight: '600',
  },
  safeSaleCard: {
    backgroundColor: '#E8F5E9',
    padding: wp(4),
    borderRadius: rf(8),
    alignItems: 'center',
  },
  safeSaleValue: {
    fontSize: rf(20),
    fontWeight: 'bold',
    color: '#28A745',
  },
  safeSaleLabel: {
    fontSize: rf(12),
    color: '#666',
    marginTop: hp(0.5),
  },
  chemicalGroupText: {
    fontSize: rf(14),
    color: '#666',
    lineHeight: rf(20),
  },
  complianceText: {
    fontSize: rf(14),
    color: '#666',
    lineHeight: rf(20),
  },
  riskBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: wp(4),
    paddingVertical: hp(0.5),
    borderRadius: rf(20),
  },
  riskText: {
    fontSize: rf(12),
    fontWeight: 'bold',
    color: '#FFFFFF',
    textTransform: 'uppercase',
  },
  testingText: {
    fontSize: rf(13),
    color: '#666',
    lineHeight: rf(20),
  },
  mrlTableText: {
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

