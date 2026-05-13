import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../../constants/Theme';
import { useNavigation } from '@react-navigation/native';
import { wp, hp, rf } from '../../utils/responsive';
import { chemistAPI } from '../../config/api';

export default function ChemistPrescriptionHistoryScreen() {
  const navigation = useNavigation();
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadPrescriptions();
  }, []);

  const loadPrescriptions = async () => {
    try {
      setLoading(true);
      // Get all prescriptions that this chemist has dispensed
      const response = await chemistAPI.getPrescriptionHistory();
      if (response.data.success) {
        setPrescriptions(response.data.data || []);
      }
    } catch (error) {
      console.error('Error loading prescriptions:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadPrescriptions();
    setRefreshing(false);
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#2E7D32', '#1976D2']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <Text style={styles.headerTitle}>Prescription History</Text>
      </LinearGradient>

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={Theme.colors.primaryGreen} />
          </View>
        ) : prescriptions.length > 0 ? (
          <>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryTitle}>Prescription History</Text>
              <Text style={styles.summaryText}>
                Total Dispensed: {prescriptions.length}
              </Text>
              <Text style={styles.summarySubtext}>
                Showing all prescriptions you have dispensed
              </Text>
            </View>
            {prescriptions.map((prescription, index) => (
            <View key={prescription._id || index} style={styles.prescriptionCard}>
              <View style={styles.cardHeader}>
                <View style={styles.animalInfo}>
                  <Text style={styles.animalId}>
                    Animal ID: {prescription.animalId?.tagId || prescription.animalId?.pashuAadhaarId || 'N/A'}
                  </Text>
                  <Text style={styles.farmerName}>Farmer: {prescription.farmerId?.name || 'N/A'}</Text>
                  <Text style={styles.vetName}>Vet: {prescription.vetId?.name || 'N/A'}</Text>
                </View>
                <View style={styles.dateContainer}>
                  <Text style={styles.dateText}>{formatDate(prescription.createdAt)}</Text>
                </View>
              </View>

              {prescription.disease && (
                <View style={styles.diseaseContainer}>
                  <Ionicons name="bug-outline" size={rf(16)} color="#EF4444" />
                  <Text style={styles.diseaseText}>{prescription.disease}</Text>
                </View>
              )}

              {prescription.medicines && prescription.medicines.length > 0 && (
                <View style={styles.medicinesContainer}>
                  <Text style={styles.medicinesLabel}>Medicines:</Text>
                  {prescription.medicines.map((medicine, mIndex) => (
                    <Text key={mIndex} style={styles.medicineText}>
                      - {medicine.name} {medicine.dosage} ({medicine.days} days)
                    </Text>
                  ))}
                </View>
              )}

              {/* Status Badge */}
              <View style={styles.statusContainer}>
                {prescription.status === 'DISPENSED' ? (
                  <View style={[styles.statusBadge, styles.statusBadgeSuccess]}>
                    <Ionicons name="checkmark-circle" size={rf(14)} color="#10B981" />
                    <Text style={styles.statusBadgeText}>Completed</Text>
                  </View>
                ) : prescription.chemistStatus === 'DONE' && prescription.farmerStatus === 'NOT_DONE' ? (
                  <View style={[styles.statusBadge, styles.statusBadgeWarning]}>
                    <Ionicons name="time-outline" size={rf(14)} color="#F59E0B" />
                    <Text style={styles.statusBadgeText}>Waiting for Farmer</Text>
                  </View>
                ) : (
                  <View style={[styles.statusBadge, styles.statusBadgePending]}>
                    <Ionicons name="hourglass-outline" size={rf(14)} color="#EF4444" />
                    <Text style={styles.statusBadgeText}>Pending</Text>
                  </View>
                )}
              </View>

              {/* Dispensed Info */}
              {prescription.dispensedAt && (
                <View style={styles.dispensedInfo}>
                  <Ionicons name="checkmark-circle-outline" size={rf(14)} color={Theme.colors.primaryGreen} />
                  <Text style={styles.dispensedText}>
                    Dispensed on: {formatDate(prescription.dispensedAt)}
                  </Text>
                </View>
              )}

              <View style={styles.cardActions}>
                <TouchableOpacity
                  style={styles.viewButton}
                  onPress={() => {
                    navigation.navigate('PrescriptionDetail', {
                      prescriptionId: prescription._id,
                    });
                  }}
                >
                  <Text style={styles.viewButtonText}>VIEW DETAILS</Text>
                </TouchableOpacity>
              </View>
            </View>
            ))}
          </>
        ) : (
          <View style={styles.emptyContainer}>
            <Ionicons name="document-text-outline" size={rf(64)} color={Theme.colors.textSecondary} />
            <Text style={styles.emptyText}>No prescriptions found</Text>
            <Text style={styles.emptySubtext}>
              Prescriptions you dispense will appear here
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
    backgroundColor: '#F5F5F5',
  },
  header: {
    paddingTop: hp(6),
    paddingBottom: hp(3),
    paddingHorizontal: wp(4),
  },
  headerTitle: {
    fontSize: rf(20),
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: wp(4),
    paddingBottom: hp(10),
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: hp(10),
  },
  prescriptionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: rf(12),
    padding: wp(4),
    marginBottom: hp(2),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: hp(1.5),
  },
  animalInfo: {
    flex: 1,
  },
  animalId: {
    fontSize: rf(14),
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
    marginBottom: hp(0.5),
  },
  farmerName: {
    fontSize: rf(13),
    color: Theme.colors.textSecondary,
    marginBottom: hp(0.25),
  },
  vetName: {
    fontSize: rf(13),
    color: Theme.colors.textSecondary,
  },
  dateContainer: {
    alignItems: 'flex-end',
  },
  dateText: {
    fontSize: rf(12),
    color: Theme.colors.textSecondary,
  },
  diseaseContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
    marginBottom: hp(1),
    paddingVertical: hp(0.5),
    paddingHorizontal: wp(2),
    backgroundColor: '#FFF5F5',
    borderRadius: rf(6),
    alignSelf: 'flex-start',
  },
  diseaseText: {
    fontSize: rf(13),
    color: '#EF4444',
    fontWeight: '600',
  },
  medicinesContainer: {
    marginBottom: hp(1.5),
  },
  medicinesLabel: {
    fontSize: rf(13),
    fontWeight: '600',
    color: Theme.colors.textPrimary,
    marginBottom: hp(0.5),
  },
  medicineText: {
    fontSize: rf(12),
    color: Theme.colors.textSecondary,
    marginLeft: wp(2),
    marginBottom: hp(0.25),
  },
  statusContainer: {
    marginBottom: hp(1),
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
    paddingVertical: hp(0.5),
    paddingHorizontal: wp(3),
    borderRadius: rf(6),
    alignSelf: 'flex-start',
  },
  statusBadgeSuccess: {
    backgroundColor: '#D1FAE5',
  },
  statusBadgeWarning: {
    backgroundColor: '#FEF3C7',
  },
  statusBadgePending: {
    backgroundColor: '#FEE2E2',
  },
  statusBadgeText: {
    fontSize: rf(12),
    fontWeight: '600',
    color: Theme.colors.textPrimary,
  },
  dispensedInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
    marginBottom: hp(1),
    paddingVertical: hp(0.5),
    paddingHorizontal: wp(2),
    backgroundColor: '#F0FDF4',
    borderRadius: rf(6),
  },
  dispensedText: {
    fontSize: rf(12),
    color: Theme.colors.primaryGreen,
    fontWeight: '500',
  },
  cardActions: {
    flexDirection: 'row',
    gap: wp(2),
    marginTop: hp(1),
  },
  viewButton: {
    flex: 1,
    paddingVertical: hp(1),
    borderRadius: rf(8),
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
  },
  viewButtonText: {
    fontSize: rf(13),
    fontWeight: '600',
    color: Theme.colors.textPrimary,
  },
  dispenseButton: {
    flex: 1,
    paddingVertical: hp(1),
    borderRadius: rf(8),
    backgroundColor: Theme.colors.primaryGreen,
    alignItems: 'center',
  },
  dispenseButtonText: {
    fontSize: rf(13),
    fontWeight: '600',
    color: '#FFFFFF',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: hp(20),
  },
  emptyText: {
    fontSize: rf(18),
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
    marginTop: hp(2),
    marginBottom: hp(0.5),
  },
  emptySubtext: {
    fontSize: rf(14),
    color: Theme.colors.textSecondary,
    textAlign: 'center',
  },
  summaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: rf(12),
    padding: wp(4),
    marginBottom: hp(2),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  summaryTitle: {
    fontSize: rf(16),
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
    marginBottom: hp(0.5),
  },
  summaryText: {
    fontSize: rf(14),
    color: Theme.colors.textSecondary,
    marginBottom: hp(0.25),
  },
  summarySubtext: {
    fontSize: rf(12),
    color: Theme.colors.textSecondary,
    fontStyle: 'italic',
  },
});

