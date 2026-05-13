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
import { prescriptionAPI } from '../../config/api';
import { wp, hp, rf } from '../../utils/responsive';

export default function PrescriptionHistoryScreen({ route }) {
  const navigation = useNavigation();
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState(route?.params?.filter || 'active'); // 'active' or 'complete'
  const [activeCount, setActiveCount] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);

  useFocusEffect(
    React.useCallback(() => {
      loadPrescriptions();
    }, [filter])
  );

  const loadPrescriptions = async () => {
    try {
      setLoading(true);
      
      // Fetch all prescriptions for this vet
      const response = await prescriptionAPI.getVetAllPrescriptions();
      
      if (response.data.success) {
        let allPrescriptions = response.data.data || [];
        
        // Calculate counts based on prescription status
        // Active prescriptions: status PENDING and farmerStatus NOT DONE
        const activePrescriptions = allPrescriptions.filter(p => 
          p.status === 'PENDING' && p.farmerStatus !== 'DONE'
        );
        const completedPrescriptions = allPrescriptions.filter(p => 
          p.status === 'DISPENSED'
        );
        
        setActiveCount(activePrescriptions.length);
        setCompletedCount(completedPrescriptions.length);
        
        // Filter based on selected filter
        const filtered = filter === 'active' ? activePrescriptions : completedPrescriptions;
        
        // Group by farmer
        const groupedByFarmer = {};
        filtered.forEach(prescription => {
          const farmerId = prescription.farmerId?._id || prescription.farmerId;
          const farmerName = prescription.farmerId?.name || 'Unknown Farmer';
          const farmerPhone = prescription.farmerId?.phone || 'N/A';
          
          if (!groupedByFarmer[farmerId]) {
            groupedByFarmer[farmerId] = {
              farmerId,
              farmerName,
              farmerPhone,
              prescriptions: [],
            };
          }
          
          groupedByFarmer[farmerId].prescriptions.push(prescription);
        });
        
        // Convert to array and sort by most recent prescription
        const groupedArray = Object.values(groupedByFarmer).map(group => ({
          ...group,
          prescriptions: group.prescriptions.sort((a, b) => {
            const dateA = new Date(a.createdAt);
            const dateB = new Date(b.createdAt);
            return dateB - dateA;
          }),
        }));
        
        // Sort groups by most recent prescription date
        groupedArray.sort((a, b) => {
          const dateA = new Date(a.prescriptions[0]?.createdAt);
          const dateB = new Date(b.prescriptions[0]?.createdAt);
          return dateB - dateA;
        });
        
        setPrescriptions(groupedArray);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to load prescription history');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadPrescriptions();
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

  const handleViewDetails = (prescription) => {
    if (!prescription) {
      Alert.alert('Error', 'Prescription details not available');
      return;
    }
    
    // Ensure we have an ID
    const prescriptionId = prescription._id || prescription.id;
    if (!prescriptionId) {
      Alert.alert('Error', 'Prescription ID not found');
      return;
    }

    // Navigate to PrescriptionDetail screen
    navigation.navigate('PrescriptionDetail', { 
      prescriptionId: prescriptionId,
      prescription: prescription,
    });
  };

  if (loading && !refreshing) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerButton}>
            <Ionicons name="arrow-back" size={rf(24)} color="#065F46" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Prescription History</Text>
          <View style={styles.headerButton} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#10B981" />
          <Text style={styles.loadingText}>Loading prescriptions...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerButton}>
          <Ionicons name="arrow-back" size={rf(24)} color="#065F46" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Prescription History</Text>
        <View style={styles.headerButton} />
      </View>

      {/* Filter Buttons */}
      <View style={styles.filterContainer}>
        <TouchableOpacity
          style={[styles.filterButton, filter === 'active' && styles.filterButtonActive]}
          onPress={() => setFilter('active')}
        >
          <Ionicons 
            name="time-outline" 
            size={rf(18)} 
            color={filter === 'active' ? '#FFFFFF' : '#10B981'} 
          />
          <Text style={[styles.filterButtonText, filter === 'active' && styles.filterButtonTextActive]}>
            Active
          </Text>
          <View style={[styles.countBadge, filter === 'active' && styles.countBadgeActive]}>
            <Text style={[styles.countText, filter === 'active' && styles.countTextActive]}>
              {activeCount}
            </Text>
          </View>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.filterButton, filter === 'complete' && styles.filterButtonActive]}
          onPress={() => setFilter('complete')}
        >
          <Ionicons 
            name="checkmark-circle-outline" 
            size={rf(18)} 
            color={filter === 'complete' ? '#FFFFFF' : '#10B981'} 
          />
          <Text style={[styles.filterButtonText, filter === 'complete' && styles.filterButtonTextActive]}>
            Complete
          </Text>
          <View style={[styles.countBadge, filter === 'complete' && styles.countBadgeActive]}>
            <Text style={[styles.countText, filter === 'complete' && styles.countTextActive]}>
              {completedCount}
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Prescription Cards */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#10B981" />
        }
      >
        {prescriptions.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="document-text-outline" size={rf(64)} color="#9CA3AF" />
            <Text style={styles.emptyTitle}>
              No {filter === 'active' ? 'Active' : 'Completed'} Prescriptions
            </Text>
            <Text style={styles.emptyText}>
              {filter === 'active' 
                ? 'No active prescriptions found. Completed prescriptions will appear in the Complete tab.'
                : 'No completed prescriptions yet.'}
            </Text>
          </View>
        ) : (
          prescriptions.map((group, index) => (
            <View key={group.farmerId || index} style={styles.card}>
              {/* Farmer Info */}
              <View style={styles.farmerHeader}>
                <View style={styles.farmerIcon}>
                  <Ionicons name="person" size={rf(24)} color="#10B981" />
                </View>
                <View style={styles.farmerInfo}>
                  <Text style={styles.farmerName}>{group.farmerName}</Text>
                  <View style={styles.farmerContact}>
                    <Ionicons name="call-outline" size={rf(14)} color="#6c757d" />
                    <Text style={styles.farmerPhone}>{group.farmerPhone}</Text>
                  </View>
                </View>
              </View>

              {/* Prescriptions List */}
              {group.prescriptions.map((prescription, pIndex) => {
                const animal = prescription.animalId;
                const medicines = prescription.medicines || [];
                
                return (
                  <View key={prescription._id || pIndex} style={styles.prescriptionItem}>
                    <View style={styles.prescriptionHeader}>
                      <View style={styles.animalInfo}>
                        <Text style={styles.animalName}>
                          {animal?.animalName || animal?.name || 'Unknown Animal'}
                        </Text>
                        <View style={styles.animalDetails}>
                          <Ionicons name="paw-outline" size={rf(12)} color="#6c757d" />
                          <Text style={styles.animalId}>
                            ID: {animal?.pashuAadhaarId || animal?.tagId || 'N/A'}
                          </Text>
                        </View>
                        {prescription.disease && (
                          <Text style={styles.diseaseText}>{prescription.disease}</Text>
                        )}
                      </View>
                      <View style={styles.statusBadgeContainer}>
                        {prescription.status === 'DISPENSED' ? (
                          <View style={[styles.statusBadge, styles.statusBadgeSuccess]}>
                            <Text style={styles.statusBadgeText}>Completed</Text>
                          </View>
                        ) : (
                          <View style={[styles.statusBadge, styles.statusBadgePending]}>
                            <Text style={styles.statusBadgeText}>Pending</Text>
                          </View>
                        )}
                      </View>
                    </View>
                    
                    {medicines.length > 0 && (
                      <View style={styles.medicinesContainer}>
                        <Text style={styles.medicinesLabel}>Medicines:</Text>
                        {medicines.map((medicine, mIndex) => (
                          <View key={mIndex} style={styles.medicineItem}>
                            <Ionicons name="medical-outline" size={rf(16)} color="#10B981" />
                            <View style={styles.medicineDetails}>
                              <Text style={styles.medicineName}>{medicine.name}</Text>
                              <Text style={styles.medicineInfo}>
                                Qty: {medicine.quantity} | Dosage: {medicine.dosage} | {medicine.days} days
                              </Text>
                            </View>
                          </View>
                        ))}
                      </View>
                    )}
                    
                    {prescription.createdAt && (
                      <View style={styles.dateContainer}>
                        <Ionicons name="calendar-outline" size={rf(14)} color="#6c757d" />
                        <Text style={styles.dateText}>Created: {formatDate(prescription.createdAt)}</Text>
                      </View>
                    )}
                  </View>
                );
              })}

              {/* View Details Button - Show for each prescription if multiple, or single button if one */}
              {group.prescriptions.length === 1 ? (
                <TouchableOpacity
                  style={styles.viewDetailsButton}
                  onPress={() => {
                    if (group.prescriptions[0] && group.prescriptions[0]._id) {
                      handleViewDetails(group.prescriptions[0]);
                    } else {
                      Alert.alert('Error', 'Prescription ID not found');
                    }
                  }}
                >
                  <Text style={styles.viewDetailsText}>View Details</Text>
                  <Ionicons name="arrow-forward" size={rf(18)} color="#10B981" />
                </TouchableOpacity>
              ) : (
                group.prescriptions.map((prescription, pIndex) => (
                  <TouchableOpacity
                    key={prescription._id || pIndex}
                    style={styles.viewDetailsButton}
                    onPress={() => {
                      if (prescription && prescription._id) {
                        handleViewDetails(prescription);
                      } else {
                        Alert.alert('Error', 'Prescription ID not found');
                      }
                    }}
                  >
                    <Text style={styles.viewDetailsText}>
                      View {prescription.animalId?.animalName || 'Animal'} Details
                    </Text>
                    <Ionicons name="arrow-forward" size={rf(18)} color="#10B981" />
                  </TouchableOpacity>
                ))
              )}
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F0FDF4',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: wp(4),
    paddingVertical: hp(2.5),
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#D1FAE5',
    ...Theme.shadows.sm,
  },
  headerButton: {
    width: wp(10),
    height: wp(10),
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: rf(20),
    fontWeight: '700',
    color: '#065F46',
  },
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: wp(4),
    paddingVertical: hp(2),
    gap: wp(3),
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#D1FAE5',
  },
  filterButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: wp(2),
    paddingVertical: hp(1.2),
    borderRadius: rf(12),
    borderWidth: 2,
    borderColor: '#10B981',
    backgroundColor: '#FFFFFF',
  },
  filterButtonActive: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  filterButtonText: {
    fontSize: rf(14),
    fontWeight: '600',
    color: '#10B981',
  },
  filterButtonTextActive: {
    color: '#FFFFFF',
  },
  countBadge: {
    marginLeft: wp(2),
    paddingHorizontal: wp(2.5),
    paddingVertical: hp(0.3),
    borderRadius: rf(12),
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    minWidth: wp(6),
    alignItems: 'center',
    justifyContent: 'center',
  },
  countBadgeActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  countText: {
    fontSize: rf(12),
    fontWeight: '700',
    color: '#10B981',
  },
  countTextActive: {
    color: '#FFFFFF',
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
    gap: hp(2),
  },
  loadingText: {
    fontSize: rf(14),
    color: '#6c757d',
    fontWeight: '500',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: rf(16),
    padding: wp(5),
    marginBottom: hp(2),
    ...Theme.shadows.md,
    borderWidth: 1.5,
    borderColor: '#D1FAE5',
    elevation: 3,
  },
  farmerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: hp(2),
    paddingBottom: hp(1.5),
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  farmerIcon: {
    width: wp(12),
    height: wp(12),
    borderRadius: wp(6),
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: wp(3),
  },
  farmerInfo: {
    flex: 1,
  },
  farmerName: {
    fontSize: rf(18),
    fontWeight: '700',
    color: '#065F46',
    marginBottom: hp(0.3),
  },
  farmerContact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(1.5),
  },
  farmerPhone: {
    fontSize: rf(13),
    color: '#6c757d',
    fontWeight: '500',
  },
  prescriptionItem: {
    marginBottom: hp(1.5),
    paddingBottom: hp(1.5),
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  prescriptionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: hp(1),
  },
  animalInfo: {
    flex: 1,
  },
  animalName: {
    fontSize: rf(16),
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: hp(0.3),
  },
  animalDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(1),
  },
  animalId: {
    fontSize: rf(12),
    color: '#6c757d',
    fontWeight: '500',
  },
  endDateContainer: {
    alignItems: 'flex-end',
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.8),
    borderRadius: rf(8),
    minWidth: wp(25),
  },
  endDateLabel: {
    fontSize: rf(10),
    color: '#10B981',
    fontWeight: '600',
    marginTop: hp(0.2),
    marginBottom: hp(0.2),
  },
  endDate: {
    fontSize: rf(12),
    color: '#065F46',
    fontWeight: '700',
  },
  diseaseText: {
    fontSize: rf(13),
    color: '#EF4444',
    fontWeight: '600',
    marginTop: hp(0.3),
  },
  statusBadgeContainer: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.5),
    borderRadius: rf(12),
    marginBottom: hp(0.5),
  },
  statusBadgeSuccess: {
    backgroundColor: '#D1FAE5',
  },
  statusBadgePending: {
    backgroundColor: '#FEF3C7',
  },
  statusBadgeText: {
    fontSize: rf(11),
    fontWeight: '700',
    color: '#065F46',
  },
  medicinesContainer: {
    marginTop: hp(1),
    paddingTop: hp(1),
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  medicinesLabel: {
    fontSize: rf(13),
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: hp(0.8),
  },
  medicineItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: wp(2),
    marginBottom: hp(0.8),
    paddingLeft: wp(2),
  },
  medicineDetails: {
    flex: 1,
  },
  medicineName: {
    fontSize: rf(14),
    color: '#1F2937',
    fontWeight: '600',
    marginBottom: hp(0.2),
  },
  medicineInfo: {
    fontSize: rf(12),
    color: '#6c757d',
  },
  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(1.5),
    marginTop: hp(0.8),
    paddingTop: hp(0.8),
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  dateText: {
    fontSize: rf(12),
    color: '#6c757d',
  },
  viewDetailsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: wp(2),
    marginTop: hp(1.5),
    paddingVertical: hp(1.2),
    borderRadius: rf(12),
    borderWidth: 2,
    borderColor: '#10B981',
    backgroundColor: 'rgba(16, 185, 129, 0.05)',
  },
  viewDetailsText: {
    fontSize: rf(15),
    fontWeight: '700',
    color: '#10B981',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: hp(10),
    gap: hp(2),
  },
  emptyTitle: {
    fontSize: rf(18),
    fontWeight: '700',
    color: '#1F2937',
  },
  emptyText: {
    fontSize: rf(14),
    color: '#6c757d',
    textAlign: 'center',
    paddingHorizontal: wp(8),
    lineHeight: rf(20),
  },
});

