import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
  Share,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Theme } from '../../constants/Theme';
import { useNavigation, useRoute } from '@react-navigation/native';
import { prescriptionAPI } from '../../config/api';
import { wp, hp, rf } from '../../utils/responsive';
import { useAuth } from '../../context/AuthContext';

export default function PrescriptionDetailScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { user } = useAuth();
  const { prescriptionId, prescription } = route.params || {};
  
  const [prescriptionData, setPrescriptionData] = useState(prescription || null);
  const [loading, setLoading] = useState(!prescription);
  const [calculating, setCalculating] = useState(false);

  useEffect(() => {
    if (!prescription && prescriptionId) {
      loadPrescription();
    } else if (prescription) {
      setPrescriptionData(prescription);
    }
  }, [prescriptionId, prescription]);

  const loadPrescription = async () => {
    if (!prescriptionId) return;
    setLoading(true);
    try {
      const response = await prescriptionAPI.getPrescriptionById(prescriptionId);
      if (response.data.success) {
        setPrescriptionData(response.data.data);
      } else {
        Alert.alert('Error', 'Failed to load prescription details');
        navigation.goBack();
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to load prescription details');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  const handleMarkDone = async () => {
    if (!prescriptionData || prescriptionData.status === 'DISPENSED') {
      Alert.alert('Info', 'Prescription already completed');
      return;
    }

    if (prescriptionData.chemistStatus !== 'DONE') {
      Alert.alert(
        'Pending',
        'Please visit the chemist first. Medicine has not been dispensed yet.',
        [{ text: 'OK' }]
      );
      return;
    }

    Alert.alert(
      'Confirm',
      'Have you received the medicines from the chemist?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Yes, Mark as Done',
          onPress: async () => {
            try {
              setCalculating(true);
              const response = await prescriptionAPI.markFarmerDone(prescriptionData._id);
              if (response.data.success) {
                Alert.alert('Success', 'Prescription marked as completed!', [
                  { text: 'OK', onPress: () => navigation.goBack() },
                ]);
              }
            } catch (error) {
              Alert.alert('Error', error.response?.data?.message || 'Failed to update prescription');
            } finally {
              setCalculating(false);
            }
          },
        },
      ]
    );
  };

  const calculateTotalQuantity = (medicine) => {
    const quantity = medicine.quantity || 0;
    const frequency = getFrequencyMultiplier(medicine.frequency);
    const days = medicine.days || 0;
    return quantity * frequency * days;
  };

  const getFrequencyMultiplier = (frequency) => {
    const freqMap = {
      once: 1,
      twice: 2,
      thrice: 3,
      'four times': 4,
      daily: 1,
    };
    return freqMap[frequency?.toLowerCase()] || 1;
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

  const formatDateTime = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusBadge = () => {
    if (!prescriptionData) return null;
    
    if (prescriptionData.status === 'DISPENSED') {
      return (
        <View style={[styles.statusBadge, styles.statusCompleted]}>
          <Ionicons name="checkmark-circle" size={rf(16)} color="#FFFFFF" />
          <Text style={styles.statusBadgeText}>Completed</Text>
        </View>
      );
    } else if (prescriptionData.chemistStatus === 'DONE' && prescriptionData.farmerStatus === 'NOT_DONE') {
      return (
        <View style={[styles.statusBadge, styles.statusReady]}>
          <Ionicons name="medical" size={rf(16)} color="#FFFFFF" />
          <Text style={styles.statusBadgeText}>Ready to Mark Done</Text>
        </View>
      );
    } else if (prescriptionData.chemistStatus === 'NOT_DONE') {
      return (
        <View style={[styles.statusBadge, styles.statusPending]}>
          <Ionicons name="time" size={rf(16)} color="#FFFFFF" />
          <Text style={styles.statusBadgeText}>Pending</Text>
        </View>
      );
    }
    return null;
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={rf(24)} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Prescription Details</Text>
          <View style={styles.backButton} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Theme.colors.primaryGreen} />
          <Text style={styles.loadingText}>Loading prescription details...</Text>
        </View>
      </View>
    );
  }

  if (!prescriptionData) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={rf(24)} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Prescription Details</Text>
          <View style={styles.backButton} />
        </View>
        <View style={styles.emptyContainer}>
          <Ionicons name="document-text-outline" size={rf(64)} color="#9CA3AF" />
          <Text style={styles.emptyText}>Prescription not found</Text>
        </View>
      </View>
    );
  }

  const animal = prescriptionData.animalId || {};
  const vet = prescriptionData.vetId || {};
  const chemist = prescriptionData.dispensedBy || {};
  const medicines = prescriptionData.medicines || [];

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient
        colors={['#2E7D32', '#1976D2']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={rf(24)} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Prescription Details</Text>
        <TouchableOpacity style={styles.backButton} onPress={() => Share.share({ message: 'Prescription Details' })}>
          <Ionicons name="share-outline" size={rf(24)} color="#FFFFFF" />
        </TouchableOpacity>
      </LinearGradient>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Status Badge */}
        {getStatusBadge() && (
          <View style={styles.statusContainer}>
            {getStatusBadge()}
          </View>
        )}

        {/* 1. Animal Information */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="paw" size={rf(20)} color={Theme.colors.primaryGreen} />
            <Text style={styles.cardTitle}>Animal Information</Text>
          </View>
          
          {animal.photo && (
            <Image source={{ uri: animal.photo }} style={styles.animalPhoto} />
          )}
          
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Animal Name/ID:</Text>
            <Text style={styles.infoValue}>
              {animal.animalName || animal.name || 'N/A'} / {animal.tagId || animal.pashuAadhaarId || 'N/A'}
            </Text>
          </View>
          
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Type/Breed:</Text>
            <Text style={styles.infoValue}>
              {animal.species || 'N/A'} – {animal.breed || 'N/A'}
            </Text>
          </View>
          
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Age:</Text>
            <Text style={styles.infoValue}>
              {animal.age || animal.approxAge || 'N/A'} {animal.age ? 'Years' : ''}
            </Text>
          </View>
          
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Owner:</Text>
            <Text style={styles.infoValue}>
              {prescriptionData.farmerId?.name || user?.name || 'N/A'}
            </Text>
          </View>
        </View>

        {/* 2. Prescription Basic Details */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="document-text" size={rf(20)} color={Theme.colors.primaryGreen} />
            <Text style={styles.cardTitle}>Prescription Information</Text>
          </View>
          
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Prescription ID:</Text>
            <Text style={styles.infoValue}>#{prescriptionData._id?.slice(-8) || 'N/A'}</Text>
          </View>
          
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Prescribed Date:</Text>
            <Text style={styles.infoValue}>{formatDate(prescriptionData.createdAt)}</Text>
          </View>
          
          {prescriptionData.completedAt && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Completed Date:</Text>
              <Text style={styles.infoValue}>{formatDate(prescriptionData.completedAt)}</Text>
            </View>
          )}
        </View>

        {/* 3. Doctor (Vet) Details */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="medical" size={rf(20)} color={Theme.colors.primaryGreen} />
            <Text style={styles.cardTitle}>Veterinarian Details</Text>
          </View>
          
          <View style={styles.vetInfoContainer}>
            {vet.name && (
              <View style={styles.vetDetailRow}>
                <Ionicons name="person-circle" size={rf(24)} color={Theme.colors.primaryGreen} />
                <View style={styles.vetDetailText}>
                  <Text style={styles.vetLabel}>Veterinarian Name</Text>
                  <Text style={styles.vetValue}>{vet.name}</Text>
                </View>
              </View>
            )}
            
            {vet.registrationNumber && (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Registration No.:</Text>
                <Text style={styles.infoValue}>{vet.registrationNumber}</Text>
              </View>
            )}
            
            {vet.clinicName && (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Clinic/Hospital:</Text>
                <Text style={styles.infoValue}>{vet.clinicName}</Text>
              </View>
            )}
          </View>
        </View>

        {/* 4. Disease / Diagnosis Section */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="alert-circle" size={rf(20)} color="#EF4444" />
            <Text style={styles.cardTitle}>Disease / Diagnosis</Text>
          </View>
          
          <View style={styles.diseaseContainer}>
            <Text style={styles.diseaseName}>{prescriptionData.disease || 'N/A'}</Text>
          </View>
          
          {prescriptionData.symptoms && prescriptionData.symptoms.length > 0 && (
            <View style={styles.symptomsContainer}>
              <Text style={styles.symptomsLabel}>Symptoms Observed:</Text>
              <View style={styles.symptomsList}>
                {prescriptionData.symptoms.map((symptom, index) => (
                  <View key={index} style={styles.symptomTag}>
                    <Ionicons name="radio-button-on" size={rf(12)} color="#EF4444" />
                    <Text style={styles.symptomText}>{symptom}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}
          
          {prescriptionData.diagnosis && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Diagnosis Notes:</Text>
              <Text style={styles.infoValue}>{prescriptionData.diagnosis}</Text>
            </View>
          )}
        </View>

        {/* 5. Medicines List (MOST IMPORTANT) */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="flask" size={rf(20)} color={Theme.colors.primaryGreen} />
            <Text style={styles.cardTitle}>Medicines ({medicines.length})</Text>
          </View>
          
          {medicines.map((medicine, index) => {
            const totalQty = calculateTotalQuantity(medicine);
            return (
              <View key={index} style={styles.medicineCard}>
                <View style={styles.medicineHeader}>
                  <View style={styles.medicineNumber}>
                    <Text style={styles.medicineNumberText}>{index + 1}</Text>
                  </View>
                  <Text style={styles.medicineName}>{medicine.name}</Text>
                </View>
                
                <View style={styles.medicineDetailsGrid}>
                  <View style={styles.medicineDetailItem}>
                    <Ionicons name="flask-outline" size={rf(16)} color="#6B7280" />
                    <Text style={styles.medicineDetailLabel}>Dosage</Text>
                    <Text style={styles.medicineDetailValue}>{medicine.dosage || 'N/A'}</Text>
                  </View>
                  
                  <View style={styles.medicineDetailItem}>
                    <Ionicons name="time-outline" size={rf(16)} color="#6B7280" />
                    <Text style={styles.medicineDetailLabel}>Frequency</Text>
                    <Text style={styles.medicineDetailValue}>
                      {medicine.frequency || 'N/A'} {medicine.frequency ? '/day' : ''}
                    </Text>
                  </View>
                  
                  <View style={styles.medicineDetailItem}>
                    <Ionicons name="calendar-outline" size={rf(16)} color="#6B7280" />
                    <Text style={styles.medicineDetailLabel}>Duration</Text>
                    <Text style={styles.medicineDetailValue}>{medicine.days || 'N/A'} days</Text>
                  </View>
                  
                  <View style={styles.medicineDetailItem}>
                    <Ionicons name="medical-outline" size={rf(16)} color="#6B7280" />
                    <Text style={styles.medicineDetailLabel}>Route</Text>
                    <Text style={styles.medicineDetailValue}>
                      {medicine.route || medicine.dosage?.includes('ml') ? 'IM/IV' : medicine.dosage?.includes('mg') ? 'Oral' : 'N/A'}
                    </Text>
                  </View>
                </View>
                
                {/* 6. Total Required Quantity */}
                <View style={styles.totalQuantityContainer}>
                  <View style={styles.totalQuantityRow}>
                    <Text style={styles.totalQuantityLabel}>Total Required:</Text>
                    <Text style={styles.totalQuantityValue}>
                      {totalQty} {medicine.dosage?.split(' ')[1] || 'units'}
                    </Text>
                  </View>
                  <Text style={styles.totalQuantityFormula}>
                    ({medicine.quantity || 0} × {getFrequencyMultiplier(medicine.frequency)} times/day × {medicine.days || 0} days)
                  </Text>
                </View>
                
                {medicine.notes && (
                  <View style={styles.medicineNotes}>
                    <Ionicons name="information-circle" size={rf(16)} color="#10B981" />
                    <Text style={styles.medicineNotesText}>{medicine.notes}</Text>
                  </View>
                )}
              </View>
            );
          })}
        </View>

        {/* 7. Chemist Action Visibility */}
        {prescriptionData.chemistStatus === 'DONE' && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons name="checkmark-circle" size={rf(20)} color="#10B981" />
              <Text style={styles.cardTitle}>Dispensed Information</Text>
            </View>
            
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Chemist Status:</Text>
              <Text style={[styles.infoValue, styles.statusDispensed]}>Dispensed</Text>
            </View>
            
            {chemist.name && (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Dispensed By:</Text>
                <Text style={styles.infoValue}>{chemist.name}</Text>
              </View>
            )}
            
            {prescriptionData.dispensedAt && (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Dispensed Date:</Text>
                <Text style={styles.infoValue}>{formatDateTime(prescriptionData.dispensedAt)}</Text>
              </View>
            )}
          </View>
        )}

        {/* 8. Additional Notes */}
        {prescriptionData.notes && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons name="document-text-outline" size={rf(20)} color={Theme.colors.primaryGreen} />
              <Text style={styles.cardTitle}>Additional Notes</Text>
            </View>
            <Text style={styles.notesText}>{prescriptionData.notes}</Text>
          </View>
        )}

        {/* 9. Action Buttons */}
        {prescriptionData.status !== 'DISPENSED' && (
          <View style={styles.actionContainer}>
            {prescriptionData.chemistStatus === 'DONE' && prescriptionData.farmerStatus === 'NOT_DONE' && (
              <TouchableOpacity
                style={styles.actionButton}
                onPress={handleMarkDone}
                disabled={calculating}
              >
                {calculating ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <>
                    <Ionicons name="checkmark-circle" size={rf(20)} color="#FFFFFF" />
                    <Text style={styles.actionButtonText}>Mark as Done</Text>
                  </>
                )}
              </TouchableOpacity>
            )}
            
            {prescriptionData.chemistStatus === 'NOT_DONE' && (
              <View style={styles.infoBox}>
                <Ionicons name="information-circle" size={rf(20)} color="#F59E0B" />
                <Text style={styles.infoBoxText}>
                  Visit the chemist with this prescription to get your medicines dispensed.
                </Text>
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
    paddingTop: hp(4),
    paddingBottom: hp(2),
    paddingHorizontal: wp(4),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    width: rf(40),
    height: rf(40),
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: rf(18),
    fontWeight: '700',
    color: '#FFFFFF',
    flex: 1,
    textAlign: 'center',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: wp(4),
    paddingBottom: hp(4),
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: hp(2),
    fontSize: rf(14),
    color: '#6B7280',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    marginTop: hp(2),
    fontSize: rf(16),
    color: '#6B7280',
  },
  statusContainer: {
    marginBottom: hp(2),
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: hp(1.5),
    paddingHorizontal: wp(4),
    borderRadius: rf(12),
    gap: wp(2),
  },
  statusPending: {
    backgroundColor: '#F59E0B',
  },
  statusReady: {
    backgroundColor: '#10B981',
  },
  statusCompleted: {
    backgroundColor: '#059669',
  },
  statusBadgeText: {
    fontSize: rf(15),
    fontWeight: '700',
    color: '#FFFFFF',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: rf(16),
    padding: wp(4),
    marginBottom: hp(2),
    ...Theme.shadows.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
    marginBottom: hp(2),
    paddingBottom: hp(1.5),
    borderBottomWidth: 2,
    borderBottomColor: '#F3F4F6',
  },
  cardTitle: {
    fontSize: rf(18),
    fontWeight: '700',
    color: '#111813',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: hp(1.5),
    paddingBottom: hp(1),
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  infoLabel: {
    fontSize: rf(14),
    fontWeight: '600',
    color: '#6B7280',
    flex: 1,
  },
  infoValue: {
    fontSize: rf(14),
    fontWeight: '600',
    color: '#111813',
    flex: 1.5,
    textAlign: 'right',
  },
  animalPhoto: {
    width: '100%',
    height: hp(20),
    borderRadius: rf(12),
    marginBottom: hp(2),
    resizeMode: 'cover',
  },
  vetInfoContainer: {
    gap: hp(1.5),
  },
  vetDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(3),
    marginBottom: hp(1.5),
  },
  vetDetailText: {
    flex: 1,
  },
  vetLabel: {
    fontSize: rf(12),
    color: '#6B7280',
    marginBottom: hp(0.3),
  },
  vetValue: {
    fontSize: rf(16),
    fontWeight: '700',
    color: '#111813',
  },
  diseaseContainer: {
    backgroundColor: '#FEF2F2',
    padding: wp(4),
    borderRadius: rf(12),
    marginBottom: hp(2),
    borderLeftWidth: 4,
    borderLeftColor: '#EF4444',
  },
  diseaseName: {
    fontSize: rf(20),
    fontWeight: '700',
    color: '#DC2626',
  },
  symptomsContainer: {
    marginTop: hp(1),
  },
  symptomsLabel: {
    fontSize: rf(14),
    fontWeight: '600',
    color: '#111813',
    marginBottom: hp(1),
  },
  symptomsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: wp(2),
  },
  symptomTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.8),
    borderRadius: rf(20),
    gap: wp(1.5),
  },
  symptomText: {
    fontSize: rf(13),
    color: '#DC2626',
    fontWeight: '600',
  },
  medicineCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: rf(12),
    padding: wp(4),
    marginBottom: hp(2),
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  medicineHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
    marginBottom: hp(2),
  },
  medicineNumber: {
    width: rf(32),
    height: rf(32),
    borderRadius: rf(16),
    backgroundColor: Theme.colors.primaryGreen,
    justifyContent: 'center',
    alignItems: 'center',
  },
  medicineNumberText: {
    fontSize: rf(14),
    fontWeight: '700',
    color: '#FFFFFF',
  },
  medicineName: {
    fontSize: rf(18),
    fontWeight: '700',
    color: '#111813',
    flex: 1,
  },
  medicineDetailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: wp(2),
    marginBottom: hp(2),
  },
  medicineDetailItem: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    padding: wp(3),
    borderRadius: rf(8),
    alignItems: 'center',
  },
  medicineDetailLabel: {
    fontSize: rf(11),
    color: '#6B7280',
    marginTop: hp(0.5),
    marginBottom: hp(0.3),
  },
  medicineDetailValue: {
    fontSize: rf(14),
    fontWeight: '700',
    color: '#111813',
    textAlign: 'center',
  },
  totalQuantityContainer: {
    backgroundColor: '#ECFDF5',
    padding: wp(3),
    borderRadius: rf(8),
    marginBottom: hp(1.5),
    borderWidth: 2,
    borderColor: Theme.colors.primaryGreen,
  },
  totalQuantityRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalQuantityLabel: {
    fontSize: rf(14),
    fontWeight: '600',
    color: '#065F46',
  },
  totalQuantityValue: {
    fontSize: rf(18),
    fontWeight: '700',
    color: Theme.colors.primaryGreen,
  },
  totalQuantityFormula: {
    fontSize: rf(11),
    color: '#6B7280',
    marginTop: hp(0.5),
    fontStyle: 'italic',
  },
  medicineNotes: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: wp(2),
    backgroundColor: '#F0FDF4',
    padding: wp(3),
    borderRadius: rf(8),
    borderLeftWidth: 3,
    borderLeftColor: '#10B981',
  },
  medicineNotesText: {
    fontSize: rf(13),
    color: '#065F46',
    flex: 1,
    lineHeight: rf(18),
  },
  statusDispensed: {
    color: '#10B981',
  },
  notesText: {
    fontSize: rf(14),
    color: '#4B5563',
    lineHeight: rf(20),
  },
  actionContainer: {
    marginTop: hp(1),
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Theme.colors.primaryGreen,
    paddingVertical: hp(1.8),
    borderRadius: rf(12),
    gap: wp(2),
    ...Theme.shadows.md,
  },
  actionButtonText: {
    fontSize: rf(16),
    fontWeight: '700',
    color: '#FFFFFF',
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    padding: wp(4),
    borderRadius: rf(12),
    gap: wp(2),
    borderLeftWidth: 4,
    borderLeftColor: '#F59E0B',
  },
  infoBoxText: {
    fontSize: rf(14),
    color: '#92400E',
    flex: 1,
    lineHeight: rf(20),
  },
});

