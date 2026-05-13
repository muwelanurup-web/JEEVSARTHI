import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { aiAPI } from '../../config/api';
import { wp, hp, rf } from '../../utils/responsive';
import { Theme } from '../../constants/Theme';

export default function AIAMUPatternDetectionScreen() {
  const navigation = useNavigation();
  const [district, setDistrict] = useState('');
  const [timeRange, setTimeRange] = useState('30');
  const [loading, setLoading] = useState(false);
  const [patterns, setPatterns] = useState(null);

  const handleDetect = async () => {
    try {
      setLoading(true);
      setPatterns(null);

      const data = {
        district: district.trim() || undefined,
        timeRange: `${timeRange} days`,
      };

      const response = await aiAPI.detectAMUPatterns(data);

      if (response.data.success) {
        setPatterns(response.data.data);
      } else {
        Alert.alert('Error', response.data.message || 'Failed to detect AMU patterns');
      }
    } catch (error) {
      console.error('Error detecting AMU patterns:', error);
      Alert.alert(
        'Error',
        error.response?.data?.message || 'Failed to detect patterns. Please try again.'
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

  return (
    <View style={styles.container}>
      {/* Modern Gradient Header */}
      <LinearGradient
        colors={['#3B82F6', '#2563EB']}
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
          <Ionicons name="analytics" size={rf(28)} color="#FFFFFF" />
          <Text style={styles.headerTitle}>AMU Pattern Detection</Text>
        </View>
        <View style={styles.backButton} />
      </LinearGradient>

      <ScrollView 
        style={styles.content} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Input Cards */}
        <View style={styles.inputCard}>
          <View style={styles.inputHeader}>
            <Ionicons name="location" size={rf(20)} color="#3B82F6" />
            <Text style={styles.label}>District (Optional)</Text>
          </View>
          <TextInput
            style={styles.textInput}
            placeholder="Enter district name"
            placeholderTextColor="#9CA3AF"
            value={district}
            onChangeText={setDistrict}
          />
        </View>

        <View style={styles.inputCard}>
          <View style={styles.inputHeader}>
            <Ionicons name="time" size={rf(20)} color="#3B82F6" />
            <Text style={styles.label}>Time Range (Days)</Text>
          </View>
          <TextInput
            style={styles.textInput}
            placeholder="30"
            placeholderTextColor="#9CA3AF"
            value={timeRange}
            onChangeText={setTimeRange}
            keyboardType="numeric"
          />
        </View>

        {/* Detect Button - Modern Gradient */}
        <TouchableOpacity
          style={[styles.detectButton, loading && styles.detectButtonDisabled]}
          onPress={handleDetect}
          disabled={loading}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={loading ? ['#9CA3AF', '#6B7280'] : ['#3B82F6', '#2563EB']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.detectButtonGradient}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="analytics" size={rf(22)} color="#FFFFFF" />
                <Text style={styles.detectButtonText}>Detect AMU Patterns</Text>
                <Ionicons name="arrow-forward" size={rf(20)} color="#FFFFFF" />
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>

        {/* Results */}
        {patterns && (
          <View style={styles.resultsContainer}>
            <Text style={styles.resultsTitle}>AMU Pattern Analysis</Text>

            {/* Summary */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Analysis Summary</Text>
              <Text style={styles.summaryText}>
                Analyzed {patterns.totalTreatments || 0} treatments in {patterns.district || 'All districts'} over last {patterns.timeRange || '30 days'}
              </Text>
            </View>

            {/* Excessive Use */}
            {patterns.excessiveUse !== undefined && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <Ionicons
                    name={patterns.excessiveUse ? 'warning' : 'checkmark-circle'}
                    size={rf(20)}
                    color={patterns.excessiveUse ? '#FF9800' : '#28A745'}
                  />
                  <Text style={styles.sectionTitle}>Excessive Antibiotic Use</Text>
                </View>
                <View
                  style={[
                    styles.statusBadge,
                    {
                      backgroundColor: patterns.excessiveUse ? '#FFEBEE' : '#E8F5E9',
                      borderLeftColor: patterns.excessiveUse ? '#FF9800' : '#28A745',
                    },
                  ]}
                >
                  <Text style={styles.statusText}>
                    {patterns.excessiveUse ? '⚠️ Detected' : '✅ Normal'}
                  </Text>
                </View>
                {patterns.excessiveUseDetails && (
                  <Text style={styles.detailsText}>{patterns.excessiveUseDetails}</Text>
                )}
              </View>
            )}

            {/* Wrong Dosage */}
            {patterns.wrongDosage !== undefined && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <Ionicons
                    name={patterns.wrongDosage ? 'alert-circle' : 'checkmark-circle'}
                    size={rf(20)}
                    color={patterns.wrongDosage ? '#DC3545' : '#28A745'}
                  />
                  <Text style={styles.sectionTitle}>Dosage Patterns</Text>
                </View>
                <View
                  style={[
                    styles.statusBadge,
                    {
                      backgroundColor: patterns.wrongDosage ? '#FFEBEE' : '#E8F5E9',
                      borderLeftColor: patterns.wrongDosage ? '#DC3545' : '#28A745',
                    },
                  ]}
                >
                  <Text style={styles.statusText}>
                    {patterns.wrongDosage ? '⚠️ Issues Detected' : '✅ Normal'}
                  </Text>
                </View>
                {patterns.wrongDosageDetails && (
                  <Text style={styles.detailsText}>{patterns.wrongDosageDetails}</Text>
                )}
              </View>
            )}

            {/* High Risk Repeated */}
            {patterns.highRiskRepeated !== undefined && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <Ionicons
                    name={patterns.highRiskRepeated ? 'warning' : 'shield-checkmark'}
                    size={rf(20)}
                    color={patterns.highRiskRepeated ? '#FF9800' : '#28A745'}
                  />
                  <Text style={styles.sectionTitle}>High-Risk Medicine Usage</Text>
                </View>
                <View
                  style={[
                    styles.statusBadge,
                    {
                      backgroundColor: patterns.highRiskRepeated ? '#FFF3E0' : '#E8F5E9',
                      borderLeftColor: patterns.highRiskRepeated ? '#FF9800' : '#28A745',
                    },
                  ]}
                >
                  <Text style={styles.statusText}>
                    {patterns.highRiskRepeated ? '⚠️ Repeated Use Detected' : '✅ Safe'}
                  </Text>
                </View>
                {patterns.highRiskDetails && (
                  <Text style={styles.detailsText}>{patterns.highRiskDetails}</Text>
                )}
              </View>
            )}

            {/* District Spike */}
            {patterns.districtSpike !== undefined && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <Ionicons
                    name={patterns.districtSpike ? 'trending-up' : 'trending-down'}
                    size={rf(20)}
                    color={patterns.districtSpike ? '#DC3545' : '#28A745'}
                  />
                  <Text style={styles.sectionTitle}>District Usage Spike</Text>
                </View>
                <View
                  style={[
                    styles.statusBadge,
                    {
                      backgroundColor: patterns.districtSpike ? '#FFEBEE' : '#E8F5E9',
                      borderLeftColor: patterns.districtSpike ? '#DC3545' : '#28A745',
                    },
                  ]}
                >
                  <Text style={styles.statusText}>
                    {patterns.districtSpike ? '⚠️ Spike Detected' : '✅ Normal'}
                  </Text>
                </View>
                {patterns.spikeDetails && (
                  <Text style={styles.detailsText}>{patterns.spikeDetails}</Text>
                )}
              </View>
            )}

            {/* AMR Risk */}
            {patterns.amrRisk && (
              <View style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>AMR Risk Assessment</Text>
                <View
                  style={[
                    styles.riskBadge,
                    { backgroundColor: getRiskColor(patterns.amrRisk) },
                  ]}
                >
                  <Text style={styles.riskText}>
                    {patterns.amrRisk.toUpperCase()}
                  </Text>
                </View>
              </View>
            )}

            {/* Regulator Alert */}
            {patterns.regulatorAlert && (
              <View style={[styles.sectionCard, styles.alertCard]}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="alert-circle" size={rf(24)} color="#DC3545" />
                  <Text style={styles.sectionTitle}>⚠️ Regulator Alert Required</Text>
                </View>
                {patterns.alertMessage && (
                  <Text style={styles.alertMessage}>{patterns.alertMessage}</Text>
                )}
              </View>
            )}

            {/* Recommendations */}
            {patterns.recommendations && patterns.recommendations.length > 0 && (
              <View style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>Recommendations</Text>
                {patterns.recommendations.map((rec, index) => (
                  <View key={index} style={styles.recommendationItem}>
                    <View style={styles.recommendationBullet} />
                    <Text style={styles.recommendationText}>{rec}</Text>
                  </View>
                ))}
              </View>
            )}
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
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  detectButton: {
    borderRadius: rf(16),
    marginBottom: hp(2),
    overflow: 'hidden',
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  detectButtonDisabled: {
    opacity: 0.7,
  },
  detectButtonGradient: {
    paddingVertical: hp(2.5),
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: wp(2),
  },
  detectButtonText: {
    fontSize: rf(17),
    fontWeight: 'bold',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  resultsContainer: {
    marginTop: hp(2),
  },
  resultsTitle: {
    fontSize: rf(18),
    fontWeight: 'bold',
    color: '#333',
    marginBottom: hp(2),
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
    marginBottom: hp(1.5),
  },
  sectionTitle: {
    fontSize: rf(17),
    fontWeight: 'bold',
    color: '#1F2937',
    letterSpacing: 0.3,
  },
  summaryText: {
    fontSize: rf(14),
    color: '#666',
    lineHeight: rf(20),
  },
  statusBadge: {
    padding: wp(3),
    borderRadius: rf(8),
    borderLeftWidth: 4,
    marginBottom: hp(1),
  },
  statusText: {
    fontSize: rf(14),
    fontWeight: '600',
    color: '#333',
  },
  detailsText: {
    fontSize: rf(13),
    color: '#666',
    lineHeight: rf(20),
    marginTop: hp(0.5),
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
  alertCard: {
    backgroundColor: '#FFEBEE',
    borderLeftWidth: 4,
    borderLeftColor: '#DC3545',
  },
  alertMessage: {
    fontSize: rf(14),
    color: '#DC3545',
    fontWeight: '500',
    lineHeight: rf(20),
  },
  recommendationItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: hp(1),
  },
  recommendationBullet: {
    width: rf(8),
    height: rf(8),
    borderRadius: rf(4),
    backgroundColor: Theme.colors.primary,
    marginTop: rf(6),
    marginRight: wp(3),
  },
  recommendationText: {
    flex: 1,
    fontSize: rf(13),
    color: '#666',
    lineHeight: rf(20),
  },
});

