import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../../constants/Theme';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { farmerAPI } from '../../config/api';
import { wp, hp, rf } from '../../utils/responsive';

const FILTER_OPTIONS = [
  { id: 'all', label: 'All' },
  { id: 'overdose', label: 'Overdose' },
  { id: 'withdrawal', label: 'Withdrawal' },
  { id: 'highMRL', label: 'High MRL' },
  { id: 'amrRisk', label: 'AMR Risk' },
];

export default function FarmerAlertsScreen() {
  const navigation = useNavigation();
  const [alerts, setAlerts] = useState([]);
  const [filteredAlerts, setFilteredAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState('all');
  const [markingAlertId, setMarkingAlertId] = useState(null);

  useEffect(() => {
    loadAlerts();
  }, []);

  // Reload alerts when screen comes into focus (e.g., after viewing alert details)
  useFocusEffect(
    React.useCallback(() => {
      loadAlerts();
    }, [])
  );

  useEffect(() => {
    filterAlerts();
  }, [alerts, activeFilter]);

  const loadAlerts = async () => {
    try {
      setLoading(true);
      const response = await farmerAPI.getAlerts({ readStatus: false });
      if (response.data.success) {
        const alertsData = response.data.data || [];
        setAlerts(alertsData);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to load alerts. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadAlerts();
  };

  const filterAlerts = () => {
    if (activeFilter === 'all') {
      setFilteredAlerts(alerts);
      return;
    }

    const filtered = alerts.filter(alert => {
      const title = (alert.title || '').toLowerCase();
      const message = (alert.message || '').toLowerCase();
      
      switch (activeFilter) {
        case 'overdose':
          return title.includes('overdose') || message.includes('overdose');
        case 'withdrawal':
          return title.includes('withdrawal') || message.includes('withdrawal');
        case 'highMRL':
          return title.includes('mrl') || title.includes('high mrl') || message.includes('mrl');
        case 'amrRisk':
          return title.includes('amr') || title.includes('antimicrobial') || message.includes('amr');
        default:
          return true;
      }
    });
    
    setFilteredAlerts(filtered);
  };

  const getAlertTypeInfo = (alert) => {
    const title = (alert.title || '').toLowerCase();
    const type = alert.type || 'warning';
    
    // Determine alert category from title
    if (title.includes('amr') || title.includes('antimicrobial')) {
      return {
        label: 'AMR Risk Spike',
        color: '#EF4444', // Red
        borderColor: '#EF4444',
      };
    }
    if (title.includes('withdrawal')) {
      return {
        label: 'Withdrawal violation',
        color: '#F59E0B', // Amber
        borderColor: '#F59E0B',
      };
    }
    if (title.includes('mrl') || title.includes('high mrl')) {
      return {
        label: 'High MRL detected',
        color: '#F59E0B', // Amber
        borderColor: '#F59E0B',
      };
    }
    if (type === 'safe' || title.includes('healthy')) {
      return {
        label: 'Healthy Status Update',
        color: '#10B981', // Emerald
        borderColor: '#10B981',
      };
    }
    
    // Default based on type
    if (type === 'violation') {
      return {
        label: 'Violation Alert',
        color: '#EF4444',
        borderColor: '#EF4444',
      };
    }
    if (type === 'warning') {
      return {
        label: 'Warning Alert',
        color: '#F59E0B',
        borderColor: '#F59E0B',
      };
    }
    
    return {
      label: alert.title || 'Alert',
      color: '#6B7280',
      borderColor: '#6B7280',
    };
  };

const formatTimestamp = (date) => {
  if (!date) return 'Unknown';
  const dt = new Date(date);
  const time = dt
    .toLocaleString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })
    .replace(' ', '');
  const day = dt.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  return `${time} ${day}`;
};

  const getAnimalId = (alert) => {
    if (alert.animalId?.pashuAadhaarId) {
      return alert.animalId.pashuAadhaarId;
    }
    if (typeof alert.animalId === 'string') {
      return alert.animalId;
    }
    return 'N/A';
  };

  const getFarmerName = (alert) => {
    // Farmer name might be in metadata or we can get from user context
    return alert.metadata?.farmerName || 'N/A';
  };

  const getVetName = (alert) => {
    if (alert.treatmentId?.vetName) {
      return alert.treatmentId.vetName;
    }
    if (alert.metadata?.vetName) {
      return alert.metadata.vetName;
    }
    return 'N/A';
  };

  const getDrugName = (alert) => {
    if (alert.treatmentId?.medicine) {
      return alert.treatmentId.medicine;
    }
    if (alert.metadata?.drug) {
      return alert.metadata.drug;
    }
    if (alert.metadata?.medicine) {
      return alert.metadata.medicine;
    }
    return 'N/A';
  };

  // Get ML Prediction Data from Alert Metadata
  const getMLPredictionData = (alert) => {
    const metadata = alert.metadata || {};
    const mlPrediction = metadata.mlPrediction || {};
    
    return {
      hasMLPrediction: !!mlPrediction || !!metadata.withdrawalRange,
      withdrawalRange: mlPrediction.withdrawalRange || metadata.withdrawalRange || null,
      withdrawalDaysMin: mlPrediction.withdrawalDaysMin || metadata.withdrawalDaysMin || null,
      withdrawalDaysMax: mlPrediction.withdrawalDaysMax || metadata.withdrawalDaysMax || null,
      withdrawalEndDate: metadata.withdrawalEndDate || null,
      mrlRisk: mlPrediction.mrlRisk || metadata.mrlRisk || null,
      amuRisk: mlPrediction.amuRisk || metadata.amuRisk || null,
      mrlLimit: metadata.mrlLimit || null,
      mrlLimitUnit: metadata.mrlLimitUnit || null,
    };
  };

  // Format Withdrawal Period Display
  const formatWithdrawalPeriod = (alert) => {
    const mlData = getMLPredictionData(alert);
    
    if (mlData.withdrawalEndDate) {
      const endDate = new Date(mlData.withdrawalEndDate);
      const today = new Date();
      const daysRemaining = Math.ceil((endDate - today) / (1000 * 60 * 60 * 24));
      
      if (daysRemaining > 0) {
        return `${daysRemaining} दिन बाकी (${endDate.toLocaleDateString('hi-IN', { day: 'numeric', month: 'long', year: 'numeric' })})`;
      } else {
        return `समाप्त हो गया (${endDate.toLocaleDateString('hi-IN', { day: 'numeric', month: 'long', year: 'numeric' })})`;
      }
    }
    
    if (mlData.withdrawalDaysMax) {
      return `${mlData.withdrawalDaysMin || mlData.withdrawalDaysMax}-${mlData.withdrawalDaysMax} दिन`;
    }
    
    return null;
  };

  // Get Risk Badge Info
  const getRiskBadgeInfo = (riskLevel) => {
    if (!riskLevel) return null;
    
    const risk = riskLevel.toLowerCase();
    if (risk === 'critical') {
      return { label: 'Critical Risk', color: '#DC2626', bgColor: '#FEE2E2' };
    }
    if (risk === 'high') {
      return { label: 'High Risk', color: '#EA580C', bgColor: '#FFEDD5' };
    }
    if (risk === 'medium') {
      return { label: 'Medium Risk', color: '#F59E0B', bgColor: '#FEF3C7' };
    }
    if (risk === 'low') {
      return { label: 'Low Risk', color: '#10B981', bgColor: '#D1FAE5' };
    }
    return null;
  };

  const handleViewCase = (alert) => {
    // Navigate to alert details - alert will be automatically marked as read when viewed
    navigation.navigate('FarmerAlertDetails', { alert });
    // Alert will automatically disappear from list when user comes back
    // because only unread alerts are shown (readStatus: false filter)
  };

  const handleMarkAsRead = async (alertId) => {
    try {
      setMarkingAlertId(alertId);
      await farmerAPI.markAlertAsRead(alertId);
      // Remove alert from list immediately - it will be filtered out since we only show unread alerts
      setAlerts((prev) => prev.filter((alert) => alert._id !== alertId));
    } catch (error) {
      Alert.alert('Error', 'Failed to mark alert as read. Please try again.');
    } finally {
      setMarkingAlertId(null);
    }
  };

  if (loading && !refreshing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Theme.colors.primaryGreen} />
        <Text style={styles.loadingText}>Loading alerts...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backButton}
            activeOpacity={0.7}
          >
            <Ionicons name="arrow-back" size={rf(24)} color={Theme.colors.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Alerts</Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.headerIconButton} activeOpacity={0.7}>
            <Ionicons name="filter-outline" size={rf(20)} color={Theme.colors.textPrimary} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerIconButton} activeOpacity={0.7}>
            <Ionicons name="swap-vertical-outline" size={rf(20)} color={Theme.colors.textPrimary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Filter Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterContainer}
        contentContainerStyle={styles.filterContent}
      >
        {FILTER_OPTIONS.map((filter) => (
          <TouchableOpacity
            key={filter.id}
            style={[
              styles.filterChip,
              activeFilter === filter.id && styles.filterChipActive,
            ]}
            onPress={() => setActiveFilter(filter.id)}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.filterChipText,
                activeFilter === filter.id && styles.filterChipTextActive,
              ]}
            >
              {filter.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Alerts List */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[Theme.colors.primaryGreen]}
            tintColor={Theme.colors.primaryGreen}
          />
        }
      >
        {filteredAlerts.length > 0 ? (
          filteredAlerts.map((alert) => {
            const typeInfo = getAlertTypeInfo(alert);
            const mlData = getMLPredictionData(alert);
            const withdrawalPeriod = formatWithdrawalPeriod(alert);
            const medicineName = getDrugName(alert);
            
            return (
              <View
                key={alert._id}
                style={[
                  styles.alertCard,
                  { borderLeftColor: typeInfo.borderColor },
                ]}
              >
                <View style={styles.alertContent}>
                  {/* Alert Title */}
                  <View style={styles.alertHeader}>
                    <Text style={[styles.alertType, { color: typeInfo.color }]}>
                      {alert.title || typeInfo.label}
                    </Text>
                    {alert.severity === 'critical' && (
                      <View style={styles.criticalBadge}>
                        <Ionicons name="alert-circle" size={rf(14)} color="#FFFFFF" />
                        <Text style={styles.criticalBadgeText}>Critical</Text>
                      </View>
                    )}
                  </View>
                  
                  {/* Alert Message */}
                  <Text style={styles.alertMessage}>{alert.message}</Text>

                  {/* ML Prediction Details */}
                  {mlData.hasMLPrediction && (
                    <View style={styles.mlPredictionCard}>
                      <View style={styles.mlPredictionHeader}>
                        <Ionicons name="analytics" size={rf(16)} color={Theme.colors.techBlue} />
                        <Text style={styles.mlPredictionTitle}>AI Model Prediction</Text>
                      </View>
                      
                      {/* Withdrawal Period Info */}
                      {mlData.withdrawalRange && (
                        <View style={styles.mlInfoRow}>
                          <View style={styles.mlInfoIcon}>
                            <Ionicons name="timer-outline" size={rf(18)} color="#F59E0B" />
                          </View>
                          <View style={styles.mlInfoContent}>
                            <Text style={styles.mlInfoLabel}>Withdrawal Period (वापसी अवधि)</Text>
                            <Text style={styles.mlInfoValue}>
                              {mlData.withdrawalRange.replace('_days', ' दिन')}
                              {mlData.withdrawalDaysMin && mlData.withdrawalDaysMax && (
                                <Text style={styles.mlInfoSubtext}>
                                  {' '}({mlData.withdrawalDaysMin}-{mlData.withdrawalDaysMax} दिन)
                                </Text>
                              )}
                            </Text>
                            {withdrawalPeriod && (
                              <Text style={styles.mlInfoTime}>{withdrawalPeriod}</Text>
                            )}
                          </View>
                        </View>
                      )}
                      
                      {/* MRL Risk */}
                      {mlData.mrlRisk && getRiskBadgeInfo(mlData.mrlRisk) && (
                        <View style={styles.mlInfoRow}>
                          <View style={[styles.mlInfoIcon, { backgroundColor: `${getRiskBadgeInfo(mlData.mrlRisk).color}20` }]}>
                            <Ionicons name="flask-outline" size={rf(18)} color={getRiskBadgeInfo(mlData.mrlRisk).color} />
                          </View>
                          <View style={styles.mlInfoContent}>
                            <Text style={styles.mlInfoLabel}>MRL Risk (अवशेष स्तर जोखिम)</Text>
                            <View style={[styles.riskBadge, { backgroundColor: getRiskBadgeInfo(mlData.mrlRisk).bgColor }]}>
                              <Text style={[styles.riskBadgeText, { color: getRiskBadgeInfo(mlData.mrlRisk).color }]}>
                                {getRiskBadgeInfo(mlData.mrlRisk).label}
                              </Text>
                            </View>
                            {mlData.mrlLimit && (
                              <Text style={styles.mlInfoSubtext}>
                                Limit: {mlData.mrlLimit} {mlData.mrlLimitUnit || 'mg/kg'}
                              </Text>
                            )}
                          </View>
                        </View>
                      )}
                      
                      {/* AMU Risk */}
                      {mlData.amuRisk && getRiskBadgeInfo(mlData.amuRisk) && (
                        <View style={styles.mlInfoRow}>
                          <View style={[styles.mlInfoIcon, { backgroundColor: `${getRiskBadgeInfo(mlData.amuRisk).color}20` }]}>
                            <Ionicons name="medical-outline" size={rf(18)} color={getRiskBadgeInfo(mlData.amuRisk).color} />
                          </View>
                          <View style={styles.mlInfoContent}>
                            <Text style={styles.mlInfoLabel}>AMU Risk (एंटीमाइक्रोबियल उपयोग जोखिम)</Text>
                            <View style={[styles.riskBadge, { backgroundColor: getRiskBadgeInfo(mlData.amuRisk).bgColor }]}>
                              <Text style={[styles.riskBadgeText, { color: getRiskBadgeInfo(mlData.amuRisk).color }]}>
                                {getRiskBadgeInfo(mlData.amuRisk).label}
                              </Text>
                            </View>
                            <Text style={styles.mlInfoSubtext}>
                              Antimicrobial resistance risk detected
                            </Text>
                          </View>
                        </View>
                      )}
                    </View>
                  )}

                  {/* Basic Alert Details */}
                  <View style={styles.alertDetails}>
                    {medicineName !== 'N/A' && (
                      <View style={styles.alertDetailRow}>
                        <Ionicons name="medical" size={rf(16)} color={Theme.colors.textSecondary} />
                        <Text style={styles.alertDetailLabel}>
                          Medicine: <Text style={styles.alertDetailValue}>{medicineName}</Text>
                        </Text>
                      </View>
                    )}
                    <View style={styles.alertDetailRow}>
                      <Ionicons name="paw" size={rf(16)} color={Theme.colors.textSecondary} />
                      <Text style={styles.alertDetailLabel}>
                        Animal ID: <Text style={styles.alertDetailValue}>{getAnimalId(alert)}</Text>
                      </Text>
                    </View>
                  </View>

                  {/* Action Required Banner */}
                  {alert.actionRequired && (
                    <View style={styles.actionRequiredBanner}>
                      <Ionicons name="warning" size={rf(16)} color="#F59E0B" />
                      <Text style={styles.actionRequiredText}>
                        Action Required: कृपया दूध/मांस बेचने से पहले withdrawal period पूरा होने का इंतजार करें
                      </Text>
                    </View>
                  )}

                  {/* Footer */}
                  <View style={styles.alertFooter}>
                    <View>
                      <Text style={styles.alertTimestamp}>
                        {formatTimestamp(alert.createdAt)}
                      </Text>
                      <Text
                        style={[
                          styles.alertStatus,
                          alert.readStatus ? styles.alertStatusRead : styles.alertStatusUnread,
                        ]}
                      >
                        {alert.readStatus ? 'Read' : 'Unread'}
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={styles.viewCaseButton}
                      onPress={() => handleViewCase(alert)}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="eye-outline" size={rf(14)} color="#FFFFFF" />
                      <Text style={styles.viewCaseButtonText}>View Details</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            );
          })
        ) : (
          <View style={styles.emptyState}>
            <Ionicons name="notifications-off-outline" size={rf(64)} color={Theme.colors.textSecondary} />
            <Text style={styles.emptyText}>No alerts found</Text>
            <Text style={styles.emptySubtext}>
              {activeFilter !== 'all' 
                ? `No ${FILTER_OPTIONS.find(f => f.id === activeFilter)?.label} alerts`
                : 'You have no alerts at this time'}
            </Text>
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Theme.colors.backgroundLight,
  },
  loadingText: {
    marginTop: Theme.spacing.md,
    fontSize: rf(Theme.typography.fontSize.md),
    color: Theme.colors.textSecondary,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: wp(4),
    paddingVertical: hp(2),
    backgroundColor: Theme.colors.background,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(4),
  },
  backButton: {
    padding: wp(1),
  },
  headerTitle: {
    fontSize: rf(20),
    fontWeight: '700',
    color: Theme.colors.textPrimary,
  },
  headerRight: {
    flexDirection: 'row',
    gap: wp(2),
  },
  headerIconButton: {
    width: wp(10),
    height: wp(10),
    borderRadius: wp(5),
    backgroundColor: Theme.colors.backgroundLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterContainer: {
    maxHeight: hp(8),
    backgroundColor: Theme.colors.background,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border,
  },
  filterContent: {
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.5),
    gap: wp(3),
  },
  filterChip: {
    paddingHorizontal: wp(4),
    paddingVertical: hp(0.8),
    borderRadius: rf(12),
    backgroundColor: Theme.colors.backgroundLight,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  filterChipActive: {
    backgroundColor: Theme.colors.techBlue,
    borderColor: Theme.colors.techBlue,
  },
  filterChipText: {
    fontSize: rf(14),
    fontWeight: '500',
    color: Theme.colors.textPrimary,
  },
  filterChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: wp(4),
    paddingBottom: hp(4),
  },
  alertCard: {
    backgroundColor: Theme.colors.background,
    borderRadius: rf(16),
    marginBottom: hp(2),
    borderLeftWidth: 4,
    ...Theme.shadows.md,
  },
  alertContent: {
    padding: wp(4),
    gap: hp(1),
  },
  alertType: {
    fontSize: rf(14),
    fontWeight: '700',
    marginBottom: hp(0.5),
  },
  alertDetails: {
    gap: hp(0.5),
  },
  alertDetailLabel: {
    fontSize: rf(14),
    color: Theme.colors.textSecondary,
    lineHeight: rf(20),
  },
  alertDetailValue: {
    fontSize: rf(16),
    fontWeight: '700',
    color: Theme.colors.textPrimary,
  },
  alertFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: hp(1),
    paddingTop: hp(1),
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
  },
  alertTimestamp: {
    fontSize: rf(12),
    color: Theme.colors.textSecondary,
  },
  alertStatus: {
    fontSize: rf(12),
    fontWeight: '600',
    marginTop: hp(0.25),
  },
  alertStatusRead: {
    color: Theme.colors.success,
  },
  alertStatusUnread: {
    color: Theme.colors.danger,
  },
  viewCaseButton: {
    paddingHorizontal: wp(4),
    paddingVertical: hp(0.8),
    borderRadius: rf(8),
    backgroundColor: Theme.colors.techBlue,
  },
  viewCaseButtonText: {
    fontSize: rf(14),
    fontWeight: '600',
    color: '#FFFFFF',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: rf(8),
    paddingVertical: hp(0.8),
    backgroundColor: Theme.colors.techBlue,
  },
  actionButtonDisabled: {
    opacity: 0.6,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: rf(13),
    fontWeight: '600',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: hp(10),
    gap: hp(1),
  },
  emptyText: {
    fontSize: rf(18),
    fontWeight: '600',
    color: Theme.colors.textPrimary,
  },
  emptySubtext: {
    fontSize: rf(14),
    color: Theme.colors.textSecondary,
    textAlign: 'center',
  },
  alertHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: hp(0.5),
  },
  criticalBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DC2626',
    paddingHorizontal: wp(2.5),
    paddingVertical: hp(0.4),
    borderRadius: rf(6),
  },
  criticalBadgeText: {
    color: '#FFFFFF',
    fontSize: rf(10),
    fontWeight: '700',
  },
  alertMessage: {
    fontSize: rf(14),
    color: Theme.colors.textPrimary,
    lineHeight: rf(20),
    marginBottom: hp(1),
  },
  mlPredictionCard: {
    backgroundColor: '#F0F9FF',
    borderRadius: rf(12),
    padding: wp(3),
    marginBottom: hp(1),
    borderWidth: 1,
    borderColor: '#E0F2FE',
  },
  mlPredictionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
    marginBottom: hp(1),
  },
  mlPredictionTitle: {
    fontSize: rf(14),
    fontWeight: '700',
    color: Theme.colors.textPrimary,
  },
  mlInfoRow: {
    flexDirection: 'row',
    gap: wp(2.5),
    marginBottom: hp(1),
  },
  mlInfoIcon: {
    width: wp(9),
    height: wp(9),
    borderRadius: wp(4.5),
    backgroundColor: '#E0F2FE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  mlInfoContent: {
    flex: 1,
  },
  mlInfoLabel: {
    fontSize: rf(12),
    color: Theme.colors.textSecondary,
    marginBottom: hp(0.3),
  },
  mlInfoValue: {
    fontSize: rf(15),
    fontWeight: '700',
    color: Theme.colors.textPrimary,
  },
  mlInfoSubtext: {
    fontSize: rf(12),
    color: Theme.colors.textSecondary,
    marginTop: hp(0.2),
  },
  mlInfoTime: {
    fontSize: rf(12),
    color: '#F59E0B',
    fontWeight: '600',
    marginTop: hp(0.2),
  },
  riskBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: wp(2.5),
    paddingVertical: hp(0.3),
    borderRadius: rf(6),
    marginTop: hp(0.3),
  },
  riskBadgeText: {
    fontSize: rf(11),
    fontWeight: '700',
  },
  alertDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
    marginBottom: hp(0.5),
  },
  actionRequiredBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: wp(2),
    backgroundColor: '#FFFBEB',
    padding: wp(3),
    borderRadius: rf(8),
    borderLeftWidth: 3,
    borderLeftColor: '#F59E0B',
    marginBottom: hp(1),
  },
  actionRequiredText: {
    flex: 1,
    fontSize: rf(12),
    color: '#92400E',
    lineHeight: rf(18),
  },
});

