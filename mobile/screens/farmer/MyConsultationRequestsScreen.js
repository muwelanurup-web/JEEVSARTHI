import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../../constants/Theme';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { consultationAPI } from '../../config/api';
import { useSocket } from '../../context/SocketContext';
import { wp, hp, rf } from '../../utils/responsive';

export default function MyConsultationRequestsScreen() {
  const navigation = useNavigation();
  const { on: socketOn, isConnected } = useSocket();
  const [requests, setRequests] = useState([]);
  const [filteredRequests, setFilteredRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState('all'); // 'all', 'pending', 'accepted'

  const applyFilter = useCallback((requestsList, filter) => {
    let filtered = requestsList;
    
    if (filter === 'pending') {
      filtered = requestsList.filter((req) => req.status === 'pending');
    } else if (filter === 'accepted') {
      filtered = requestsList.filter((req) => req.status === 'active');
    }
    
    setFilteredRequests(filtered);
  }, []);

  const loadRequests = async () => {
    try {
      setLoading(true);
      const response = await consultationAPI.getFarmerConsultations();
      if (response.data.success) {
        // Filter out closed consultations (deleted ones)
        const allRequests = response.data.data || [];
        const activeRequests = allRequests.filter((req) => req.status !== 'closed');
        
        // Auto-delete pending requests older than 2 hours
        const now = new Date();
        const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);
        
        const requestsToDelete = [];
        const validRequests = activeRequests.filter((req) => {
          if (req.status === 'pending') {
            const createdAt = new Date(req.createdAt);
            if (createdAt < twoHoursAgo) {
              // Request is older than 2 hours and still pending
              requestsToDelete.push(req._id);
              return false; // Exclude from list
            }
          }
          return true;
        });
        
        // Delete old pending requests in background
        if (requestsToDelete.length > 0) {
          Promise.all(
            requestsToDelete.map((id) =>
              consultationAPI.deleteConsultation(id).catch((err) => {
                console.error(`Error auto-deleting consultation ${id}:`, err);
              })
            )
          );
        }
        
        setRequests(validRequests);
        applyFilter(validRequests, activeFilter);
      }
    } catch (error) {
      console.error('Error loading requests:', error);
      Alert.alert('Error', 'Failed to load consultation requests');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      loadRequests();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])
  );

  useEffect(() => {
    applyFilter(requests, activeFilter);
  }, [activeFilter, requests, applyFilter]);

  // Listen for real-time consultation accepted notifications via socket
  useEffect(() => {
    if (!isConnected) return;

    const cleanup = socketOn('consultation-accepted', (consultationData) => {
      // Reload requests to get updated status
      loadRequests();

      // Show notification
      Alert.alert(
        'Consultation Accepted!',
        `Your consultation has been accepted by ${consultationData.vetName || 'a veterinarian'}`,
        [
          { 
            text: 'View', 
            onPress: () => {
              navigation.navigate('FarmerConsultationChat', { 
                consultationId: consultationData.consultationId 
              });
            }
          },
          { text: 'OK' },
        ]
      );
    });

    return cleanup;
  }, [isConnected, socketOn, navigation]);

  const onRefresh = () => {
    setRefreshing(true);
    loadRequests();
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return `Today, ${date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}`;
    } else if (diffDays === 1) {
      return `Yesterday, ${date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}`;
    } else {
      return date.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
    }
  };

  const getStatusInfo = (status) => {
    switch (status) {
      case 'pending':
        return {
          label: 'Pending',
          color: '#F59E0B',
          bgColor: '#FEF3C7',
          icon: 'time-outline',
        };
      case 'active':
        return {
          label: 'Accepted',
          color: '#10B981',
          bgColor: '#D1FAE5',
          icon: 'checkmark-circle',
        };
      case 'closed':
        return {
          label: 'Closed',
          color: '#6B7280',
          bgColor: '#F3F4F6',
          icon: 'checkmark-done',
        };
      case 'rejected':
        return {
          label: 'Rejected',
          color: '#EF4444',
          bgColor: '#FEE2E2',
          icon: 'close-circle',
        };
      default:
        return {
          label: status || 'Unknown',
          color: '#6B7280',
          bgColor: '#F3F4F6',
          icon: 'help-circle',
        };
    }
  };

  const handleChat = (consultationId) => {
    navigation.navigate('FarmerConsultationChat', { consultationId });
  };

  const handleDelete = (consultationId, animalName) => {
    Alert.alert(
      'Delete Consultation Request',
      `Are you sure you want to delete this consultation request for ${animalName || 'this animal'}? This action cannot be undone.`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const response = await consultationAPI.deleteConsultation(consultationId);
              if (response.data.success) {
                Alert.alert('Success', 'Consultation request deleted successfully');
                loadRequests(); // Refresh the list
              } else {
                Alert.alert('Error', response.data.message || 'Failed to delete consultation request');
              }
            } catch (error) {
              console.error('Error deleting consultation:', error);
              Alert.alert('Error', error.response?.data?.message || 'Failed to delete consultation request');
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerButton}>
          <Ionicons name="arrow-back" size={rf(24)} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Consultation Requests</Text>
        <View style={styles.headerButton} />
      </View>

      {/* Filter Buttons */}
      <View style={styles.filterContainer}>
        <TouchableOpacity
          style={[
            styles.filterButton,
            activeFilter === 'all' && styles.filterButtonActive,
          ]}
          onPress={() => setActiveFilter('all')}
          activeOpacity={0.7}
        >
          <Text
            style={[
              styles.filterButtonText,
              activeFilter === 'all' && styles.filterButtonTextActive,
            ]}
          >
            All
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.filterButton,
            activeFilter === 'pending' && styles.filterButtonActive,
          ]}
          onPress={() => setActiveFilter('pending')}
          activeOpacity={0.7}
        >
          <Ionicons
            name="time-outline"
            size={rf(16)}
            color={activeFilter === 'pending' ? '#FFFFFF' : '#F59E0B'}
          />
          <Text
            style={[
              styles.filterButtonText,
              activeFilter === 'pending' && styles.filterButtonTextActive,
            ]}
          >
            Pending
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.filterButton,
            activeFilter === 'accepted' && styles.filterButtonActive,
          ]}
          onPress={() => setActiveFilter('accepted')}
          activeOpacity={0.7}
        >
          <Ionicons
            name="checkmark-circle"
            size={rf(16)}
            color={activeFilter === 'accepted' ? '#FFFFFF' : '#10B981'}
          />
          <Text
            style={[
              styles.filterButtonText,
              activeFilter === 'accepted' && styles.filterButtonTextActive,
            ]}
          >
            Accepted
          </Text>
        </TouchableOpacity>
      </View>

      {loading && !refreshing ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#10B981" />
          <Text style={styles.loadingText}>Loading requests...</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#10B981" />
          }
        >
          {filteredRequests.length > 0 ? (
            filteredRequests.map((request) => {
              const statusInfo = getStatusInfo(request.status);
              const canChat = request.status === 'active' && request.vetId;

              return (
                <View key={request._id} style={styles.requestCard}>
                  <View style={styles.cardContent}>
                    <View style={styles.cardHeader}>
                      <View style={styles.headerLeft}>
                        <Text style={styles.animalName}>
                          {request.animalId?.animalName || 'Animal'}
                        </Text>
                        {request.animalId?.pashuAadhaarId && (
                          <Text style={styles.animalId}>
                            ID: {request.animalId.pashuAadhaarId}
                          </Text>
                        )}
                      </View>
                      <View style={styles.headerRight}>
                        <View style={[styles.statusBadge, { backgroundColor: statusInfo.bgColor }]}>
                          <Ionicons name={statusInfo.icon} size={rf(14)} color={statusInfo.color} />
                          <Text style={[styles.statusText, { color: statusInfo.color }]}>
                            {statusInfo.label}
                          </Text>
                        </View>
                        <TouchableOpacity
                          style={styles.deleteButton}
                          onPress={() => handleDelete(request._id, request.animalId?.animalName)}
                          activeOpacity={0.7}
                        >
                          <Ionicons name="trash-outline" size={rf(18)} color="#EF4444" />
                        </TouchableOpacity>
                      </View>
                    </View>

                    <Text style={styles.timestamp}>{formatDate(request.createdAt)}</Text>

                    <View style={styles.symptomsContainer}>
                      <Text style={styles.symptomsLabel}>Symptoms:</Text>
                      <Text style={styles.symptomsText}>
                        {request.symptoms || request.symptom || 'No symptoms provided'}
                      </Text>
                    </View>

                    {request.vetId && (
                      <View style={styles.vetInfo}>
                        <Ionicons name="medical" size={rf(16)} color="#10B981" />
                        <Text style={styles.vetName}>
                          Dr. {request.vetId.name || 'Veterinarian'}
                        </Text>
                      </View>
                    )}

                    {request.vetId?.phone && (
                      <View style={styles.vetInfo}>
                        <Ionicons name="call" size={rf(16)} color="#6B7280" />
                        <Text style={styles.vetPhone}>{request.vetId.phone}</Text>
                      </View>
                    )}
                  </View>

                  {canChat && (
                    <TouchableOpacity
                      style={styles.chatButton}
                      onPress={() => handleChat(request._id)}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="chatbubbles" size={rf(20)} color="#FFFFFF" />
                      <Text style={styles.chatButtonText}>Chat with Veterinarian</Text>
                    </TouchableOpacity>
                  )}

                  {request.status === 'pending' && (
                    <View style={styles.pendingInfo}>
                      <Ionicons name="information-circle" size={rf(16)} color="#F59E0B" />
                      <Text style={styles.pendingText}>
                        Waiting for a veterinarian to accept your request
                      </Text>
                    </View>
                  )}

                  {request.status === 'rejected' && (
                    <View style={styles.rejectedInfo}>
                      <Ionicons name="alert-circle" size={rf(16)} color="#EF4444" />
                      <Text style={styles.rejectedText}>
                        This request was rejected. You can create a new consultation request.
                      </Text>
                    </View>
                  )}
                </View>
              );
            })
          ) : (
            <View style={styles.emptyState}>
              <Ionicons name="document-text-outline" size={rf(64)} color="#9CA3AF" />
              <Text style={styles.emptyTitle}>
                {activeFilter === 'all'
                  ? 'No Consultation Requests'
                  : activeFilter === 'pending'
                  ? 'No Pending Requests'
                  : 'No Accepted Requests'}
              </Text>
              <Text style={styles.emptyText}>
                {activeFilter === 'all'
                  ? "You haven't created any consultation requests yet. Find a veterinarian and create your first request!"
                  : activeFilter === 'pending'
                  ? 'You have no pending consultation requests at the moment.'
                  : 'You have no accepted consultation requests at the moment.'}
              </Text>
              <TouchableOpacity
                style={styles.findVetButton}
                onPress={() => navigation.navigate('FindVeterinarian')}
                activeOpacity={0.7}
              >
                <Ionicons name="search" size={rf(20)} color="#FFFFFF" />
                <Text style={styles.findVetButtonText}>Find Veterinarian</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: wp(4),
    paddingVertical: hp(2),
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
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
    color: '#1F2937',
  },
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.5),
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    gap: wp(2),
  },
  filterButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: wp(1.5),
    paddingVertical: hp(1),
    paddingHorizontal: wp(3),
    borderRadius: rf(8),
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  filterButtonActive: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  filterButtonText: {
    fontSize: rf(14),
    fontWeight: '600',
    color: '#6B7280',
  },
  filterButtonTextActive: {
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
    color: '#6B7280',
  },
  requestCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: rf(12),
    marginBottom: hp(2),
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    ...Theme.shadows.md,
  },
  cardContent: {
    padding: wp(4),
    gap: hp(1.5),
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  headerLeft: {
    flex: 1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
  },
  animalName: {
    fontSize: rf(18),
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: hp(0.3),
  },
  animalId: {
    fontSize: rf(12),
    color: '#6B7280',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(1.5),
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.5),
    borderRadius: rf(12),
  },
  statusText: {
    fontSize: rf(12),
    fontWeight: '600',
  },
  deleteButton: {
    width: wp(8),
    height: wp(8),
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: rf(8),
    backgroundColor: '#FEE2E2',
  },
  timestamp: {
    fontSize: rf(12),
    color: '#6B7280',
  },
  symptomsContainer: {
    marginTop: hp(0.5),
  },
  symptomsLabel: {
    fontSize: rf(13),
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: hp(0.5),
  },
  symptomsText: {
    fontSize: rf(15),
    color: '#1F2937',
    lineHeight: rf(22),
  },
  vetInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
    marginTop: hp(0.5),
  },
  vetName: {
    fontSize: rf(14),
    fontWeight: '600',
    color: '#10B981',
  },
  vetPhone: {
    fontSize: rf(14),
    color: '#6B7280',
  },
  chatButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: wp(2),
    backgroundColor: '#10B981',
    paddingVertical: hp(1.5),
    marginHorizontal: wp(4),
    marginBottom: hp(2),
    borderRadius: rf(12),
  },
  chatButtonText: {
    fontSize: rf(16),
    fontWeight: '700',
    color: '#FFFFFF',
  },
  pendingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.5),
    backgroundColor: '#FEF3C7',
    marginHorizontal: wp(4),
    marginBottom: hp(2),
    borderRadius: rf(8),
  },
  pendingText: {
    flex: 1,
    fontSize: rf(13),
    color: '#92400E',
  },
  rejectedInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.5),
    backgroundColor: '#FEE2E2',
    marginHorizontal: wp(4),
    marginBottom: hp(2),
    borderRadius: rf(8),
  },
  rejectedText: {
    flex: 1,
    fontSize: rf(13),
    color: '#991B1B',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: hp(10),
    paddingHorizontal: wp(8),
    gap: hp(2),
  },
  emptyTitle: {
    fontSize: rf(18),
    fontWeight: '700',
    color: '#1F2937',
  },
  emptyText: {
    fontSize: rf(14),
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: rf(20),
  },
  findVetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
    backgroundColor: '#10B981',
    paddingHorizontal: wp(6),
    paddingVertical: hp(1.5),
    borderRadius: rf(12),
    marginTop: hp(2),
  },
  findVetButtonText: {
    fontSize: rf(16),
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
