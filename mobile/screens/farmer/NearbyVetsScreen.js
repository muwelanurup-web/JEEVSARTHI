import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Linking,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../../constants/Theme';
import { useNavigation, useRoute } from '@react-navigation/native';
import { consultationAPI } from '../../config/api';
import { wp, hp, rf } from '../../utils/responsive';
import { getApiBaseUrl } from '../../config/api';

export default function NearbyVetsScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { latitude, longitude } = route.params || {};
  const [vets, setVets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (latitude && longitude) {
      loadNearbyVets();
    } else {
      Alert.alert('Error', 'Location not available');
      navigation.goBack();
    }
  }, [latitude, longitude]);

  const loadNearbyVets = async () => {
    try {
      setLoading(true);
      const response = await consultationAPI.findNearbyVets(latitude, longitude, 25000); // 25km radius
      
      if (response.data.success) {
        setVets(response.data.data || []);
        if (response.data.data.length === 0) {
          Alert.alert('No Vets Found', 'No veterinarians found within 25km radius.');
        }
      } else {
        Alert.alert('Error', response.data.message || 'Failed to load veterinarians');
      }
    } catch (error) {
      console.error('Error loading nearby vets:', error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to load veterinarians');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadNearbyVets();
  };

  const getVetImageUrl = (avatar) => {
    if (!avatar) return null;
    const baseUrl = getApiBaseUrl().replace('/api', '');
    return avatar.startsWith('http') ? avatar : `${baseUrl}${avatar}`;
  };

  const formatDistance = (distance) => {
    if (distance < 1000) {
      return `${Math.round(distance)}m away`;
    }
    return `${(distance / 1000).toFixed(1)} km away`;
  };

  const handleRequestConsultation = (vet) => {
    navigation.navigate('RequestConsultation', {
      vetId: vet._id,
      vetName: vet.name,
      latitude,
      longitude,
      allVets: vets.map(v => v._id), // Pass all vet IDs for fallback
    });
  };

  const handleCall1962 = () => {
    const phoneNumber = '1962';
    const phoneUrl = Platform.OS === 'android' ? `tel:${phoneNumber}` : `telprompt:${phoneNumber}`;
    
    Linking.canOpenURL(phoneUrl)
      .then((supported) => {
        if (supported) {
          return Linking.openURL(phoneUrl);
        } else {
          Alert.alert('Error', 'Phone calls are not supported on this device');
        }
      })
      .catch((err) => {
        console.error('Error opening phone dialer:', err);
        Alert.alert('Error', 'Unable to make phone call. Please dial 1962 manually.');
      });
  };

  // Check if there are any online vets
  const hasOnlineVets = vets.some(vet => vet.onlineStatus === 'online' || vet.isAvailable);

  if (loading && !refreshing) {
    return (
      <View style={styles.container}>
        <LinearGradient
          colors={['#2E7D32', '#1976D2']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.headerGradient}
        >
          <View style={styles.header}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerButton}>
              <View style={styles.headerIconContainer}>
                <Ionicons name="arrow-back" size={rf(24)} color="#FFFFFF" />
              </View>
            </TouchableOpacity>
            <View style={styles.headerTitleContainer}>
              <View style={styles.logoContainer}>
                <Ionicons name="leaf" size={rf(20)} color="#FFFFFF" />
              </View>
              <Text style={styles.headerTitle}>Nearby Veterinarians</Text>
            </View>
            <View style={styles.headerButton} />
          </View>
        </LinearGradient>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#16a34a" />
          <Text style={styles.loadingText}>Finding nearby veterinarians...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Modern Header with Gradient */}
      <LinearGradient
        colors={['#2E7D32', '#1976D2']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.headerGradient}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerButton}>
            <View style={styles.headerIconContainer}>
              <Ionicons name="arrow-back" size={rf(24)} color="#FFFFFF" />
            </View>
          </TouchableOpacity>
          <View style={styles.headerTitleContainer}>
            <View style={styles.logoContainer}>
              <Ionicons name="leaf" size={rf(20)} color="#FFFFFF" />
            </View>
            <Text style={styles.headerTitle}>Nearby Veterinarians</Text>
          </View>
          <View style={styles.headerButton} />
        </View>
      </LinearGradient>

      {/* Location Info Banner */}
      <LinearGradient
        colors={['#dcfce7', '#f0fdf4']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.locationBanner}
      >
        <View style={styles.locationBannerContent}>
          <Ionicons name="location" size={rf(18)} color="#16a34a" />
          <Text style={styles.locationText}>Showing veterinarians within 25 km radius</Text>
        </View>
      </LinearGradient>

      {/* Call 1962 Banner - Show when no online vets */}
      {!hasOnlineVets && vets.length > 0 && (
        <View style={styles.callBannerContainer}>
          <LinearGradient
            colors={['#fef3c7', '#fde68a']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.callBanner}
          >
            <View style={styles.callBannerContent}>
              <View style={styles.callBannerIconContainer}>
                <Ionicons name="call" size={rf(24)} color="#d97706" />
              </View>
              <View style={styles.callBannerTextContainer}>
                <Text style={styles.callBannerTitle}>No Veterinarians Available</Text>
                <Text style={styles.callBannerSubtitle}>Call our helpline for assistance</Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.callButton}
              onPress={handleCall1962}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={['#d97706', '#b45309']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.callButtonGradient}
              >
                <Ionicons name="call" size={rf(20)} color="#FFFFFF" />
                <Text style={styles.callButtonText}>Call 1962</Text>
              </LinearGradient>
            </TouchableOpacity>
          </LinearGradient>
        </View>
      )}

      {/* Vets List */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#2E7D32" />
        }
      >
        {vets.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconContainer}>
              <Ionicons name="search-off" size={rf(64)} color="#9ca3af" />
            </View>
            <Text style={styles.emptyTitle}>No Veterinarians Found</Text>
            <Text style={styles.emptyText}>
              We couldn't find any veterinarians in your immediate area. Please call our helpline for assistance.
            </Text>
            <TouchableOpacity
              style={styles.call1962Button}
              onPress={handleCall1962}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={['#d97706', '#b45309']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.call1962ButtonGradient}
              >
                <Ionicons name="call" size={rf(22)} color="#FFFFFF" />
                <Text style={styles.call1962ButtonText}>Call 1962</Text>
              </LinearGradient>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.retryButton}
              onPress={loadNearbyVets}
              activeOpacity={0.7}
            >
              <Ionicons name="refresh" size={rf(18)} color="#16a34a" />
              <Text style={styles.retryButtonTextSecondary}>Try Again</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={styles.resultsHeader}>
              <Text style={styles.resultsCount}>{vets.length} Veterinarian{vets.length !== 1 ? 's' : ''} Found</Text>
            </View>
            {vets.map((vet) => {
              const vetImageUrl = getVetImageUrl(vet.avatar);
              const isOnline = vet.onlineStatus === 'online' || vet.isAvailable;
              
              return (
                <View key={vet._id} style={styles.vetCard}>
                  <View style={styles.vetCardHeader}>
                    <View style={styles.vetImageContainer}>
                      {vetImageUrl ? (
                        <Image source={{ uri: vetImageUrl }} style={styles.vetImage} />
                      ) : (
                        <LinearGradient
                          colors={['#dcfce7', '#bbf7d0']}
                          style={styles.vetImagePlaceholder}
                        >
                          <Ionicons name="person" size={rf(32)} color="#16a34a" />
                        </LinearGradient>
                      )}
                      {isOnline && <View style={styles.onlineIndicator} />}
                    </View>
                    <View style={styles.vetDetails}>
                      <View style={styles.vetNameRow}>
                        <Text style={styles.vetName}>{vet.name || 'Dr. Veterinarian'}</Text>
                        <View style={[styles.statusBadge, isOnline ? styles.statusOnline : styles.statusOffline]}>
                          <View style={[styles.statusDot, isOnline && styles.statusDotOnline]} />
                          <Text style={[styles.statusText, isOnline ? styles.statusTextOnline : styles.statusTextOffline]}>
                            {isOnline ? 'Available' : 'Offline'}
                          </Text>
                        </View>
                      </View>
                      <View style={styles.vetContact}>
                        <Ionicons name="call-outline" size={rf(16)} color="#6b7280" />
                        <Text style={styles.vetPhone}>{vet.phone || 'N/A'}</Text>
                      </View>
                      <View style={styles.vetContact}>
                        <Ionicons name="location-outline" size={rf(16)} color="#6b7280" />
                        <Text style={styles.vetDistance}>
                          {vet.distance ? formatDistance(vet.distance) : 'Distance unknown'}
                        </Text>
                      </View>
                    </View>
                  </View>
                  <TouchableOpacity
                    style={[styles.requestButton, !isOnline && styles.requestButtonDisabled]}
                    onPress={() => handleRequestConsultation(vet)}
                    disabled={!isOnline}
                    activeOpacity={0.85}
                  >
                    <LinearGradient
                      colors={isOnline ? ['#16a34a', '#15803d'] : ['#e5e7eb', '#d1d5db']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.requestButtonGradient}
                    >
                      <Ionicons 
                        name={isOnline ? 'chatbubble-ellipses' : 'time-outline'} 
                        size={rf(18)} 
                        color={isOnline ? '#FFFFFF' : '#9ca3af'} 
                      />
                      <Text style={[styles.requestButtonText, !isOnline && styles.requestButtonTextDisabled]}>
                        {isOnline ? 'Request Consultation' : 'Currently Offline'}
                      </Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              );
            })}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  headerGradient: {
    paddingTop: hp(4),
    paddingBottom: hp(2),
    ...Theme.shadows.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: wp(4),
  },
  headerButton: {
    width: wp(12),
    height: wp(12),
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerIconContainer: {
    width: wp(10),
    height: wp(10),
    borderRadius: wp(5),
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
  },
  logoContainer: {
    width: wp(9),
    height: wp(9),
    borderRadius: wp(4.5),
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: rf(20),
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  locationBanner: {
    paddingVertical: hp(1.5),
    paddingHorizontal: wp(4),
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(22, 163, 74, 0.1)',
  },
  locationBannerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: wp(2),
  },
  locationText: {
    fontSize: rf(14),
    color: '#16a34a',
    fontWeight: '600',
    textAlign: 'center',
  },
  resultsHeader: {
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.5),
    marginBottom: hp(1),
  },
  resultsCount: {
    fontSize: rf(15),
    fontWeight: '700',
    color: '#11182b',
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
    gap: hp(2.5),
    backgroundColor: '#F8F9FA',
  },
  loadingText: {
    fontSize: rf(15),
    color: '#6b7280',
    fontWeight: '600',
  },
  vetCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: rf(20),
    padding: wp(4.5),
    marginBottom: hp(2.5),
    marginHorizontal: wp(4),
    ...Theme.shadows.md,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.05)',
  },
  vetCardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: hp(2.5),
    gap: wp(4),
  },
  vetImageContainer: {
    width: wp(18),
    height: wp(18),
    borderRadius: wp(9),
    overflow: 'visible',
    position: 'relative',
  },
  vetImage: {
    width: '100%',
    height: '100%',
    borderRadius: wp(9),
  },
  vetImagePlaceholder: {
    width: '100%',
    height: '100%',
    borderRadius: wp(9),
    justifyContent: 'center',
    alignItems: 'center',
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: wp(5),
    height: wp(5),
    borderRadius: wp(2.5),
    backgroundColor: '#16a34a',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  vetDetails: {
    flex: 1,
    gap: hp(0.8),
  },
  vetNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: wp(2),
  },
  vetName: {
    fontSize: rf(18),
    fontWeight: '700',
    color: '#11182b',
    flex: 1,
  },
  vetContact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
  },
  vetPhone: {
    fontSize: rf(14),
    color: '#6b7280',
    fontWeight: '500',
  },
  vetDistance: {
    fontSize: rf(14),
    color: '#6b7280',
    fontWeight: '500',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: wp(2.5),
    paddingVertical: hp(0.5),
    borderRadius: rf(999),
    gap: wp(1.5),
    backgroundColor: 'rgba(156, 163, 175, 0.1)',
  },
  statusOnline: {
    backgroundColor: 'rgba(22, 163, 74, 0.1)',
  },
  statusDot: {
    width: wp(2.5),
    height: wp(2.5),
    borderRadius: wp(1.25),
    backgroundColor: '#9ca3af',
  },
  statusDotOnline: {
    backgroundColor: '#16a34a',
  },
  statusText: {
    fontSize: rf(12),
    fontWeight: '600',
    color: '#9ca3af',
  },
  statusTextOnline: {
    color: '#16a34a',
  },
  statusTextOffline: {
    color: '#9ca3af',
  },
  requestButton: {
    width: '100%',
    height: hp(6),
    borderRadius: rf(14),
    overflow: 'hidden',
    ...Theme.shadows.sm,
  },
  requestButtonGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: wp(2),
    paddingHorizontal: wp(4),
  },
  requestButtonDisabled: {
    opacity: 0.6,
  },
  requestButtonText: {
    fontSize: rf(15),
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  requestButtonTextDisabled: {
    color: '#9ca3af',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: hp(10),
    paddingHorizontal: wp(8),
    gap: hp(3),
  },
  emptyIconContainer: {
    width: wp(24),
    height: wp(24),
    borderRadius: wp(12),
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: hp(1),
  },
  emptyTitle: {
    fontSize: rf(22),
    fontWeight: '700',
    color: '#11182b',
    textAlign: 'center',
  },
  emptyText: {
    fontSize: rf(15),
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: rf(22),
    fontWeight: '500',
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#16a34a',
    paddingHorizontal: wp(6),
    paddingVertical: hp(1.5),
    borderRadius: rf(12),
    gap: wp(2),
    marginTop: hp(2),
    ...Theme.shadows.sm,
  },
  retryButtonText: {
    fontSize: rf(15),
    fontWeight: '700',
    color: '#FFFFFF',
  },
  retryButtonTextSecondary: {
    fontSize: rf(15),
    fontWeight: '600',
    color: '#16a34a',
    marginLeft: wp(2),
  },
  callBannerContainer: {
    paddingHorizontal: wp(4),
    paddingTop: hp(2),
    paddingBottom: hp(1),
  },
  callBanner: {
    borderRadius: rf(20),
    padding: wp(4),
    ...Theme.shadows.md,
    borderWidth: 1,
    borderColor: 'rgba(217, 119, 6, 0.2)',
  },
  callBannerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: hp(2),
  },
  callBannerIconContainer: {
    width: wp(14),
    height: wp(14),
    borderRadius: wp(7),
    backgroundColor: '#fef3c7',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: wp(3),
    borderWidth: 2,
    borderColor: '#fde68a',
  },
  callBannerTextContainer: {
    flex: 1,
  },
  callBannerTitle: {
    fontSize: rf(16),
    fontWeight: '700',
    color: '#92400e',
    marginBottom: hp(0.3),
  },
  callBannerSubtitle: {
    fontSize: rf(13),
    color: '#a16207',
    fontWeight: '500',
  },
  callButton: {
    width: '100%',
    height: hp(6),
    borderRadius: rf(14),
    overflow: 'hidden',
    ...Theme.shadows.sm,
  },
  callButtonGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: wp(2),
    paddingHorizontal: wp(4),
  },
  callButtonText: {
    fontSize: rf(16),
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  call1962Button: {
    width: '80%',
    height: hp(7),
    borderRadius: rf(18),
    overflow: 'hidden',
    marginTop: hp(2),
    marginBottom: hp(1.5),
    ...Theme.shadows.lg,
  },
  call1962ButtonGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: wp(2.5),
    paddingHorizontal: wp(6),
  },
  call1962ButtonText: {
    fontSize: rf(18),
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
});

