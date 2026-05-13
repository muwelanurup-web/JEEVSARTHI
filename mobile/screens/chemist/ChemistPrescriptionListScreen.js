import React, { useState } from 'react';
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
import { Theme } from '../../constants/Theme';
import { useNavigation, useRoute } from '@react-navigation/native';
import { chemistAPI } from '../../config/api';
import { wp, hp, rf } from '../../utils/responsive';

export default function ChemistPrescriptionListScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { animal, farmer, prescriptions: initialPrescriptions, qrCode } = route.params || {};
  const [prescriptions, setPrescriptions] = useState(initialPrescriptions || []);
  const [processingId, setProcessingId] = useState(null);

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const handleMarkDone = async (prescriptionId) => {
    Alert.alert(
      'Confirm Dispense',
      'Have you given all medicines to the farmer?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Yes, Mark Done',
          onPress: async () => {
            try {
              setProcessingId(prescriptionId);
              const response = await chemistAPI.markChemistDone(prescriptionId);

              if (response.data.success) {
                Alert.alert('Success', 'Prescription marked as dispensed');
                // Update local state
                setPrescriptions(prev =>
                  prev.map(p =>
                    p._id === prescriptionId
                      ? { ...p, chemistStatus: 'DONE', status: response.data.data.status }
                      : p
                  )
                );
              } else {
                Alert.alert('Error', response.data.message || 'Failed to update prescription');
              }
            } catch (error) {
              Alert.alert(
                'Error',
                error.response?.data?.message || 'Failed to update prescription'
              );
            } finally {
              setProcessingId(null);
            }
          },
        },
      ]
    );
  };

  const pendingPrescriptions = prescriptions.filter(p => p.status === 'PENDING');

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#2E7D32', '#1976D2']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={rf(24)} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Prescriptions</Text>
          <TouchableOpacity 
            onPress={() => {
              // Navigate back to tab navigator's dashboard
              // Since ChemistDashboard is the first tab, navigating to ChemistMain will show it
              navigation.navigate('ChemistMain');
            }} 
            style={styles.dashboardButton}
          >
            <Ionicons name="home" size={rf(22)} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        {/* Animal & Farmer Info */}
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Ionicons name="paw" size={rf(20)} color={Theme.colors.primaryGreen} />
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Animal</Text>
              <Text style={styles.infoValue}>
                {animal?.name || 'N/A'} ({animal?.tagId || 'N/A'})
              </Text>
              <Text style={styles.infoSubValue}>
                {animal?.species || ''} {animal?.breed ? `- ${animal.breed}` : ''}
              </Text>
            </View>
          </View>
          <View style={styles.divider} />
          <View style={styles.infoRow}>
            <Ionicons name="person" size={rf(20)} color={Theme.colors.primaryGreen} />
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Farmer</Text>
              <Text style={styles.infoValue}>{farmer?.name || 'N/A'}</Text>
              {farmer?.phone && (
                <Text style={styles.infoSubValue}>{farmer.phone}</Text>
              )}
            </View>
          </View>
        </View>

        {/* Prescriptions List */}
        {pendingPrescriptions.length > 0 ? (
          <View style={styles.prescriptionsContainer}>
            <Text style={styles.sectionTitle}>
              Pending Prescriptions ({pendingPrescriptions.length})
            </Text>
            {pendingPrescriptions.map((prescription, index) => (
              <View key={prescription._id || index} style={styles.prescriptionCard}>
                <View style={styles.prescriptionHeader}>
                  <View style={styles.prescriptionHeaderLeft}>
                    <Text style={styles.prescriptionDate}>
                      {formatDate(prescription.createdAt)}
                    </Text>
                    <Text style={styles.prescriptionDisease}>{prescription.disease}</Text>
                    {prescription.vetId?.name && (
                      <Text style={styles.prescriptionVet}>By: {prescription.vetId.name}</Text>
                    )}
                  </View>
                </View>

                {prescription.diagnosis && (
                  <View style={styles.diagnosisSection}>
                    <Text style={styles.diagnosisLabel}>Diagnosis:</Text>
                    <Text style={styles.diagnosisText}>{prescription.diagnosis}</Text>
                  </View>
                )}

                {prescription.symptoms && prescription.symptoms.length > 0 && (
                  <View style={styles.symptomsSection}>
                    <Text style={styles.symptomsLabel}>Symptoms:</Text>
                    <Text style={styles.symptomsText}>
                      {prescription.symptoms.join(', ')}
                    </Text>
                  </View>
                )}

                {prescription.medicines && prescription.medicines.length > 0 && (
                  <View style={styles.medicinesSection}>
                    <Text style={styles.medicinesTitle}>Medicines:</Text>
                    {prescription.medicines.map((medicine, medIndex) => (
                      <View key={medIndex} style={styles.medicineItem}>
                        <View style={styles.medicineHeader}>
                          <Text style={styles.medicineName}>{medicine.name}</Text>
                          <Text style={styles.medicineQuantity}>Qty: {medicine.quantity}</Text>
                        </View>
                        <Text style={styles.medicineDetails}>
                          {medicine.dosage} - {medicine.days} days ({medicine.frequency})
                        </Text>
                        {medicine.notes && (
                          <Text style={styles.medicineNotes}>{medicine.notes}</Text>
                        )}
                      </View>
                    ))}
                  </View>
                )}

                {prescription.chemistStatus === 'NOT_DONE' && (
                  <TouchableOpacity
                    style={[
                      styles.markDoneButton,
                      processingId === prescription._id && styles.markDoneButtonDisabled,
                    ]}
                    onPress={() => handleMarkDone(prescription._id)}
                    disabled={processingId === prescription._id}
                  >
                    {processingId === prescription._id ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <>
                        <Ionicons name="checkmark-circle" size={rf(20)} color="#FFFFFF" />
                        <Text style={styles.markDoneButtonText}>Mark as Dispensed</Text>
                      </>
                    )}
                  </TouchableOpacity>
                )}

                {prescription.chemistStatus === 'DONE' && (
                  <View style={styles.doneBadge}>
                    <Ionicons name="checkmark-circle" size={rf(18)} color="#66BB6A" />
                    <Text style={styles.doneBadgeText}>Dispensed</Text>
                  </View>
                )}
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.emptyContainer}>
            <Ionicons name="checkmark-circle" size={rf(64)} color={Theme.colors.textSecondary} />
            <Text style={styles.emptyText}>No Pending Prescriptions</Text>
            <Text style={styles.emptySubtext}>
              All prescriptions for this animal have been dispensed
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
    paddingBottom: hp(2),
    paddingHorizontal: wp(4),
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    width: wp(10),
    height: wp(10),
    borderRadius: wp(5),
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: rf(20),
    fontWeight: 'bold',
    color: '#FFFFFF',
    flex: 1,
    textAlign: 'center',
  },
  dashboardButton: {
    width: wp(10),
    height: wp(10),
    borderRadius: wp(5),
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: wp(4),
    paddingBottom: hp(4),
  },
  infoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: rf(16),
    padding: wp(5),
    marginBottom: hp(3),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  infoRow: {
    flexDirection: 'row',
    gap: wp(4),
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: rf(12),
    color: Theme.colors.textSecondary,
    marginBottom: hp(0.25),
  },
  infoValue: {
    fontSize: rf(16),
    fontWeight: '600',
    color: Theme.colors.textPrimary,
  },
  infoSubValue: {
    fontSize: rf(13),
    color: Theme.colors.textSecondary,
    marginTop: hp(0.25),
  },
  divider: {
    height: 1,
    backgroundColor: '#E5E5E5',
    marginVertical: hp(2),
  },
  prescriptionsContainer: {
    gap: hp(2),
  },
  sectionTitle: {
    fontSize: rf(18),
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
    marginBottom: hp(1),
  },
  prescriptionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: rf(16),
    padding: wp(5),
    marginBottom: hp(2),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  prescriptionHeader: {
    marginBottom: hp(1.5),
  },
  prescriptionHeaderLeft: {
    gap: hp(0.5),
  },
  prescriptionDate: {
    fontSize: rf(12),
    fontWeight: '600',
    color: '#608a6b',
    textTransform: 'uppercase',
  },
  prescriptionDisease: {
    fontSize: rf(18),
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
  },
  prescriptionVet: {
    fontSize: rf(13),
    color: Theme.colors.textSecondary,
  },
  diagnosisSection: {
    marginBottom: hp(1.5),
    paddingBottom: hp(1.5),
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  diagnosisLabel: {
    fontSize: rf(13),
    fontWeight: '600',
    color: Theme.colors.textSecondary,
    marginBottom: hp(0.5),
  },
  diagnosisText: {
    fontSize: rf(14),
    color: Theme.colors.textPrimary,
    lineHeight: rf(20),
  },
  symptomsSection: {
    marginBottom: hp(1.5),
    paddingBottom: hp(1.5),
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  symptomsLabel: {
    fontSize: rf(13),
    fontWeight: '600',
    color: Theme.colors.textSecondary,
    marginBottom: hp(0.5),
  },
  symptomsText: {
    fontSize: rf(14),
    color: Theme.colors.textPrimary,
  },
  medicinesSection: {
    marginBottom: hp(2),
  },
  medicinesTitle: {
    fontSize: rf(16),
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
    marginBottom: hp(1),
  },
  medicineItem: {
    backgroundColor: '#F9F9F9',
    borderRadius: rf(8),
    padding: wp(3),
    marginBottom: hp(1),
  },
  medicineHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: hp(0.5),
  },
  medicineName: {
    fontSize: rf(15),
    fontWeight: '600',
    color: Theme.colors.textPrimary,
    flex: 1,
  },
  medicineQuantity: {
    fontSize: rf(13),
    fontWeight: '600',
    color: Theme.colors.primaryGreen,
  },
  medicineDetails: {
    fontSize: rf(13),
    color: Theme.colors.textSecondary,
    marginLeft: wp(2),
  },
  medicineNotes: {
    fontSize: rf(12),
    color: Theme.colors.textSecondary,
    marginTop: hp(0.5),
    marginLeft: wp(2),
    fontStyle: 'italic',
  },
  markDoneButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Theme.colors.primaryGreen,
    paddingVertical: hp(1.5),
    paddingHorizontal: wp(6),
    borderRadius: rf(12),
    gap: wp(2),
    marginTop: hp(1),
  },
  markDoneButtonDisabled: {
    opacity: 0.6,
  },
  markDoneButtonText: {
    color: '#FFFFFF',
    fontSize: rf(15),
    fontWeight: '600',
  },
  doneBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E8F5E9',
    paddingVertical: hp(1),
    paddingHorizontal: wp(4),
    borderRadius: rf(8),
    gap: wp(2),
    marginTop: hp(1),
  },
  doneBadgeText: {
    color: '#66BB6A',
    fontSize: rf(14),
    fontWeight: '600',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: hp(8),
  },
  emptyText: {
    fontSize: rf(18),
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
    marginTop: hp(2),
  },
  emptySubtext: {
    fontSize: rf(14),
    color: Theme.colors.textSecondary,
    textAlign: 'center',
    marginTop: hp(1),
    paddingHorizontal: wp(8),
  },
});

