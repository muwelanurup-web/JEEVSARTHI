import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Theme } from '../../constants/Theme';
import { Card } from '../../components/common/Card';
import { useNavigation } from '@react-navigation/native';
import { farmerAPI } from '../../config/api';
import { Ionicons } from '@expo/vector-icons';

export default function AlertsListScreen() {
  const navigation = useNavigation();
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [markingAlertId, setMarkingAlertId] = useState(null);
  const [deletingAlertId, setDeletingAlertId] = useState(null);

  useEffect(() => {
    loadAlerts();
  }, []);

  const loadAlerts = async () => {
    try {
      const response = await farmerAPI.getAlerts();
      if (response.data.success) {
        setAlerts(response.data.data || []);
      }
    } catch (error) {
      console.error('Error loading alerts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (alertId) => {
    try {
      setMarkingAlertId(alertId);
      await farmerAPI.markAlertAsRead(alertId);
      setAlerts((prevAlerts) =>
        prevAlerts.map((alert) =>
          alert._id === alertId
            ? { ...alert, readStatus: true, readAt: new Date().toISOString() }
            : alert
        )
      );
    } catch (error) {
      console.error('Error marking alert as read:', error);
    } finally {
      setMarkingAlertId(null);
    }
  };

  const handleDeleteAlert = async (alertId) => {
    try {
      setDeletingAlertId(alertId);
      const response = await farmerAPI.deleteAlert(alertId);
      if (response.data.success) {
        setAlerts((prevAlerts) => prevAlerts.filter((alert) => alert._id !== alertId));
      }
    } catch (error) {
      console.error('Error deleting alert:', error);
    } finally {
      setDeletingAlertId(null);
    }
  };

  const confirmDeleteAlert = (alertId) => {
    Alert.alert(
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
        return Theme.colors.danger;
      case 'medium':
        return Theme.colors.warning;
      case 'low':
        return Theme.colors.success;
      default:
        return Theme.colors.textSecondary;
    }
  };

  const getSeverityLabel = (severity) => {
    switch (severity?.toLowerCase()) {
      case 'high':
        return 'Violation';
      case 'medium':
        return 'Warning';
      case 'low':
        return 'Safe';
      default:
        return 'Info';
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Alerts</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {alerts.length > 0 ? (
          alerts.map((alert) => (
            <Card
              key={alert._id}
              style={[
                styles.alertCard,
                {
                  borderLeftColor: getSeverityColor(alert.severity),
                },
              ]}
            >
              <View style={styles.alertHeader}>
                <View
                  style={[
                    styles.severityBadge,
                    { backgroundColor: getSeverityColor(alert.severity) },
                  ]}
                >
                  <Text style={styles.severityText}>
                    {getSeverityLabel(alert.severity)}
                  </Text>
                </View>
                <Text style={styles.timestamp}>
                  {new Date(alert.createdAt).toLocaleDateString()}
                </Text>
              </View>

              <Text style={styles.alertTitle}>{alert.title || 'Alert'}</Text>
              <Text style={styles.alertMessage}>{alert.message}</Text>

              <View style={styles.alertDetails}>
                <Text
                  style={[
                    styles.readStatus,
                    alert.readStatus ? styles.readStatusRead : styles.readStatusUnread,
                  ]}
                >
                  {alert.readStatus ? 'Read' : 'Unread'}
                </Text>
                {alert.animalId && (
                  <Text style={styles.detailText}>Animal ID: {alert.animalId}</Text>
                )}
                {alert.drug && (
                  <Text style={styles.detailText}>Drug: {alert.drug}</Text>
                )}
                {alert.farmer && (
                  <Text style={styles.detailText}>Farmer: {alert.farmer}</Text>
                )}
                {alert.vet && (
                  <Text style={styles.detailText}>Vet: {alert.vet}</Text>
                )}
              </View>

              <View style={styles.actionRow}>
                <TouchableOpacity
                  style={[
                    styles.actionButton,
                    (alert.readStatus || markingAlertId === alert._id) && styles.actionButtonDisabled,
                  ]}
                  onPress={() => handleMarkAsRead(alert._id)}
                  disabled={alert.readStatus || markingAlertId === alert._id}
                >
                  {markingAlertId === alert._id ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Ionicons name="checkmark-done-outline" size={16} color="#FFFFFF" />
                      <Text style={styles.actionButtonText}>
                        {alert.readStatus ? 'Read' : 'Mark Read'}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.actionButton,
                    styles.deleteButton,
                    deletingAlertId === alert._id && styles.actionButtonDisabled,
                  ]}
                  onPress={() => confirmDeleteAlert(alert._id)}
                  disabled={deletingAlertId === alert._id}
                >
                  {deletingAlertId === alert._id ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Ionicons name="trash-outline" size={16} color="#FFFFFF" />
                      <Text style={styles.deleteButtonText}>Delete</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </Card>
          ))
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🔔</Text>
            <Text style={styles.emptyText}>No alerts at this time</Text>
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Theme.spacing.md,
    backgroundColor: Theme.colors.background,
    ...Theme.shadows.sm,
  },
  backButton: {
    fontSize: Theme.typography.fontSize.md,
    color: Theme.colors.techBlue,
  },
  title: {
    fontSize: Theme.typography.fontSize.xl,
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
  },
  scrollView: {
    flex: 1,
  },
  alertCard: {
    margin: Theme.spacing.md,
    marginBottom: Theme.spacing.sm,
    borderLeftWidth: 4,
  },
  alertHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Theme.spacing.sm,
  },
  severityBadge: {
    paddingHorizontal: Theme.spacing.sm,
    paddingVertical: 4,
    borderRadius: Theme.borderRadius.sm,
  },
  severityText: {
    color: '#FFFFFF',
    fontSize: Theme.typography.fontSize.xs,
    fontWeight: '600',
  },
  timestamp: {
    fontSize: Theme.typography.fontSize.xs,
    color: Theme.colors.textSecondary,
  },
  alertTitle: {
    fontSize: Theme.typography.fontSize.lg,
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
    marginBottom: Theme.spacing.xs,
  },
  alertMessage: {
    fontSize: Theme.typography.fontSize.md,
    color: Theme.colors.textSecondary,
    marginBottom: Theme.spacing.md,
  },
  alertDetails: {
    marginBottom: Theme.spacing.md,
  },
  detailText: {
    fontSize: Theme.typography.fontSize.sm,
    color: Theme.colors.textSecondary,
    marginBottom: Theme.spacing.xs,
  },
  readStatus: {
    fontSize: Theme.typography.fontSize.xs,
    fontWeight: '600',
    marginBottom: Theme.spacing.xs,
  },
  readStatusRead: {
    color: Theme.colors.success,
  },
  readStatusUnread: {
    color: Theme.colors.danger,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Theme.spacing.sm,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Theme.colors.techBlue,
    paddingVertical: Theme.spacing.sm,
    borderRadius: Theme.borderRadius.md,
  },
  actionButtonDisabled: {
    opacity: 0.5,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: Theme.typography.fontSize.sm,
    fontWeight: '600',
  },
  deleteButton: {
    backgroundColor: Theme.colors.danger,
  },
  deleteButtonText: {
    color: '#FFFFFF',
    fontSize: Theme.typography.fontSize.sm,
    fontWeight: '600',
  },
  viewButton: {
    backgroundColor: Theme.colors.techBlue,
    padding: Theme.spacing.sm,
    borderRadius: Theme.borderRadius.md,
    alignItems: 'center',
  },
  viewButtonText: {
    color: '#FFFFFF',
    fontSize: Theme.typography.fontSize.sm,
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: Theme.spacing['2xl'],
    marginTop: Theme.spacing.xl,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: Theme.spacing.md,
  },
  emptyText: {
    fontSize: Theme.typography.fontSize.md,
    color: Theme.colors.textSecondary,
  },
});

