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
import { consultationAPI, vetAPI } from '../../config/api';
import { wp, hp, rf } from '../../utils/responsive';
import * as Location from 'expo-location';

export default function ConsultationRequestsScreen() {
  const navigation = useNavigation();
  const [allRequests, setAllRequests] = useState([]);
  const [filteredRequests, setFilteredRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState('incoming'); // 'incoming' or 'accepted'

  const getSafePhone = (raw) => {
    if (raw === undefined || raw === null) return '';
    if (typeof raw === 'string' || typeof raw === 'number') return String(raw);
    if (typeof raw === 'object' && raw.phone) return String(raw.phone);
    return '';
  };

  const applyFilter = useCallback((requestsList, filter) => {
    let filtered = requestsList;
    
    if (filter === 'incoming') {
      filtered = requestsList.filter((req) => req.status === 'pending');
    } else if (filter === 'accepted') {
      filtered = requestsList.filter((req) => req.status === 'active');
    }
    
    setFilteredRequests(filtered);
  }, []);

  const loadRequests = async () => {
    try {
      setLoading(true);
      
      // Get vet's location
      let vetLat, vetLng;
      
      try {
        // Try to get current location first
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          const location = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });
          vetLat = location.coords.latitude;
          vetLng = location.coords.longitude;
        }
      } catch (locationError) {
        // Error getting current location
      }
      
      // If location not available, try to get from vet profile
      if (!vetLat || !vetLng) {
        try {
          const profileResponse = await vetAPI.getProfile();
          if (profileResponse.data.success && profileResponse.data.data.location) {
            const coords = profileResponse.data.data.location.coordinates;
            if (coords && coords.length === 2) {
              vetLng = coords[0];
              vetLat = coords[1];
            }
          }
        } catch (profileError) {
          // Error getting profile location
        }
      }
      
      // If still no location, show error
      if (!vetLat || !vetLng) {
        Alert.alert(
          'Location Required',
          'Please enable location permissions or update your profile location to see nearby consultation requests.',
          [{ text: 'OK' }]
        );
        setLoading(false);
        setRefreshing(false);
        return;
      }
      
      // Get pending consultations near vet's location
      const pendingResponse = await consultationAPI.getPendingConsultationsNearVet(vetLat, vetLng);
      
      // Get accepted consultations (active status)
      const acceptedResponse = await consultationAPI.getVetConsultations();
      
      let pendingRequests = [];
      let acceptedRequests = [];
      
      if (pendingResponse.data.success) {
        const pending = pendingResponse.data.data || [];
        
        // Auto-delete pending requests older than 2 hours
        const now = new Date();
        const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);
        
        const requestsToDelete = [];
        pendingRequests = pending.filter((req) => {
          const createdAt = new Date(req.createdAt);
          if (createdAt < twoHoursAgo) {
            // Request is older than 2 hours and still pending
            requestsToDelete.push(req._id);
            return false; // Exclude from list
          }
          return true;
        });
        
        // Delete old pending requests in background
        if (requestsToDelete.length > 0) {
          Promise.all(
            requestsToDelete.map((id) =>
              consultationAPI.deleteConsultation(id).catch((err) => {
                // Error auto-deleting consultation
              })
            )
          );
        }
      }
      
      if (acceptedResponse.data.success) {
        // Only show active consultations, exclude completed ones
        acceptedRequests = (acceptedResponse.data.data || []).filter(
          (c) => c.status === 'active' && c.status !== 'completed'
        );
      }
      
      // Combine both lists
      const combined = [...pendingRequests, ...acceptedRequests];
      setAllRequests(combined);
      applyFilter(combined, activeFilter);
    } catch (error) {
      // Error loading requests
      Alert.alert('Error', error.response?.data?.message || 'Failed to load consultation requests');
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
    applyFilter(allRequests, activeFilter);
  }, [activeFilter, allRequests, applyFilter]);

  const onRefresh = () => {
    setRefreshing(true);
    loadRequests();
  };

  const handleAccept = async (consultationId) => {
    try {
      const response = await consultationAPI.acceptConsultation(consultationId);
      if (response.data.success) {
        Alert.alert('Success', 'Consultation request accepted');
        loadRequests();
        navigation.navigate('ConsultationChat', { consultationId });
      } else {
        Alert.alert('Error', response.data.message || 'Failed to accept consultation');
      }
    } catch (error) {
      // Error accepting consultation
      Alert.alert('Error', error.response?.data?.message || 'Failed to accept consultation');
    }
  };

  const handleReject = async (consultationId) => {
    Alert.alert(
      'Reject Consultation',
      'Are you sure you want to reject this consultation request?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reject',
          style: 'destructive',
          onPress: async () => {
            try {
              // Delete the consultation by setting status to 'closed'
              await consultationAPI.deleteConsultation(consultationId);
              Alert.alert('Success', 'Consultation request rejected and removed');
              loadRequests();
            } catch (error) {
              // Error rejecting consultation
              Alert.alert('Error', error.response?.data?.message || 'Failed to reject consultation');
            }
          },
        },
      ]
    );
  };

  const handleDelete = async (consultationId, farmerName) => {
    Alert.alert(
      'Delete Consultation',
      `Are you sure you want to delete this consultation with ${farmerName || 'this farmer'}? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await consultationAPI.deleteConsultation(consultationId);
              Alert.alert('Success', 'Consultation deleted successfully');
              loadRequests();
            } catch (error) {
              // Error deleting consultation
              Alert.alert('Error', error.response?.data?.message || 'Failed to delete consultation');
            }
          },
        },
      ]
    );
  };

  const handleComplete = async (consultationId, farmerName) => {
    Alert.alert(
      'Complete Consultation',
      `Are you sure you want to mark this consultation with ${farmerName || 'this farmer'} as complete? It will be moved to history.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Complete',
          onPress: async () => {
            try {
              await consultationAPI.updateConsultationStatus(consultationId, 'completed');
              
              // Immediately remove from current list (optimistic update)
              setAllRequests(prev => prev.filter(req => req._id !== consultationId));
              setFilteredRequests(prev => prev.filter(req => req._id !== consultationId));
              
              Alert.alert(
                'Success', 
                'Consultation marked as complete. You can view it in the History tab on your dashboard.',
                [{ text: 'OK' }]
              );
              
              // Reload to ensure sync with backend
              loadRequests();
            } catch (error) {
              // Error completing consultation
              Alert.alert('Error', error.response?.data?.message || 'Failed to complete consultation');
              // Reload on error to restore correct state
              loadRequests();
            }
          },
        },
      ]
    );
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

  const formatDistance = (distance) => {
    if (!distance) return 'Distance unknown';
    if (distance < 1000) {
      return `${Math.round(distance)}m away`;
    }
    return `${(distance / 1000).toFixed(1)} km away`;
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerButton}>
          <Ionicons name="arrow-back" size={rf(24)} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Consultation Requests</Text>
        <TouchableOpacity style={styles.headerButton}>
          <Ionicons name="notifications-outline" size={rf(24)} color="#1F2937" />
        </TouchableOpacity>
      </View>

      {/* Filter Buttons */}
      <View style={styles.filterContainer}>
        <TouchableOpacity
          style={[
            styles.filterButton,
            activeFilter === 'incoming' && styles.filterButtonActive,
          ]}
          onPress={() => setActiveFilter('incoming')}
          activeOpacity={0.7}
        >
          <Ionicons
            name="mail-unread"
            size={rf(16)}
            color={activeFilter === 'incoming' ? '#FFFFFF' : '#2563EB'}
          />
          <Text
            style={[
              styles.filterButtonText,
              activeFilter === 'incoming' && styles.filterButtonTextActive,
            ]}
          >
            Incoming Requests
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
            Accepted Requests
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
            filteredRequests.map((request) => (
              <View key={request._id} style={styles.requestCard}>
                <View style={styles.cardContent}>
                  <View style={styles.cardHeader}>
                    <View style={styles.headerLeft}>
                      <Text style={styles.farmerName}>
                        {request.farmerName || request.farmerId?.name || 'Farmer'}
                      </Text>
                      <Text style={styles.timestamp}>
                        {formatDate(request.createdAt)}
                      </Text>
                    </View>
                    {request.status === 'active' && (
                      <TouchableOpacity
                        style={styles.deleteButton}
                        onPress={() => handleDelete(request._id, request.farmerName || request.farmerId?.name)}
                        activeOpacity={0.7}
                      >
                        <Ionicons name="trash-outline" size={rf(18)} color="#EF4444" />
                      </TouchableOpacity>
                    )}
                  </View>

                  <Text style={styles.symptomsText}>
                    {request.symptoms || request.symptom || 'No symptoms provided'}
                  </Text>

                  <View style={styles.divider} />

                  <View style={styles.infoContainer}>
                    <View style={styles.infoRow}>
                      <Ionicons name="call" size={rf(16)} color="#6B7280" />
                      <Text style={styles.infoText}>
                        {getSafePhone(request.mobileNumber ?? request.farmerMobile) || 'N/A'}
                      </Text>
                    </View>
                    {request.distance && (
                      <View style={styles.infoRow}>
                        <Ionicons name="location" size={rf(16)} color="#6B7280" />
                        <Text style={styles.infoText}>
                          {formatDistance(request.distance)}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>

                {request.status === 'pending' && (
                  <View style={styles.actionsContainer}>
                    <TouchableOpacity
                      style={styles.rejectButton}
                      onPress={() => handleReject(request._id)}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.rejectButtonText}>Reject</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.acceptButton}
                      onPress={() => handleAccept(request._id)}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.acceptButtonText}>Accept</Text>
                    </TouchableOpacity>
                  </View>
                )}

                {request.status === 'active' && (
                  <View style={styles.activeActionsContainer}>
                    <TouchableOpacity
                      style={styles.chatButton}
                      onPress={() => navigation.navigate('ConsultationChat', { consultationId: request._id })}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="chatbubbles" size={rf(18)} color="#FFFFFF" />
                      <Text style={styles.chatButtonText}>Chat</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.completeButton}
                      onPress={() => handleComplete(request._id, request.farmerName || request.farmerId?.name)}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="checkmark-circle" size={rf(18)} color="#FFFFFF" />
                      <Text style={styles.completeButtonText}>Complete</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            ))
          ) : (
            <View style={styles.emptyState}>
              <Ionicons name="mail-outline" size={rf(64)} color="#9CA3AF" />
              <Text style={styles.emptyTitle}>
                {activeFilter === 'incoming'
                  ? 'No Incoming Requests'
                  : 'No Accepted Requests'}
              </Text>
              <Text style={styles.emptyText}>
                {activeFilter === 'incoming'
                  ? "You're all caught up! New consultation requests will appear here."
                  : 'You have no accepted consultation requests at the moment.'}
              </Text>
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
  farmerName: {
    fontSize: rf(18),
    fontWeight: '700',
    color: '#1F2937',
  },
  timestamp: {
    fontSize: rf(12),
    color: '#6B7280',
    marginTop: hp(0.3),
  },
  deleteButton: {
    width: wp(8),
    height: wp(8),
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: rf(8),
    backgroundColor: '#FEE2E2',
    marginLeft: wp(2),
  },
  symptomsText: {
    fontSize: rf(16),
    color: '#6B7280',
    lineHeight: rf(22),
  },
  divider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: hp(1),
    marginHorizontal: -wp(4),
  },
  infoContainer: {
    gap: hp(1),
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
  },
  infoText: {
    fontSize: rf(14),
    color: '#6B7280',
  },
  actionsContainer: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  rejectButton: {
    flex: 1,
    height: hp(6),
    backgroundColor: '#EF4444',
    justifyContent: 'center',
    alignItems: 'center',
  },
  rejectButtonText: {
    fontSize: rf(16),
    fontWeight: '700',
    color: '#FFFFFF',
  },
  acceptButton: {
    flex: 1,
    height: hp(6),
    backgroundColor: '#10B981',
    justifyContent: 'center',
    alignItems: 'center',
  },
  acceptButtonText: {
    fontSize: rf(16),
    fontWeight: '700',
    color: '#FFFFFF',
  },
  activeActionsContainer: {
    flexDirection: 'row',
    gap: wp(2),
    paddingHorizontal: wp(4),
    paddingBottom: hp(2),
  },
  chatButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: wp(1.5),
    backgroundColor: '#1976D2',
    paddingVertical: hp(1.5),
    borderRadius: rf(12),
  },
  chatButtonText: {
    fontSize: rf(14),
    fontWeight: '700',
    color: '#FFFFFF',
  },
  completeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: wp(1.5),
    backgroundColor: '#10B981',
    paddingVertical: hp(1.5),
    borderRadius: rf(12),
  },
  completeButtonText: {
    fontSize: rf(14),
    fontWeight: '700',
    color: '#FFFFFF',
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
    fontSize: rf(16),
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: rf(24),
  },
});
