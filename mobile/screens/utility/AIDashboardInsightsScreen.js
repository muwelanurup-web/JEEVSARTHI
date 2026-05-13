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
import { useNavigation } from '@react-navigation/native';
import { aiAPI } from '../../config/api';
import { wp, hp, rf } from '../../utils/responsive';
import { Theme } from '../../constants/Theme';
import { useAuth } from '../../context/AuthContext';

export default function AIDashboardInsightsScreen() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [insights, setInsights] = useState(null);
  const [timeRange, setTimeRange] = useState('30');

  const handleGenerate = async () => {
    try {
      setLoading(true);
      setInsights(null);

      // Get dashboard data (simplified - in production, fetch actual dashboard data)
      const dashboardData = {
        totalAnimals: 0,
        activeTreatments: 0,
        completedCases: 0,
        // Add more dashboard metrics here
      };

      const data = {
        dashboardData,
        timeRange: `${timeRange} days`,
        role: user?.role || 'farmer',
      };

      const response = await aiAPI.generateDashboardInsights(data);

      if (response.data.success) {
        setInsights(response.data.data);
      } else {
        Alert.alert('Error', response.data.message || 'Failed to generate insights');
      }
    } catch (error) {
      console.error('Error generating insights:', error);
      Alert.alert(
        'Error',
        error.response?.data?.message || 'Failed to generate insights. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    handleGenerate();
  }, []);

  return (
    <View style={styles.container}>
      {/* Modern Gradient Header */}
      <LinearGradient
        colors={['#06B6D4', '#0891B2']}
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
          <Text style={styles.headerTitle}>AI Dashboard Insights</Text>
        </View>
        <TouchableOpacity
          style={styles.refreshButton}
          onPress={handleGenerate}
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
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#06B6D4" />
            <Text style={styles.loadingText}>Generating insights...</Text>
          </View>
        ) : insights ? (
          <>
            {/* Monthly Report */}
            {insights.monthlyReport && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="document-text" size={rf(20)} color={Theme.colors.primary} />
                  <Text style={styles.sectionTitle}>Monthly Report</Text>
                </View>
                <Text style={styles.reportText}>{insights.monthlyReport}</Text>
              </View>
            )}

            {/* AMU Trends */}
            {insights.amuTrends && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <View style={styles.sectionIconContainer}>
                    <Ionicons name="trending-up" size={rf(22)} color="#06B6D4" />
                  </View>
                  <Text style={styles.sectionTitle}>AMU Trends</Text>
                </View>
                <View style={styles.trendCard}>
                  <LinearGradient
                    colors={['#E0F2FE', '#BAE6FD']}
                    style={styles.trendGradient}
                  >
                    <Text style={styles.trendLabel}>Trend</Text>
                    <Text style={styles.trendValue}>
                      {insights.amuTrends.trend || 'Stable'}
                    </Text>
                    {insights.amuTrends.percentageChange !== undefined && (
                      <Text style={styles.percentageText}>
                        {insights.amuTrends.percentageChange > 0 ? '+' : ''}
                        {insights.amuTrends.percentageChange}% change
                      </Text>
                    )}
                  </LinearGradient>
                </View>
                {insights.amuTrends.insights && (
                  <Text style={styles.insightsText}>{insights.amuTrends.insights}</Text>
                )}
              </View>
            )}

            {/* Risk Zones */}
            {insights.riskZones && insights.riskZones.length > 0 && (
              <View style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>Risk Zones by District</Text>
                {insights.riskZones.map((zone, index) => (
                  <View key={index} style={styles.riskZoneItem}>
                    <Text style={styles.riskZoneDistrict}>{zone.district}</Text>
                    <View
                      style={[
                        styles.riskZoneBadge,
                        {
                          backgroundColor:
                            zone.riskLevel === 'High'
                              ? '#FFEBEE'
                              : zone.riskLevel === 'Medium'
                              ? '#FFF3E0'
                              : '#E8F5E9',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.riskZoneText,
                          {
                            color:
                              zone.riskLevel === 'High'
                                ? '#DC3545'
                                : zone.riskLevel === 'Medium'
                                ? '#FF9800'
                                : '#28A745',
                          },
                        ]}
                      >
                        {zone.riskLevel}
                      </Text>
                    </View>
                    {zone.details && (
                      <Text style={styles.riskZoneDetails}>{zone.details}</Text>
                    )}
                  </View>
                ))}
              </View>
            )}

            {/* Compliance Score */}
            {insights.complianceScore !== undefined && (
              <View style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>Compliance Score</Text>
                <View style={styles.complianceCard}>
                  <Text style={styles.complianceScore}>{insights.complianceScore}%</Text>
                  <View style={styles.complianceBar}>
                    <View
                      style={[
                        styles.complianceFill,
                        {
                          width: `${insights.complianceScore}%`,
                          backgroundColor:
                            insights.complianceScore >= 80
                              ? '#28A745'
                              : insights.complianceScore >= 60
                              ? '#FFC107'
                              : '#DC3545',
                        },
                      ]}
                    />
                  </View>
                </View>
                {insights.complianceAnalysis && (
                  <Text style={styles.complianceAnalysis}>
                    {insights.complianceAnalysis}
                  </Text>
                )}
              </View>
            )}

            {/* Recommendations */}
            {insights.keyRecommendations && insights.keyRecommendations.length > 0 && (
              <View style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>Key Recommendations</Text>
                {insights.keyRecommendations.map((rec, index) => (
                  <View key={index} style={styles.recommendationItem}>
                    <View style={styles.recommendationBullet} />
                    <Text style={styles.recommendationText}>{rec}</Text>
                  </View>
                ))}
              </View>
            )}

            {/* Trend Analysis */}
            {insights.trendAnalysis && (
              <View style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>Trend Analysis</Text>
                <Text style={styles.trendAnalysisText}>{insights.trendAnalysis}</Text>
              </View>
            )}

            {/* Formatted Report */}
            {insights.formattedReport && (
              <View style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>Complete Report</Text>
                <Text style={styles.formattedReportText}>{insights.formattedReport}</Text>
              </View>
            )}
          </>
        ) : (
          <View style={styles.emptyContainer}>
            <Ionicons name="analytics-outline" size={rf(60)} color="#9E9E9E" />
            <Text style={styles.emptyText}>No insights available</Text>
            <TouchableOpacity style={styles.generateButton} onPress={handleGenerate}>
              <Text style={styles.generateButtonText}>Generate Insights</Text>
            </TouchableOpacity>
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
    backgroundColor: '#06B6D420',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: rf(17),
    fontWeight: 'bold',
    color: '#1F2937',
    letterSpacing: 0.3,
  },
  reportText: {
    fontSize: rf(14),
    color: '#374151',
    lineHeight: rf(22),
  },
  trendCard: {
    borderRadius: rf(12),
    overflow: 'hidden',
    alignItems: 'center',
    marginBottom: hp(1),
  },
  trendGradient: {
    padding: wp(5),
    width: '100%',
    alignItems: 'center',
  },
  trendLabel: {
    fontSize: rf(13),
    color: '#6B7280',
    marginBottom: hp(0.5),
    fontWeight: '600',
  },
  trendValue: {
    fontSize: rf(24),
    fontWeight: 'bold',
    color: '#1F2937',
    textTransform: 'capitalize',
  },
  percentageText: {
    fontSize: rf(14),
    color: '#666',
    marginTop: hp(0.5),
  },
  insightsText: {
    fontSize: rf(13),
    color: '#666',
    lineHeight: rf(20),
  },
  riskZoneItem: {
    marginBottom: hp(1.5),
    paddingBottom: hp(1.5),
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  riskZoneDistrict: {
    fontSize: rf(15),
    fontWeight: '600',
    color: '#333',
    marginBottom: hp(0.5),
  },
  riskZoneBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.5),
    borderRadius: rf(12),
    marginBottom: hp(0.5),
  },
  riskZoneText: {
    fontSize: rf(12),
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  riskZoneDetails: {
    fontSize: rf(13),
    color: '#666',
    lineHeight: rf(20),
  },
  complianceCard: {
    alignItems: 'center',
    marginBottom: hp(1),
  },
  complianceScore: {
    fontSize: rf(36),
    fontWeight: 'bold',
    color: '#06B6D4',
    marginBottom: hp(1.5),
  },
  complianceBar: {
    width: '100%',
    height: rf(10),
    backgroundColor: '#E5E7EB',
    borderRadius: rf(5),
    overflow: 'hidden',
  },
  complianceFill: {
    height: '100%',
    borderRadius: rf(5),
  },
  complianceAnalysis: {
    fontSize: rf(14),
    color: '#374151',
    lineHeight: rf(20),
    marginTop: hp(1),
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
    backgroundColor: '#06B6D4',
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
  trendAnalysisText: {
    fontSize: rf(14),
    color: '#666',
    lineHeight: rf(22),
  },
  formattedReportText: {
    fontSize: rf(13),
    color: '#666',
    lineHeight: rf(20),
  },
  emptyContainer: {
    padding: wp(8),
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    marginTop: hp(2),
    fontSize: rf(14),
    color: '#9E9E9E',
  },
  generateButton: {
    marginTop: hp(3),
    backgroundColor: Theme.colors.primary,
    paddingHorizontal: wp(6),
    paddingVertical: hp(1.5),
    borderRadius: rf(12),
  },
  generateButtonText: {
    fontSize: rf(14),
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
});

