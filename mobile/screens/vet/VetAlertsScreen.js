import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert as RNAlert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../../constants/Theme';
import { useNavigation } from '@react-navigation/native';
import { vetAPI } from '../../config/api';
import { wp, hp, rf } from '../../utils/responsive';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function VetAlertsScreen() {
  const navigation = useNavigation();
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('all'); // 'all', 'unread', 'read'

  useEffect(() => {
    loadAlerts();
  }, []);

  const loadAlerts = async () => {
    try {
      setLoading(true);
      // TODO: Add vet-specific alerts API endpoint
      // const response = await vetAPI.getAlerts();
      // if (response.data.success) {
      //   setAlerts(response.data.data || []);
      // }
      
      // Use vet-specific sample data
      setAlerts([
        {
          _id: '1',
          title: 'New FMD Vaccination Drive',
          message: 'Govt. policy update for your region. All cattle must be vaccinated by end of month. Please inform your farmers.',
          severity: 'high',
          readStatus: false,
          createdAt: new Date().toISOString(),
          type: 'policy',
          category: 'Government Policy',
        },
        {
          _id: '2',
          title: 'New Antibiotic Guidelines',
          message: 'Updated guidelines for antibiotic usage in livestock. Review the new withdrawal periods and dosage recommendations.',
          severity: 'high',
          readStatus: false,
          createdAt: new Date(Date.now() - 86400000).toISOString(),
          type: 'drug_advice',
          category: 'Drug Advice',
        },
        {
          _id: '3',
          title: 'Seasonal Disease Alert',
          message: 'Increased cases of Foot and Mouth Disease reported in your region. Take preventive measures and advise farmers.',
          severity: 'medium',
          readStatus: false,
          createdAt: new Date(Date.now() - 172800000).toISOString(),
          type: 'information',
          category: 'Information',
        },
        {
          _id: '4',
          title: 'New Drug Available',
          message: 'New veterinary drug "LivestockGuard Pro" approved for use. Check dosage and administration guidelines.',
          severity: 'low',
          readStatus: true,
          createdAt: new Date(Date.now() - 259200000).toISOString(),
          type: 'drug_advice',
          category: 'Drug Advice',
        },
        {
          _id: '5',
          title: 'Training Workshop',
          message: 'Upcoming workshop on "Modern Livestock Management" scheduled for next month. Registration open.',
          severity: 'low',
          readStatus: true,
          createdAt: new Date(Date.now() - 345600000).toISOString(),
          type: 'information',
          category: 'Information',
        },
      ]);
    } catch (error) {
      console.error('Error loading alerts:', error);
      setAlerts([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleMarkAsRead = async (alertId) => {
    try {
      // TODO: Add vet-specific mark as read API
      // await vetAPI.markAlertAsRead(alertId);
      
      // Update locally
      setAlerts((prevAlerts) =>
        prevAlerts.map((alert) =>
          alert._id === alertId
            ? { ...alert, readStatus: true, readAt: new Date().toISOString() }
            : alert
        )
      );
    } catch (error) {
      console.error('Error marking alert as read:', error);
      setAlerts((prevAlerts) =>
        prevAlerts.map((alert) =>
          alert._id === alertId
            ? { ...alert, readStatus: true, readAt: new Date().toISOString() }
            : alert
        )
      );
    }
  };

  const handleDeleteAlert = async (alertId) => {
    try {
      // TODO: Add vet-specific delete alert API
      // await vetAPI.deleteAlert(alertId);
      
      // Delete locally
      setAlerts((prevAlerts) => prevAlerts.filter((alert) => alert._id !== alertId));
    } catch (error) {
      console.error('Error deleting alert:', error);
      setAlerts((prevAlerts) => prevAlerts.filter((alert) => alert._id !== alertId));
    }
  };

  const confirmDeleteAlert = (alertId) => {
    RNAlert.alert(
      'Delete Alert',
      'Are you sure you want to delete this alert?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => handleDeleteAlert(alertId),
        },
      ],
      { cancelable: true }
    );
  };

  const getSeverityColor = (severity) => {
    switch (severity?.toLowerCase()) {
      case 'high':
        return '#ef4444';
      case 'medium':
        return '#f59e0b';
      case 'low':
        return '#16a34a';
      default:
        return '#6b7280';
    }
  };

  const getSeverityLabel = (severity) => {
    switch (severity?.toLowerCase()) {
      case 'high':
        return 'High';
      case 'medium':
        return 'Medium';
      case 'low':
        return 'Low';
      default:
        return 'Info';
    }
  };

  const getAlertIcon = (type) => {
    switch (type) {
      case 'policy':
        return 'megaphone';
      case 'drug_advice':
        return 'medical';
      case 'information':
        return 'information-circle';
      case 'training':
        return 'school';
      default:
        return 'notifications';
    }
  };

  const getCategoryColor = (type) => {
    switch (type) {
      case 'policy':
        return '#2563eb';
      case 'drug_advice':
        return '#9333ea';
      case 'information':
        return '#16a34a';
      case 'training':
        return '#f59e0b';
      default:
        return '#6b7280';
    }
  };

  const filteredAlerts = alerts.filter((alert) => {
    if (filter === 'unread') return !alert.readStatus;
    if (filter === 'read') return alert.readStatus;
    return true;
  });

  const unreadCount = alerts.filter((a) => !a.readStatus).length;

  const onRefresh = () => {
    setRefreshing(true);
    loadAlerts();
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
    });
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <ActivityIndicator size="large" color="#16a34a" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={rf(24)} color="#11182b" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Vet Insights & Alerts</Text>
          {unreadCount > 0 && (
            <View style={styles.headerBadge}>
              <Text style={styles.headerBadgeText}>{unreadCount} New</Text>
            </View>
          )}
        </View>
        <View style={{ width: 40 }} />
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          <TouchableOpacity
            style={[styles.filterTab, filter === 'all' && styles.filterTabActive]}
            onPress={() => setFilter('all')}
            activeOpacity={0.7}
          >
            <Text style={[styles.filterText, filter === 'all' && styles.filterTextActive]}>
              All
            </Text>
            <View style={[styles.filterBadge, filter === 'all' && styles.filterBadgeActive]}>
              <Text style={[styles.filterBadgeText, filter === 'all' && styles.filterBadgeTextActive]}>
                {alerts.length}
              </Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterTab, filter === 'unread' && styles.filterTabActive]}
            onPress={() => setFilter('unread')}
            activeOpacity={0.7}
          >
            <Text style={[styles.filterText, filter === 'unread' && styles.filterTextActive]}>
              Unread
            </Text>
            {unreadCount > 0 && (
              <View style={[styles.filterBadge, filter === 'unread' && styles.filterBadgeActive, styles.filterBadgeUnread]}>
                <Text style={[styles.filterBadgeText, filter === 'unread' && styles.filterBadgeTextActive]}>
                  {unreadCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterTab, filter === 'read' && styles.filterTabActive]}
            onPress={() => setFilter('read')}
            activeOpacity={0.7}
          >
            <Text style={[styles.filterText, filter === 'read' && styles.filterTextActive]}>
              Read
            </Text>
            <View style={[styles.filterBadge, filter === 'read' && styles.filterBadgeActive]}>
              <Text style={[styles.filterBadgeText, filter === 'read' && styles.filterBadgeTextActive]}>
                {alerts.length - unreadCount}
              </Text>
            </View>
          </TouchableOpacity>
        </ScrollView>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#16a34a']} />
        }
      >
        {filteredAlerts.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIconContainer}>
              <Ionicons name="notifications-off-outline" size={rf(64)} color="#d1d5db" />
            </View>
            <Text style={styles.emptyTitle}>
              {filter === 'unread' ? 'No Unread Alerts' : filter === 'read' ? 'No Read Alerts' : 'No Alerts'}
            </Text>
            <Text style={styles.emptySubtitle}>
              {filter === 'unread'
                ? 'You\'re all caught up!'
                : 'You\'ll see important vet insights and alerts here'}
            </Text>
          </View>
        ) : (
          filteredAlerts.map((alert) => (
            <View
              key={alert._id}
              style={[
                styles.alertCard,
                !alert.readStatus && styles.alertCardUnread,
              ]}
            >
              {/* Left Border Indicator */}
              <View style={[styles.alertBorder, { backgroundColor: getSeverityColor(alert.severity) }]} />
              
              <View style={styles.alertContent}>
                <View style={styles.alertHeader}>
                  <View style={styles.alertHeaderLeft}>
                    <View
                      style={[
                        styles.alertIconContainer,
                        { backgroundColor: `${getCategoryColor(alert.type)}15` },
                      ]}
                    >
                      <Ionicons
                        name={getAlertIcon(alert.type)}
                        size={rf(22)}
                        color={getCategoryColor(alert.type)}
                      />
                    </View>
                    <View style={styles.alertTitleContainer}>
                      {alert.category && (
                        <View style={styles.categoryRow}>
                          <View style={[styles.categoryDot, { backgroundColor: getCategoryColor(alert.type) }]} />
                          <Text style={[styles.alertCategory, { color: getCategoryColor(alert.type) }]}>
                            {alert.category}
                          </Text>
                        </View>
                      )}
                      <Text style={styles.alertTitle}>{alert.title}</Text>
                    </View>
                  </View>
                  {!alert.readStatus && (
                    <View style={styles.unreadIndicator} />
                  )}
                </View>

                <Text style={styles.alertMessage}>{alert.message}</Text>

                <View style={styles.alertFooter}>
                  <View style={styles.alertMeta}>
                    <Ionicons name="time-outline" size={rf(12)} color="#9ca3af" />
                    <Text style={styles.alertTime}>{formatTime(alert.createdAt)}</Text>
                    <View style={styles.metaDivider} />
                    <View
                      style={[
                        styles.severityBadge,
                        { backgroundColor: `${getSeverityColor(alert.severity)}15` },
                      ]}
                    >
                      <View style={[styles.severityDot, { backgroundColor: getSeverityColor(alert.severity) }]} />
                      <Text style={[styles.severityText, { color: getSeverityColor(alert.severity) }]}>
                        {getSeverityLabel(alert.severity)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.alertActions}>
                    {!alert.readStatus && (
                      <TouchableOpacity
                        style={styles.actionButton}
                        onPress={() => handleMarkAsRead(alert._id)}
                        activeOpacity={0.7}
                      >
                        <Ionicons name="checkmark-done" size={rf(16)} color="#16a34a" />
                        <Text style={styles.actionButtonText}>Mark Read</Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      style={[styles.actionButton, styles.deleteButton]}
                      onPress={() => confirmDeleteAlert(alert._id)}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="trash-outline" size={rf(16)} color="#ef4444" />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </View>
          ))
        )}

        {/* Bottom padding */}
        <View style={{ height: hp(4) }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    backgroundColor: '#ffffff',
    paddingTop: hp(2.5),
    paddingBottom: hp(2.5),
    paddingHorizontal: wp(4),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'flex-start',
    borderRadius: 20,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    gap: hp(0.5),
  },
  headerTitle: {
    fontSize: rf(20),
    fontWeight: '800',
    color: '#11182b',
    letterSpacing: -0.3,
  },
  headerBadge: {
    backgroundColor: '#ef4444',
    borderRadius: 12,
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.4),
  },
  headerBadgeText: {
    color: '#ffffff',
    fontSize: rf(10),
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  filterContainer: {
    backgroundColor: '#ffffff',
    paddingVertical: hp(1.5),
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  filterScroll: {
    paddingHorizontal: wp(4),
    gap: wp(2),
  },
  filterTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.5),
    borderRadius: 20,
    backgroundColor: '#f3f4f6',
    gap: wp(2),
    marginRight: wp(2),
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  filterTabActive: {
    backgroundColor: 'rgba(22, 163, 74, 0.1)',
    borderColor: '#16a34a',
  },
  filterText: {
    fontSize: rf(14),
    color: '#6b7280',
    fontWeight: '600',
  },
  filterTextActive: {
    color: '#16a34a',
    fontWeight: '700',
  },
  filterBadge: {
    backgroundColor: '#e5e7eb',
    borderRadius: 10,
    paddingHorizontal: wp(2.5),
    paddingVertical: hp(0.3),
    minWidth: wp(6),
    alignItems: 'center',
  },
  filterBadgeActive: {
    backgroundColor: '#16a34a',
  },
  filterBadgeUnread: {
    backgroundColor: '#ef4444',
  },
  filterBadgeText: {
    fontSize: rf(11),
    color: '#6b7280',
    fontWeight: '700',
  },
  filterBadgeTextActive: {
    color: '#ffffff',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: wp(4),
  },
  alertCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    marginBottom: hp(2.5),
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.06)',
    flexDirection: 'row',
  },
  alertCardUnread: {
    borderWidth: 2,
    borderColor: '#16a34a',
    backgroundColor: '#f0fdf4',
  },
  alertBorder: {
    width: wp(1.2),
    backgroundColor: '#16a34a',
  },
  alertContent: {
    flex: 1,
    padding: wp(4.5),
  },
  alertHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: hp(2),
  },
  alertHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flex: 1,
    gap: wp(3),
  },
  alertIconContainer: {
    width: wp(12),
    height: wp(12),
    borderRadius: wp(6),
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: hp(0.3),
  },
  alertTitleContainer: {
    flex: 1,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(1.5),
    marginBottom: hp(0.5),
  },
  categoryDot: {
    width: wp(2),
    height: wp(2),
    borderRadius: wp(1),
  },
  alertCategory: {
    fontSize: rf(10),
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  alertTitle: {
    fontSize: rf(17),
    fontWeight: '800',
    color: '#11182b',
    lineHeight: rf(24),
    letterSpacing: -0.3,
  },
  unreadIndicator: {
    width: wp(2.5),
    height: wp(2.5),
    borderRadius: wp(1.25),
    backgroundColor: '#16a34a',
    marginTop: hp(0.5),
  },
  alertMessage: {
    fontSize: rf(14.5),
    color: '#6b7280',
    lineHeight: rf(22),
    marginBottom: hp(2.5),
    fontWeight: '400',
  },
  alertFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: hp(1.5),
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  alertMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
    flex: 1,
  },
  alertTime: {
    fontSize: rf(12),
    color: '#9ca3af',
    fontWeight: '500',
  },
  metaDivider: {
    width: 1,
    height: hp(2),
    backgroundColor: '#e5e7eb',
  },
  severityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: wp(2.5),
    paddingVertical: hp(0.4),
    borderRadius: 12,
    gap: wp(1.5),
  },
  severityDot: {
    width: wp(2),
    height: wp(2),
    borderRadius: wp(1),
  },
  severityText: {
    fontSize: rf(11),
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  alertActions: {
    flexDirection: 'row',
    gap: wp(2),
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: wp(3.5),
    paddingVertical: hp(1.2),
    borderRadius: 14,
    backgroundColor: 'rgba(22, 163, 74, 0.1)',
    gap: wp(1.5),
    borderWidth: 1,
    borderColor: 'rgba(22, 163, 74, 0.2)',
  },
  deleteButton: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderColor: 'rgba(239, 68, 68, 0.2)',
    paddingHorizontal: wp(3.5),
  },
  actionButtonText: {
    fontSize: rf(12.5),
    color: '#16a34a',
    fontWeight: '700',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: hp(12),
    paddingHorizontal: wp(8),
  },
  emptyIconContainer: {
    width: wp(20),
    height: wp(20),
    borderRadius: wp(10),
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: hp(3),
  },
  emptyTitle: {
    fontSize: rf(20),
    fontWeight: '800',
    color: '#11182b',
    marginBottom: hp(1),
    letterSpacing: -0.3,
  },
  emptySubtitle: {
    fontSize: rf(14.5),
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: rf(22),
    fontWeight: '400',
  },
});
