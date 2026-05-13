import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { aiAPI } from '../../config/api';
import { wp, hp, rf } from '../../utils/responsive';
import { Theme } from '../../constants/Theme';
import { useAuth } from '../../context/AuthContext';

export default function AIQRScanHelperScreen({ route }) {
  const navigation = useNavigation();
  const { user } = useAuth();
  const { animalId, pashuAadhaarId } = route?.params || {};

  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [language, setLanguage] = useState('hi');

  useEffect(() => {
    if (animalId || pashuAadhaarId) {
      loadAnalysis();
    } else {
      Alert.alert('Error', 'Animal ID is required');
      navigation.goBack();
    }
  }, [animalId, pashuAadhaarId]);

  const loadAnalysis = async () => {
    try {
      setLoading(true);
      setAnalysis(null);

      const data = {
        animalId: animalId || pashuAadhaarId,
        language,
      };

      const response = await aiAPI.analyzeHistory(data);

      if (response.data.success) {
        setAnalysis(response.data.data);
      } else {
        Alert.alert('Error', response.data.message || 'Failed to analyze animal history');
      }
    } catch (error) {
      console.error('Error analyzing history:', error);
      
      // Better error handling for network errors
      let errorMessage = 'Failed to analyze history. Please try again.';
      
      if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
        errorMessage = 'Connection timeout. Please check your internet connection and try again.';
      } else if (error.code === 'ECONNREFUSED' || error.message?.includes('Network Error')) {
        errorMessage = 'Cannot connect to server. Please ensure:\n1. Backend server is running\n2. Correct IP address in config\n3. Device and computer on same network';
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      Alert.alert('Error', errorMessage);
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

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  return (
    <View style={styles.container}>
      {/* Modern Gradient Header */}
      <LinearGradient
        colors={['#10B981', '#059669']}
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
          <Ionicons name="qr-code" size={rf(28)} color="#FFFFFF" />
          <Text style={styles.headerTitle}>AI Health Analysis</Text>
        </View>
        <TouchableOpacity
          style={styles.refreshButton}
          onPress={loadAnalysis}
          disabled={loading}
        >
          <Ionicons name="refresh" size={rf(24)} color="#FFFFFF" />
        </TouchableOpacity>
      </LinearGradient>

      <ScrollView 
        style={styles.content} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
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
                onPress={() => {
                  setLanguage(lang.code);
                  loadAnalysis();
                }}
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

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#10B981" />
            <Text style={styles.loadingText}>Analyzing animal history...</Text>
          </View>
        ) : analysis ? (
          <>
            {/* Summary Card */}
            {analysis.summary && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <View style={styles.sectionIconContainer}>
                    <Ionicons name="document-text" size={rf(22)} color="#10B981" />
                  </View>
                  <Text style={styles.sectionTitle}>Health Summary</Text>
                </View>
                <Text style={styles.summaryText}>{analysis.summary}</Text>
              </View>
            )}

            {/* AMU Risk */}
            {analysis.amuRisk && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <View style={[styles.sectionIconContainer, { backgroundColor: getRiskColor(analysis.amuRisk) + '20' }]}>
                    <Ionicons name="warning" size={rf(22)} color={getRiskColor(analysis.amuRisk)} />
                  </View>
                  <Text style={styles.sectionTitle}>AMU Risk Assessment</Text>
                </View>
                <View
                  style={[
                    styles.riskBadge,
                    { backgroundColor: getRiskColor(analysis.amuRisk) },
                  ]}
                >
                  <Text style={styles.riskText}>
                    {analysis.amuRisk.toUpperCase()}
                  </Text>
                </View>
                {analysis.amuDetails && (
                  <Text style={styles.riskDetails}>{analysis.amuDetails}</Text>
                )}
              </View>
            )}

            {/* Withdrawal Alerts */}
            {analysis.withdrawalAlerts && analysis.withdrawalAlerts.length > 0 && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="time" size={rf(20)} color="#FF9800" />
                  <Text style={styles.sectionTitle}>Withdrawal Period Alerts</Text>
                </View>
                {analysis.withdrawalAlerts.map((alert, index) => (
                  <View key={index} style={styles.alertItem}>
                    <View style={styles.alertHeader}>
                      <Text style={styles.alertTreatment}>{alert.treatment}</Text>
                      <View
                        style={[
                          styles.alertStatusBadge,
                          {
                            backgroundColor:
                              alert.status === 'Active'
                                ? '#FF9800'
                                : alert.status === 'Upcoming'
                                ? '#2196F3'
                                : '#DC3545',
                          },
                        ]}
                      >
                        <Text style={styles.alertStatusText}>{alert.status}</Text>
                      </View>
                    </View>
                    {alert.withdrawalEndDate && (
                      <Text style={styles.alertDate}>
                        End Date: {formatDate(alert.withdrawalEndDate)}
                      </Text>
                    )}
                  </View>
                ))}
              </View>
            )}

            {/* MRL Risk */}
            {analysis.mrlRisk && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="shield" size={rf(20)} color={getRiskColor(analysis.mrlRisk)} />
                  <Text style={styles.sectionTitle}>MRL Compliance Risk</Text>
                </View>
                <View
                  style={[
                    styles.riskBadge,
                    { backgroundColor: getRiskColor(analysis.mrlRisk) },
                  ]}
                >
                  <Text style={styles.riskText}>
                    {analysis.mrlRisk.toUpperCase()}
                  </Text>
                </View>
                {analysis.mrlDetails && (
                  <Text style={styles.riskDetails}>{analysis.mrlDetails}</Text>
                )}
              </View>
            )}

            {/* Overall Risk */}
            {analysis.overallRisk && (
              <View style={[styles.sectionCard, styles.overallRiskCard]}>
                <View style={styles.sectionHeader}>
                  <Ionicons
                    name="alert-circle"
                    size={rf(24)}
                    color={getRiskColor(analysis.overallRisk)}
                  />
                  <Text style={styles.sectionTitle}>Overall Health Risk</Text>
                </View>
                <View
                  style={[
                    styles.overallRiskBadge,
                    { backgroundColor: getRiskColor(analysis.overallRisk) },
                  ]}
                >
                  <Text style={styles.overallRiskText}>
                    {analysis.overallRisk.toUpperCase()}
                  </Text>
                </View>
              </View>
            )}

            {/* Safe for Sale */}
            {analysis.safeForSale !== undefined && (
              <View
                style={[
                  styles.sectionCard,
                  {
                    backgroundColor: analysis.safeForSale ? '#E8F5E9' : '#FFEBEE',
                    borderLeftWidth: 4,
                    borderLeftColor: analysis.safeForSale ? '#28A745' : '#DC3545',
                  },
                ]}
              >
                <View style={styles.sectionHeader}>
                  <Ionicons
                    name={analysis.safeForSale ? 'checkmark-circle' : 'close-circle'}
                    size={rf(20)}
                    color={analysis.safeForSale ? '#28A745' : '#DC3545'}
                  />
                  <Text style={styles.sectionTitle}>Safe for Sale</Text>
                </View>
                <Text
                  style={[
                    styles.safeSaleText,
                    { color: analysis.safeForSale ? '#28A745' : '#DC3545' },
                  ]}
                >
                  {analysis.safeForSale
                    ? '✅ This animal is safe for milk/meat sale'
                    : '❌ This animal is NOT safe for sale. Please check withdrawal periods.'}
                </Text>
                {analysis.safeSaleDate && (
                  <Text style={styles.safeSaleDate}>
                    Safe Sale Date: {analysis.safeSaleDate}
                  </Text>
                )}
              </View>
            )}

            {/* Recommendations */}
            {analysis.recommendations && analysis.recommendations.length > 0 && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="bulb" size={rf(20)} color={Theme.colors.primary} />
                  <Text style={styles.sectionTitle}>Recommendations</Text>
                </View>
                {analysis.recommendations.map((rec, index) => (
                  <View key={index} style={styles.recommendationItem}>
                    <View style={styles.recommendationBullet} />
                    <Text style={styles.recommendationText}>{rec}</Text>
                  </View>
                ))}
              </View>
            )}

            {/* Prescription History Info */}
            {analysis.recentPrescriptions !== undefined && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="document-text" size={rf(20)} color={Theme.colors.primary} />
                  <Text style={styles.sectionTitle}>Prescription History</Text>
                </View>
                <Text style={styles.treatmentCountText}>
                  Analyzed {analysis.recentPrescriptions} recent prescriptions
                </Text>
              </View>
            )}

            {/* Disclaimer */}
            <View style={styles.disclaimerCard}>
              <Ionicons name="information-circle" size={rf(16)} color="#6C757D" />
              <Text style={styles.disclaimerText}>
                This is AI-generated analysis based on prescription history. Always consult a
                qualified veterinarian for final confirmation before selling milk or meat.
              </Text>
            </View>
          </>
        ) : (
          <View style={styles.emptyContainer}>
            <Ionicons name="document-outline" size={rf(60)} color="#9E9E9E" />
            <Text style={styles.emptyText}>No analysis available</Text>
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
  refreshButton: {
    width: rf(40),
    height: rf(40),
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: rf(20),
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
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
    backgroundColor: '#10B981',
    borderColor: '#10B981',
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
  loadingContainer: {
    padding: wp(8),
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: hp(2),
    fontSize: rf(14),
    color: '#666',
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
    backgroundColor: '#10B98120',
    justifyContent: 'center',
    alignItems: 'center',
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
    lineHeight: rf(22),
  },
  riskBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: wp(5),
    paddingVertical: hp(1),
    borderRadius: rf(20),
    marginBottom: hp(1),
  },
  riskText: {
    fontSize: rf(13),
    fontWeight: 'bold',
    color: '#FFFFFF',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  riskDetails: {
    fontSize: rf(14),
    color: '#374151',
    lineHeight: rf(20),
  },
  alertItem: {
    backgroundColor: '#FEF3C7',
    padding: wp(4),
    borderRadius: rf(12),
    marginBottom: hp(1.5),
    borderLeftWidth: 3,
    borderLeftColor: '#F59E0B',
  },
  alertHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: hp(0.5),
  },
  alertTreatment: {
    fontSize: rf(14),
    fontWeight: '600',
    color: '#333',
    flex: 1,
  },
  alertStatusBadge: {
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.3),
    borderRadius: rf(12),
  },
  alertStatusText: {
    fontSize: rf(11),
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  alertDate: {
    fontSize: rf(12),
    color: '#666',
  },
  overallRiskCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#EF4444',
    backgroundColor: '#FEF2F2',
  },
  overallRiskBadge: {
    alignSelf: 'center',
    paddingHorizontal: wp(8),
    paddingVertical: hp(1.5),
    borderRadius: rf(25),
  },
  overallRiskText: {
    fontSize: rf(18),
    fontWeight: 'bold',
    color: '#FFFFFF',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  safeSaleText: {
    fontSize: rf(14),
    fontWeight: '500',
    marginTop: hp(0.5),
  },
  safeSaleDate: {
    fontSize: rf(13),
    color: '#666',
    marginTop: hp(0.5),
  },
  recommendationItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: hp(1.5),
    gap: wp(3),
  },
  recommendationBullet: {
    width: rf(24),
    height: rf(24),
    borderRadius: rf(12),
    backgroundColor: '#10B981',
    marginTop: rf(2),
    justifyContent: 'center',
    alignItems: 'center',
  },
  recommendationText: {
    flex: 1,
    fontSize: rf(14),
    color: '#374151',
    lineHeight: rf(20),
    fontWeight: '500',
  },
  treatmentCountText: {
    fontSize: rf(13),
    color: '#666',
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
  emptyContainer: {
    padding: wp(8),
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: hp(40),
  },
  emptyText: {
    marginTop: hp(2),
    fontSize: rf(15),
    color: '#9CA3AF',
    fontWeight: '500',
  },
});

