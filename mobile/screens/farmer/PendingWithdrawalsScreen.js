import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../../constants/Theme';
import { useNavigation } from '@react-navigation/native';
import { farmerAPI, treatmentAPI, prescriptionAPI } from '../../config/api';
import { useLanguage } from '../../context/LanguageContext';
import { wp, hp, rf } from '../../utils/responsive';

export default function PendingWithdrawalsScreen() {
  const navigation = useNavigation();
  const { t } = useLanguage();
  const [withdrawals, setWithdrawals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadWithdrawals();
  }, []);

  const loadWithdrawals = async () => {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const withdrawalsList = [];
      
      // Get withdrawals from treatments
      try {
        const treatmentsResponse = await treatmentAPI.getTreatments({});
        if (treatmentsResponse.data.success) {
          const allTreatments = treatmentsResponse.data.data || [];
          const pendingTreatments = allTreatments.filter((treatment) => {
            if (!treatment.withdrawalEndDate) return false;
            const endDate = new Date(treatment.withdrawalEndDate);
            endDate.setHours(0, 0, 0, 0);
            return endDate >= today;
          });
          
          pendingTreatments.forEach(treatment => {
            withdrawalsList.push({
              _id: treatment._id,
              type: 'treatment',
              animalId: treatment.animalId,
              medicine: treatment.medicine,
              withdrawalEndDate: treatment.withdrawalEndDate,
              metadata: {
                medicine: treatment.medicine,
                withdrawalEndDate: treatment.withdrawalEndDate,
              },
            });
          });
        }
      } catch (error) {
        console.error('Error loading treatments:', error);
      }
      
      // Get withdrawals from prescription alerts
      try {
        const alertsResponse = await farmerAPI.getAlerts();
        if (alertsResponse.data.success) {
          const allAlerts = alertsResponse.data.data || [];
          const withdrawalAlerts = allAlerts.filter(alert => {
            const metadata = alert.metadata || {};
            const withdrawalDate = metadata.withdrawalEndDate;
            if (!withdrawalDate || !alert.animalId) return false;
            
            const endDate = new Date(withdrawalDate);
            endDate.setHours(0, 0, 0, 0);
            const isActive = endDate >= today;
            
            return isActive && (
              alert.type === 'warning' || 
              alert.title?.toLowerCase().includes('withdrawal') ||
              alert.prescriptionId
            );
          });
          
          // Get unique animals (latest withdrawal per animal)
          const animalWithdrawals = {};
          withdrawalAlerts.forEach(alert => {
            const animalId = alert.animalId._id || alert.animalId;
            const withdrawalDate = alert.metadata?.withdrawalEndDate;
            
            if (!animalWithdrawals[animalId] || 
                new Date(withdrawalDate) > new Date(animalWithdrawals[animalId].withdrawalEndDate)) {
              animalWithdrawals[animalId] = {
                _id: alert._id,
                type: 'prescription',
                animalId: alert.animalId,
                medicine: alert.metadata?.medicine || 'Medicine',
                withdrawalEndDate: withdrawalDate,
                metadata: alert.metadata,
                alert: alert,
              };
            }
          });
          
          // Add to withdrawals list
          Object.values(animalWithdrawals).forEach(item => {
            withdrawalsList.push(item);
          });
        }
      } catch (error) {
        console.error('Error loading withdrawal alerts:', error);
      }
      
      // Sort by withdrawal end date (earliest first)
      withdrawalsList.sort((a, b) => {
        const dateA = new Date(a.withdrawalEndDate || 0);
        const dateB = new Date(b.withdrawalEndDate || 0);
        return dateA - dateB;
      });
      
      setWithdrawals(withdrawalsList);
    } catch (error) {
      console.error('Error loading withdrawals:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadWithdrawals();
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

  const getAnimalInfo = (withdrawal) => {
    if (withdrawal.animalId) {
      return {
        name: withdrawal.animalId.animalName || 'Unknown Animal',
        species: withdrawal.animalId.species || 'N/A',
        breed: withdrawal.animalId.breed || 'N/A',
        id: withdrawal.animalId.pashuAadhaarId || withdrawal.animalId._id?.slice(-6) || 'N/A',
      };
    }
    return {
      name: withdrawal.animalName || 'Unknown Animal',
      species: withdrawal.animalSpecies || 'N/A',
      breed: withdrawal.animalBreed || 'N/A',
      id: withdrawal.animalId || 'N/A',
    };
  };

  const getWithdrawalProgress = (withdrawal) => {
    if (!withdrawal.withdrawalEndDate) return { daysRemaining: 0 };
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const endDate = new Date(withdrawal.withdrawalEndDate);
    endDate.setHours(0, 0, 0, 0);
    
    const daysRemaining = Math.ceil((endDate - today) / (1000 * 60 * 60 * 24));
    
    return { daysRemaining };
  };

  const getButtonColor = (withdrawal) => {
    const { daysRemaining } = getWithdrawalProgress(withdrawal);
    
    // If more than 5 days remaining, white
    if (daysRemaining > 5) {
      return {
        backgroundColor: '#FFFFFF',
        borderColor: '#E5E7EB',
        textColor: '#0d1b10',
        progressWidth: '0%',
      };
    }
    
    // Calculate green intensity based on days remaining
    // 5+ days: 0% green (white)
    // 4 days: 20% green
    // 3 days: 40% green
    // 2 days: 60% green
    // 1 day: 80% green
    // 0 days (end date): 100% green (full green)
    const greenIntensity = daysRemaining <= 0 
      ? 100 
      : Math.max(0, Math.min(100, ((5 - daysRemaining) / 5) * 100));
    
    // Mix white and green based on intensity
    // At 0%: white (#FFFFFF = rgb(255, 255, 255))
    // At 100%: full green (#13ec37 = rgb(19, 236, 55))
    const r = Math.round(255 - (255 - 19) * (greenIntensity / 100));
    const g = Math.round(255 - (255 - 236) * (greenIntensity / 100));
    const b = Math.round(255 - (255 - 55) * (greenIntensity / 100));
    
    return {
      backgroundColor: `rgb(${r}, ${g}, ${b})`,
      borderColor: greenIntensity > 50 ? '#13ec37' : '#E5E7EB',
      textColor: '#0d1b10',
      progressWidth: `${greenIntensity}%`,
    };
  };

  const filteredWithdrawals = withdrawals.filter((withdrawal) => {
    const animalInfo = getAnimalInfo(withdrawal);
    return (
      animalInfo.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      withdrawal.animalId?.pashuAadhaarId?.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  if (loading) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <ActivityIndicator size="large" color="#13ec37" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={rf(24)} color="#0d1b10" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>JEEVSARTHI</Text>
        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.headerIcon}>
            <Ionicons name="search" size={rf(24)} color="#0d1b10" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerIcon}>
            <Ionicons name="ellipsis-vertical" size={rf(24)} color="#0d1b10" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Page Heading */}
        <View style={styles.headingContainer}>
          <Text style={styles.pageTitle}>Pending Withdrawals</Text>
          <Text style={styles.pageSubtitle}>
            Animals in a drug withdrawal period.
          </Text>
        </View>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <View style={styles.searchInputContainer}>
            <View style={styles.searchIconContainer}>
              <Ionicons name="search" size={rf(20)} color="#6B7280" />
            </View>
            <TextInput
              style={styles.searchInput}
              placeholder="Search by Animal Name or ID"
              placeholderTextColor="#9CA3AF"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
        </View>

        {/* Withdrawal Cards */}
        <View style={styles.cardsContainer}>
          {filteredWithdrawals.length > 0 ? (
            filteredWithdrawals.map((withdrawal) => {
              const animalInfo = getAnimalInfo(withdrawal);
              const { daysRemaining } = getWithdrawalProgress(withdrawal);
              
              // Calculate progress percentage
              const endDate = new Date(withdrawal.withdrawalEndDate);
              const startDate = new Date(endDate);
              startDate.setDate(startDate.getDate() - 30); // Assume 30 day period
              const totalDays = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24));
              const today = new Date();
              today.setHours(0, 0, 0, 0);
              const daysElapsed = Math.ceil((today - startDate) / (1000 * 60 * 60 * 24));
              const progress = Math.max(0, Math.min(100, (daysElapsed / totalDays) * 100));
              
              return (
                <TouchableOpacity
                  key={withdrawal._id}
                  style={styles.withdrawalCard}
                  onPress={() => {
                    const animalId = withdrawal.animalId?._id || withdrawal.animalId;
                    if (animalId) {
                      navigation.navigate('AnimalDetails', {
                        animalId: animalId,
                        animalData: withdrawal.animalId,
                      });
                    }
                  }}
                  activeOpacity={0.7}
                >
                  <View style={styles.cardTop}>
                    <View style={styles.animalInfo}>
                      <View style={styles.animalNameRow}>
                        <Text style={styles.animalName}>{animalInfo.name}</Text>
                        <View style={styles.animalIdBadge}>
                          <Ionicons name="pricetag" size={rf(10)} color="#13ec37" />
                          <Text style={styles.animalIdText}>ID: {animalInfo.id}</Text>
                        </View>
                      </View>
                      <Text style={styles.animalDetail}>
                        {animalInfo.species}, {animalInfo.breed}
                      </Text>
                    </View>
                    <View style={styles.iconContainer}>
                      <Ionicons
                        name="hourglass-outline"
                        size={rf(24)}
                        color="#13ec37"
                      />
                    </View>
                  </View>

                  {/* Withdrawal Progress Section */}
                  <View style={styles.withdrawalProgressSection}>
                    <View style={styles.withdrawalInfoHeader}>
                      <Text style={styles.withdrawalSectionTitle}>Withdrawal Period</Text>
                      <View style={[
                        styles.withdrawalDaysBadge,
                        daysRemaining <= 3 && styles.withdrawalDaysBadgeUrgent
                      ]}>
                        <Text style={[
                          styles.withdrawalDaysText,
                          daysRemaining <= 3 && styles.withdrawalDaysTextUrgent
                        ]}>
                          {daysRemaining <= 0 ? 'Ending' : `${daysRemaining} days`}
                        </Text>
                      </View>
                    </View>
                    
                    {/* Progress Bar */}
                    <View style={styles.withdrawalProgressContainer}>
                      <View style={styles.withdrawalProgressTrack}>
                        <View 
                          style={[
                            styles.withdrawalProgressFill,
                            {
                              width: `${progress}%`,
                              backgroundColor: daysRemaining <= 3 ? '#EF4444' : 
                                daysRemaining <= 7 ? '#F59E0B' : '#3B82F6'
                            }
                          ]}
                        />
                      </View>
                      <View style={styles.withdrawalProgressLabels}>
                        <Text style={styles.withdrawalProgressLabel}>
                          {daysRemaining <= 0 ? 'Ending Today' : `${daysRemaining} days remaining`}
                        </Text>
                        <Text style={styles.withdrawalProgressDate}>
                          Until: {formatDate(withdrawal.withdrawalEndDate)}
                        </Text>
                      </View>
                    </View>
                    
                    <View style={styles.withdrawalDetails}>
                      <Text style={styles.infoText}>
                        <Text style={styles.infoLabel}>Medicine: </Text>
                        {withdrawal.medicine || withdrawal.drugName || 'N/A'}
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })
          ) : (
            <View style={styles.emptyStateCard}>
              <View style={styles.emptyIconContainer}>
                <Ionicons name="medical-outline" size={rf(48)} color="#13ec37" />
              </View>
              <Text style={styles.emptyTitle}>All Clear!</Text>
              <Text style={styles.emptySubtitle}>
                No animals are currently in a withdrawal period.
              </Text>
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
    backgroundColor: Theme.colors.backgroundLight,
  },
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.5),
    backgroundColor: Theme.colors.background,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border,
  },
  headerTitle: {
    fontSize: rf(18),
    fontWeight: '700',
    color: Theme.colors.textPrimary,
  },
  headerRight: {
    flexDirection: 'row',
    gap: wp(2),
  },
  headerIcon: {
    width: wp(10),
    height: wp(10),
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Theme.colors.backgroundLight,
    borderRadius: wp(5),
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingBottom: hp(4),
  },
  headingContainer: {
    paddingHorizontal: wp(4),
    paddingTop: hp(2),
    paddingBottom: hp(1),
  },
  pageTitle: {
    fontSize: rf(24),
    fontWeight: '800',
    color: Theme.colors.textPrimary,
    marginBottom: hp(0.5),
    letterSpacing: -0.3,
  },
  pageSubtitle: {
    fontSize: rf(14),
    color: Theme.colors.textSecondary,
  },
  searchContainer: {
    paddingHorizontal: wp(4),
    paddingBottom: hp(1.5),
  },
  searchInputContainer: {
    flexDirection: 'row',
    height: hp(6),
    backgroundColor: Theme.colors.backgroundLight,
    borderRadius: rf(12),
    borderWidth: 0,
    overflow: 'hidden',
  },
  searchIconContainer: {
    width: wp(12),
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchInput: {
    flex: 1,
    paddingHorizontal: wp(2),
    fontSize: rf(16),
    color: '#0d1b10',
  },
  cardsContainer: {
    paddingHorizontal: wp(4),
    gap: hp(1.5),
  },
  withdrawalCard: {
    backgroundColor: Theme.colors.background,
    borderRadius: rf(12),
    padding: wp(4),
    marginBottom: hp(1.5),
    ...Theme.shadows.md,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: hp(1),
  },
  animalInfo: {
    flex: 1,
    gap: hp(0.25),
  },
  animalNameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: hp(0.25),
  },
  animalName: {
    fontSize: rf(18),
    fontWeight: '700',
    color: Theme.colors.textPrimary,
    letterSpacing: -0.3,
    flex: 1,
  },
  animalIdBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(19, 236, 55, 0.08)',
    paddingHorizontal: wp(2.5),
    paddingVertical: hp(0.4),
    borderRadius: rf(8),
    gap: wp(1),
    marginLeft: wp(2),
  },
  animalIdText: {
    fontSize: rf(11),
    fontWeight: '600',
    color: '#13ec37',
  },
  animalDetail: {
    fontSize: rf(14),
    color: Theme.colors.textSecondary,
  },
  iconContainer: {
    width: wp(10),
    height: wp(10),
    borderRadius: wp(5),
    backgroundColor: 'rgba(19, 236, 55, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  withdrawalInfo: {
    gap: hp(0.5),
    marginBottom: hp(1),
  },
  infoText: {
    fontSize: rf(14),
    color: '#4B5563',
  },
  infoLabel: {
    fontWeight: '600',
    color: '#374151',
  },
  withdrawalProgressSection: {
    marginTop: hp(1),
    paddingTop: hp(1.5),
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    gap: hp(1),
  },
  withdrawalInfoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: hp(0.5),
  },
  withdrawalSectionTitle: {
    fontSize: rf(14),
    fontWeight: '700',
    color: Theme.colors.textPrimary,
  },
  withdrawalDaysBadge: {
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.4),
    borderRadius: rf(12),
    backgroundColor: '#DBEAFE',
  },
  withdrawalDaysBadgeUrgent: {
    backgroundColor: '#FEE2E2',
  },
  withdrawalDaysText: {
    fontSize: rf(11),
    fontWeight: '700',
    color: '#1E40AF',
  },
  withdrawalProgressContainer: {
    gap: hp(0.6),
  },
  withdrawalProgressTrack: {
    height: hp(1),
    backgroundColor: '#E5E7EB',
    borderRadius: rf(6),
    overflow: 'hidden',
  },
  withdrawalProgressFill: {
    height: '100%',
    borderRadius: rf(6),
    transition: 'width 0.3s ease',
  },
  withdrawalProgressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  withdrawalProgressLabel: {
    fontSize: rf(12),
    fontWeight: '600',
    color: '#374151',
  },
  withdrawalProgressDate: {
    fontSize: rf(11),
    color: '#6B7280',
    fontWeight: '500',
  },
  withdrawalDetails: {
    marginTop: hp(0.5),
  },
  emptyStateCard: {
    marginTop: hp(2),
    padding: wp(8),
    borderRadius: rf(12),
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    gap: hp(1.5),
  },
  emptyIconContainer: {
    width: wp(16),
    height: wp(16),
    borderRadius: wp(8),
    backgroundColor: 'rgba(19, 236, 55, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: rf(18),
    fontWeight: 'bold',
    color: '#1F2937',
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: rf(14),
    color: '#6B7280',
    textAlign: 'center',
  },
});
