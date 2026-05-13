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
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../../constants/Theme';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { wp, hp, rf } from '../../utils/responsive';
import { useAuth } from '../../context/AuthContext';
import { chemistAPI } from '../../config/api';
import * as SecureStore from 'expo-secure-store';

export default function ChemistDashboardScreen() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const [dashboardData, setDashboardData] = useState({
    pendingPrescriptions: 0,
    dispensedToday: 0,
    farmersServed: 0,
  });
  const [pendingPrescriptions, setPendingPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    console.log('🟢 ChemistDashboardScreen mounted, user:', user);
    // Clear skip splash flag when dashboard loads
    SecureStore.deleteItemAsync('skipSplash').catch(() => {});
    loadDashboardData();
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      console.log('🟢 ChemistDashboardScreen focused');
      return () => {
        console.log('🔴 ChemistDashboardScreen unfocused');
      };
    }, [])
  );

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      // Check if token exists before making API calls
      const token = await SecureStore.getItemAsync('token');
      if (!token) {
        console.error('❌ No token found, cannot load dashboard');
        Alert.alert('Authentication Error', 'Please login again');
        return;
      }
      
      console.log('🔄 Loading chemist dashboard data...');
      const [dashboardResponse, prescriptionsResponse] = await Promise.all([
        chemistAPI.getDashboard(),
        chemistAPI.getPendingPrescriptions(),
      ]);

      if (dashboardResponse.data.success) {
        setDashboardData(dashboardResponse.data.data);
      }

      if (prescriptionsResponse.data.success) {
        setPendingPrescriptions(prescriptionsResponse.data.data || []);
      }
    } catch (error) {
      console.error('❌ Error loading dashboard:', error);
      if (error.response?.status === 401) {
        console.error('❌ 401 Unauthorized - Token might be invalid or expired');
        Alert.alert(
          'Authentication Error',
          'Your session has expired. Please login again.',
          [
            {
              text: 'OK',
              onPress: async () => {
                // Clear auth data and go to login
                await SecureStore.deleteItemAsync('token');
                await SecureStore.deleteItemAsync('user');
                navigation.replace('DIDLogin');
              },
            },
          ]
        );
      } else {
        console.error('❌ Dashboard error details:', {
          message: error.message,
          status: error.response?.status,
          data: error.response?.data,
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDashboardData();
    setRefreshing(false);
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
    });
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient
        colors={['#2E7D32', '#1976D2']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <View style={styles.headerLeft}>
            <View style={styles.iconContainer}>
              <Ionicons name="storefront" size={rf(28)} color="#FFFFFF" />
            </View>
            <View style={styles.headerTextContainer}>
              <Text style={styles.greetingText}>Hello, Chemist 👋</Text>
              <Text style={styles.storeName}>
                {user?.clinicName || user?.name || 'Medical Store'}
              </Text>
            </View>
          </View>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Big Scan Button */}
        <TouchableOpacity
          style={styles.scanButton}
          onPress={() => {
            // Use tab navigator if available, otherwise use stack navigator
            navigation.navigate('ChemistScan');
          }}
          activeOpacity={0.9}
        >
          <LinearGradient
            colors={['#2E7D32', '#1B5E20']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.scanButtonGradient}
          >
            <Ionicons name="qr-code-outline" size={rf(32)} color="#FFFFFF" />
            <Text style={styles.scanButtonText}>Scan Farmer QR</Text>
          </LinearGradient>
        </TouchableOpacity>

        {/* Stats Section */}
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <View style={[styles.statIconContainer, { backgroundColor: '#FEF3C7' }]}>
              <Ionicons name="document-text-outline" size={rf(24)} color="#F59E0B" />
            </View>
            <Text style={styles.statValue}>{dashboardData.pendingPrescriptions}</Text>
            <Text style={styles.statLabel}>Pending Prescriptions</Text>
          </View>

          <View style={styles.statCard}>
            <View style={[styles.statIconContainer, { backgroundColor: '#D1FAE5' }]}>
              <Ionicons name="checkmark-circle-outline" size={rf(24)} color={Theme.colors.primaryGreen} />
            </View>
            <Text style={styles.statValue}>{dashboardData.dispensedToday}</Text>
            <Text style={styles.statLabel}>Dispensed Today</Text>
          </View>

          <View style={styles.statCard}>
            <View style={[styles.statIconContainer, { backgroundColor: '#DBEAFE' }]}>
              <Ionicons name="people-outline" size={rf(24)} color="#3B82F6" />
            </View>
            <Text style={styles.statValue}>{dashboardData.farmersServed}</Text>
            <Text style={styles.statLabel}>Farmers Served</Text>
          </View>
        </View>

        {/* Pending Prescriptions Section */}
        <View style={styles.prescriptionsSection}>
          <Text style={styles.sectionTitle}>Pending Prescriptions</Text>

          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={Theme.colors.primaryGreen} />
            </View>
          ) : pendingPrescriptions.length > 0 ? (
            pendingPrescriptions.map((prescription, index) => (
              <View key={prescription._id || index} style={styles.prescriptionCard}>
                <View style={styles.prescriptionHeader}>
                  <View style={styles.prescriptionInfo}>
                    <Text style={styles.animalId}>
                      Animal ID: {prescription.animalId?.tagId || prescription.animalId?.pashuAadhaarId || 'N/A'}
                    </Text>
                    <Text style={styles.farmerName}>Farmer: {prescription.farmerId?.name || 'N/A'}</Text>
                    <Text style={styles.vetName}>Vet: {prescription.vetId?.name || 'N/A'}</Text>
                    <Text style={styles.dateText}>Date: {formatDate(prescription.createdAt)}</Text>
                  </View>
                </View>

                {prescription.disease && (
                  <View style={styles.diseaseContainer}>
                    <Ionicons name="bug-outline" size={rf(14)} color="#EF4444" />
                    <Text style={styles.diseaseText}>{prescription.disease}</Text>
                  </View>
                )}

                {prescription.medicines && prescription.medicines.length > 0 && (
                  <View style={styles.medicinesContainer}>
                    <Text style={styles.medicinesLabel}>Medicines:</Text>
                    {prescription.medicines.map((medicine, mIndex) => (
                      <Text key={mIndex} style={styles.medicineText}>
                        • {medicine.name} {medicine.dosage} ({medicine.days} days)
                      </Text>
                    ))}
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
                    <Text style={styles.viewButtonText}>VIEW</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.dispenseButton}
                    onPress={() => {
                      navigation.navigate('ChemistPrescriptionList', {
                        animal: prescription.animalId,
                        farmer: prescription.farmerId,
                        prescriptions: [prescription],
                      });
                    }}
                  >
                    <Text style={styles.dispenseButtonText}>DISPENSE</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          ) : (
            <View style={styles.emptyContainer}>
              <Ionicons name="document-text-outline" size={rf(48)} color={Theme.colors.textSecondary} />
              <Text style={styles.emptyText}>No pending prescriptions</Text>
              <Text style={styles.emptySubtext}>All prescriptions have been dispensed</Text>
            </View>
          )}
        </View>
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
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(3),
    flex: 1,
  },
  iconContainer: {
    width: wp(14),
    height: wp(14),
    borderRadius: wp(7),
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTextContainer: {
    flex: 1,
  },
  greetingText: {
    fontSize: rf(16),
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: hp(0.25),
  },
  storeName: {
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
  scanButton: {
    marginBottom: hp(3),
    borderRadius: rf(16),
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  scanButtonGradient: {
    paddingVertical: hp(3),
    paddingHorizontal: wp(6),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: wp(3),
  },
  scanButtonText: {
    fontSize: rf(18),
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  statsContainer: {
    flexDirection: 'row',
    gap: wp(2.5),
    marginBottom: hp(3),
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: rf(12),
    padding: wp(3),
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statIconContainer: {
    width: wp(12),
    height: wp(12),
    borderRadius: wp(6),
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: hp(1),
  },
  statValue: {
    fontSize: rf(20),
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
    marginBottom: hp(0.25),
  },
  statLabel: {
    fontSize: rf(10),
    color: Theme.colors.textSecondary,
    textAlign: 'center',
  },
  prescriptionsSection: {
    marginTop: hp(1),
  },
  sectionTitle: {
    fontSize: rf(18),
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
    marginBottom: hp(2),
  },
  loadingContainer: {
    paddingVertical: hp(5),
    alignItems: 'center',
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
  prescriptionHeader: {
    marginBottom: hp(1.5),
  },
  prescriptionInfo: {
    gap: hp(0.5),
  },
  animalId: {
    fontSize: rf(14),
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
  },
  farmerName: {
    fontSize: rf(13),
    color: Theme.colors.textSecondary,
  },
  vetName: {
    fontSize: rf(13),
    color: Theme.colors.textSecondary,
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
    fontSize: rf(12),
    color: '#EF4444',
    fontWeight: '600',
  },
  medicinesContainer: {
    marginBottom: hp(1.5),
    paddingVertical: hp(0.5),
    paddingHorizontal: wp(2),
    backgroundColor: '#F9FAFB',
    borderRadius: rf(6),
  },
  medicinesLabel: {
    fontSize: rf(12),
    fontWeight: '600',
    color: Theme.colors.textPrimary,
    marginBottom: hp(0.5),
  },
  medicineText: {
    fontSize: rf(11),
    color: Theme.colors.textSecondary,
    marginLeft: wp(1),
    marginBottom: hp(0.25),
  },
  cardActions: {
    flexDirection: 'row',
    gap: wp(2),
    marginTop: hp(1),
  },
  viewButton: {
    flex: 1,
    paddingVertical: hp(1.2),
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
    paddingVertical: hp(1.2),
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
    alignItems: 'center',
    paddingVertical: hp(5),
  },
  emptyText: {
    fontSize: rf(16),
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
    marginTop: hp(2),
    marginBottom: hp(0.5),
  },
  emptySubtext: {
    fontSize: rf(13),
    color: Theme.colors.textSecondary,
    textAlign: 'center',
  },
});
