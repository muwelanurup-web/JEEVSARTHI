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
import { treatmentAPI } from '../../config/api';
import { useLanguage } from '../../context/LanguageContext';
import { wp, hp, rf } from '../../utils/responsive';

export default function ActiveTreatmentsScreen() {
  const navigation = useNavigation();
  const { t } = useLanguage();
  const [treatments, setTreatments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Reload data when screen comes into focus (e.g., after adding treatment)
  useFocusEffect(
    React.useCallback(() => {
      loadTreatments();
    }, [])
  );

  const loadTreatments = async () => {
    try {
      setLoading(true);
      // Get all treatments and filter for active/pending ones
      const response = await treatmentAPI.getTreatments({});
      if (response.data.success) {
        const allTreatments = response.data.data || [];
        // Filter for active and pending treatments (exclude completed)
        const activeTreatments = allTreatments.filter(
          (treatment) => 
            treatment.status === 'active' || 
            treatment.status === 'pending'
        );
        setTreatments(activeTreatments);
        // Loaded active treatments
      }
    } catch (error) {
      // Error loading treatments
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadTreatments();
  };

  const handleMarkCompleted = async (treatment) => {
    if (!canMarkCompleted(treatment)) {
      const expectedDate = formatDate(treatment.withdrawalEndDate || treatment.expectedEndDate);
      Alert.alert(
        'Cannot Complete',
        `Treatment can only be marked as completed after the expected end date (${expectedDate}).`
      );
      return;
    }

    Alert.alert(
      'Mark as Completed',
      'Are you sure you want to mark this treatment as completed?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Complete',
          onPress: async () => {
            try {
              const response = await treatmentAPI.updateTreatment(treatment._id, {
                status: 'completed',
              });
              if (response.data.success) {
                Alert.alert('Success', 'Treatment marked as completed');
                loadTreatments();
              } else {
                Alert.alert('Error', response.data.message || 'Failed to update treatment status');
              }
            } catch (error) {
              // Error updating treatment
              Alert.alert('Error', error.response?.data?.message || 'Failed to update treatment status');
            }
          },
        },
      ]
    );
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

  const getAnimalInfo = (treatment) => {
    if (treatment.animalId) {
      return {
        name: treatment.animalId.animalName || 'Unknown Animal',
        species: treatment.animalId.species || 'N/A',
        breed: treatment.animalId.breed || 'N/A',
        id: treatment.animalId.pashuAadhaarId || treatment.animalId._id?.slice(-6) || 'N/A',
      };
    }
    return {
      name: treatment.animalName || 'Unknown Animal',
      species: treatment.animalSpecies || 'N/A',
      breed: treatment.animalBreed || 'N/A',
      id: treatment.animalId || 'N/A',
    };
  };

  const canMarkCompleted = (treatment) => {
    const expectedEndDate = treatment.withdrawalEndDate || treatment.expectedEndDate;
    if (!expectedEndDate) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const endDate = new Date(expectedEndDate);
    endDate.setHours(0, 0, 0, 0);
    return endDate <= today;
  };

  const handleDelete = async (treatmentId) => {
    Alert.alert(
      'Delete Treatment',
      'Are you sure you want to delete this treatment? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const response = await treatmentAPI.deleteTreatment(treatmentId);
              if (response.data.success) {
                Alert.alert('Success', 'Treatment deleted successfully');
                loadTreatments();
              } else {
                Alert.alert('Error', response.data.message || 'Failed to delete treatment');
              }
            } catch (error) {
              // Error deleting treatment
              Alert.alert('Error', error.response?.data?.message || 'Failed to delete treatment');
            }
          },
        },
      ]
    );
  };

  const getVetName = (treatment) => {
    if (treatment.vetId?.name) return treatment.vetId.name;
    if (treatment.veterinarianName) return treatment.veterinarianName;
    return 'N/A';
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <ActivityIndicator size="large" color="#059669" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={rf(24)} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Active Treatments</Text>
        <TouchableOpacity>
          <Ionicons name="search" size={rf(24)} color="#1F2937" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {treatments.length > 0 ? (
          treatments.map((treatment) => {
            const animalInfo = getAnimalInfo(treatment);
            return (
              <View key={treatment._id} style={styles.treatmentCard}>
                {/* Animal Info */}
                <View style={styles.cardHeader}>
                  <View style={styles.animalNameRow}>
                    <Text style={styles.animalName}>{animalInfo.name}</Text>
                    <View style={styles.animalIdBadge}>
                      <Ionicons name="pricetag" size={rf(12)} color="#059669" />
                      <Text style={styles.animalIdText}>ID: {animalInfo.id}</Text>
                    </View>
                  </View>
                  <Text style={styles.animalDetail}>
                    {animalInfo.species} - {animalInfo.breed}
                  </Text>
                </View>

                {/* Treatment Info */}
                <View style={styles.treatmentInfo}>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Treatment:</Text>
                    <Text style={styles.infoValue}>
                      {treatment.medicine || treatment.drugName || treatment.treatmentName || 'N/A'}
                    </Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Start Date:</Text>
                    <Text style={styles.infoValue}>
                      {formatDate(treatment.dateGiven || treatment.startDate)}
                    </Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Expected End:</Text>
                    <Text style={styles.infoValue}>
                      {formatDate(treatment.withdrawalEndDate || treatment.expectedEndDate)}
                    </Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Veterinarian:</Text>
                    <Text style={styles.infoValue}>{getVetName(treatment)}</Text>
                  </View>
                </View>

                {/* Action Buttons */}
                <View style={styles.cardActions}>
                  <TouchableOpacity
                    style={styles.viewButton}
                    onPress={() => {
                      navigation.navigate('TreatmentDetails', { treatment });
                    }}
                  >
                    <Text style={styles.viewButtonText}>View Details</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.completeButton,
                      !canMarkCompleted(treatment) && styles.completeButtonDisabled,
                    ]}
                    onPress={() => handleMarkCompleted(treatment)}
                    disabled={!canMarkCompleted(treatment)}
                  >
                    <Text
                      style={[
                        styles.completeButtonText,
                        !canMarkCompleted(treatment) && styles.completeButtonTextDisabled,
                      ]}
                    >
                      Mark as Completed
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={() => handleDelete(treatment._id)}
                  >
                    <Ionicons name="trash-outline" size={rf(18)} color="#EF4444" />
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        ) : (
          <View style={styles.emptyStateCard}>
            <View style={styles.emptyIconContainer}>
              <Ionicons name="medical-outline" size={rf(48)} color="#059669" />
            </View>
            <Text style={styles.emptyTitle}>No Active Treatments</Text>
            <Text style={styles.emptySubtitle}>
              All your animals are currently healthy. New treatments will appear here.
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
    fontSize: rf(20),
    fontWeight: '700',
    color: Theme.colors.textPrimary,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: wp(4),
    gap: hp(1.5),
  },
  treatmentCard: {
    backgroundColor: Theme.colors.background,
    borderRadius: rf(12),
    padding: wp(4),
    marginBottom: hp(1.5),
    borderWidth: 1,
    borderColor: Theme.colors.border,
    ...Theme.shadows.md,
  },
  cardHeader: {
    marginBottom: hp(1.5),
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
    flex: 1,
  },
  animalIdBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(5, 150, 105, 0.08)',
    paddingHorizontal: wp(2.5),
    paddingVertical: hp(0.5),
    borderRadius: rf(8),
    gap: wp(1),
  },
  animalIdText: {
    fontSize: rf(11),
    fontWeight: '600',
    color: '#059669',
  },
  animalDetail: {
    fontSize: rf(14),
    color: Theme.colors.textSecondary,
  },
  treatmentInfo: {
    gap: hp(0.5),
    marginBottom: hp(1),
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: hp(0.5),
  },
  infoLabel: {
    fontSize: rf(14),
    color: Theme.colors.textSecondary,
  },
  infoValue: {
    fontSize: rf(14),
    fontWeight: '600',
    color: Theme.colors.textPrimary,
    textAlign: 'right',
  },
  cardActions: {
    flexDirection: 'row',
    gap: wp(2),
    marginTop: hp(1),
  },
  viewButton: {
    flex: 1,
    backgroundColor: Theme.colors.techBlue,
    borderRadius: rf(8),
    height: hp(5),
    justifyContent: 'center',
    alignItems: 'center',
  },
  viewButtonText: {
    color: '#FFFFFF',
    fontSize: rf(14),
    fontWeight: '600',
  },
  completeButton: {
    flex: 1,
    backgroundColor: 'transparent',
    borderRadius: rf(8),
    height: hp(5),
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Theme.colors.primaryGreen,
  },
  completeButtonDisabled: {
    borderColor: '#D1D5DB',
    opacity: 0.5,
  },
  completeButtonText: {
    color: Theme.colors.primaryGreen,
    fontSize: rf(14),
    fontWeight: '600',
  },
  completeButtonTextDisabled: {
    color: '#9CA3AF',
  },
  deleteButton: {
    width: wp(12),
    height: hp(5),
    backgroundColor: 'transparent',
    borderRadius: rf(8),
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EF4444',
  },
  emptyStateCard: {
    marginTop: hp(2),
    padding: wp(8),
    borderRadius: rf(8),
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
    gap: hp(1.5),
  },
  emptyIconContainer: {
    width: wp(16),
    height: wp(16),
    borderRadius: wp(8),
    backgroundColor: 'rgba(5, 150, 105, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: rf(18),
    fontWeight: '600',
    color: '#1F2937',
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: rf(14),
    color: '#6B7280',
    textAlign: 'center',
    marginTop: hp(0.5),
  },
});
