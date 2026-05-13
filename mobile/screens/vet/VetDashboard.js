import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Image,
  Dimensions,
  Alert,
  Switch,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { Theme } from '../../constants/Theme';
import { useNavigation } from '@react-navigation/native';
import { consultationAPI, treatmentAPI, vetAPI, getApiBaseUrl, newsAPI, authAPI } from '../../config/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { wp, hp, rf } from '../../utils/responsive';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Location from 'expo-location';

const { width } = Dimensions.get('window');

export default function VetDashboard() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const { on: socketOn, isConnected } = useSocket();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [profile, setProfile] = useState(null);
  const [profilePhoto, setProfilePhoto] = useState(null);
  const [location, setLocation] = useState('Indore');
  const [isAvailable, setIsAvailable] = useState(false);
  const [togglingAvailability, setTogglingAvailability] = useState(false);
  const [announcements, setAnnouncements] = useState([]); // Store full announcement objects
  const [dashboardData, setDashboardData] = useState({
    activePrescriptions: 0,
    incomingConsultations: 0,
    completedCases: 0,
    onlineFarmers: 0,
    recentActivities: [],
    consultationRequests: [],
    alerts: [],
  });
  
  // Ref for announcements ScrollView auto-scroll
  const announcementScrollViewRef = useRef(null);
  const announcementScrollPosition = useRef(0);

  useEffect(() => {
    loadDashboard();
  }, []);

  // Listen for real-time consultation requests via socket
  useEffect(() => {
    if (!isConnected) return;

    const cleanup = socketOn('consultation-request', (consultationData) => {
      // Update dashboard with new consultation request
      setDashboardData((prev) => ({
        ...prev,
        incomingConsultations: prev.incomingConsultations + 1,
        consultationRequests: [consultationData, ...prev.consultationRequests].slice(0, 10), // Keep latest 10
      }));

      // Show notification or alert
      Alert.alert(
        'New Consultation Request',
        `You have a new consultation request from ${consultationData.farmerName || 'a farmer'}`,
        [
          { text: 'View', onPress: () => navigation.navigate('ConsultationRequests') },
          { text: 'OK' },
        ]
      );
    });

    return cleanup;
  }, [isConnected, socketOn, navigation]);
  
  // Auto-scroll announcements - continuous left to right scroll
  useEffect(() => {
    let scrollInterval;
    let isScrolling = true;
    
    const startAutoScroll = setTimeout(() => {
      scrollInterval = setInterval(() => {
        if (announcementScrollViewRef.current && isScrolling) {
          announcementScrollPosition.current += 0.6; // Smooth continuous scroll speed
          
          if (announcements.length === 0) return;
          const singleAnnouncementWidth = width * 2.5;
          const oneSetWidth = announcements.length * singleAnnouncementWidth;
          
          if (announcementScrollPosition.current >= oneSetWidth) {
            announcementScrollPosition.current = announcementScrollPosition.current - oneSetWidth;
          }
          
          announcementScrollViewRef.current.scrollTo({
            x: announcementScrollPosition.current,
            animated: false,
          });
        }
      }, 20);
    }, 400);

    return () => {
      isScrolling = false;
      clearTimeout(startAutoScroll);
      if (scrollInterval) {
        clearInterval(scrollInterval);
      }
    };
  }, [announcements]);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      
      // OPTIMIZED: Load all data in parallel using Promise.allSettled for better performance
      const [
        profileResponse,
        userResponse,
        dashboardResponse,
        announcementsResponse
      ] = await Promise.allSettled([
        vetAPI.getProfile().catch(() => ({ data: { success: false } })),
        authAPI.getMe().catch(() => ({ data: { success: false } })),
        vetAPI.getDashboard().catch(() => ({ data: { success: false } })),
        newsAPI.getAnnouncements().catch(() => ({ data: { success: false, data: [] } }))
      ]);
      
      // Process profile data (for photo and location)
      if (profileResponse.status === 'fulfilled' && profileResponse.value.data.success) {
        const profileData = profileResponse.value.data.data;
        setProfile(profileData);
        
        // Set profile photo
        const photoField = profileData.profilePhotoUrl || profileData.profilePhoto;
        if (photoField) {
          let photoUrl;
          if (photoField.startsWith('http://') || photoField.startsWith('https://')) {
            photoUrl = photoField;
          } else {
            // Remove /api from base URL for static files
            const baseUrl = getApiBaseUrl().replace('/api', '');
            // Ensure path starts with / if not already
            const photoPath = photoField.startsWith('/') 
              ? photoField 
              : `/${photoField}`;
            photoUrl = `${baseUrl}${photoPath}`;
          }
          setProfilePhoto(photoUrl);
        } else {
          setProfilePhoto(null);
        }
        
        // Set location (city/district)
        if (profileData.clinicAddress && typeof profileData.clinicAddress === 'string') {
          // Try to extract city from address
          const addressParts = profileData.clinicAddress.split(',');
          const city = addressParts[addressParts.length - 1]?.trim() || 
                      profileData.district || 
                      profileData.city || 
                      'Indore';
          setLocation(city);
        } else if (profileData.district) {
          setLocation(profileData.district);
        } else if (profileData.city) {
          setLocation(profileData.city);
        } else if (profileData.state) {
          setLocation(profileData.state);
        }
      }
      
      // Get user's availability status from User model
      if (userResponse.status === 'fulfilled' && userResponse.value.data.success && userResponse.value.data.data) {
        const userData = userResponse.value.data.data;
        setIsAvailable(userData.isAvailable !== false);
      } else if (user && user.isAvailable !== undefined) {
        setIsAvailable(user.isAvailable !== false);
      }

      // Load dashboard data from backend
      if (dashboardResponse.status === 'fulfilled' && dashboardResponse.value.data.success) {
        const data = dashboardResponse.value.data.data;
        setDashboardData({
          activePrescriptions: data.activePrescriptions || 0,
          incomingConsultations: data.incomingConsultations || 0,
          completedCases: data.completedCases || 0,
          onlineFarmers: data.onlineFarmers || 0,
          recentActivities: data.recentActivities || [],
          consultationRequests: data.consultationRequests || [],
          alerts: data.alerts || [],
        });
      } else {
        // Dashboard API failed, use fallback
        try {
          // Get all consultations for the vet
          const consultationsResponse = await consultationAPI.getVetConsultations();
          let consultations = [];
          let pendingRequests = [];
          
          if (consultationsResponse.data.success) {
            consultations = consultationsResponse.data.data || [];
          }

          // Try to get pending consultations near vet (if location available)
          try {
            const profileResponse = await vetAPI.getProfile();
            if (profileResponse.data.success && profileResponse.data.data.location) {
              const coords = profileResponse.data.data.location.coordinates;
              if (coords && coords.length === 2) {
                const vetLat = coords[1];
                const vetLng = coords[0];
                const pendingResponse = await consultationAPI.getPendingConsultationsNearVet(vetLat, vetLng);
                if (pendingResponse.data.success) {
                  pendingRequests = pendingResponse.data.data || [];
                }
              }
            }
          } catch (pendingError) {
            // If location-based fetch fails, use filtered consultations
            pendingRequests = consultations.filter((c) => c.status === 'pending');
          }

          // If no pending requests from location API, use filtered consultations
          if (pendingRequests.length === 0) {
            pendingRequests = consultations.filter((c) => c.status === 'pending');
          }

          const completed = consultations.filter((c) => c.status === 'completed');
          const active = consultations.filter((c) => c.status === 'active');

          // Get recent activities (last 4 consultations) - all statuses, sorted by date
          const recent = consultations
            .sort((a, b) => new Date(b.createdAt || b.updatedAt || 0) - new Date(a.createdAt || a.updatedAt || 0))
            .slice(0, 4)
            .map(consultation => {
              // Priority: consultation images > animal photo > farmer photo
              const consultationImages = consultation.images || [];
              const consultationImage = consultationImages.length > 0 ? consultationImages[0] : null;
              
              return {
                ...consultation,
                farmerName: consultation.farmerId?.name || consultation.farmerName || 'Farmer',
                farmerPhoto: consultation.farmerId?.profilePhoto || consultation.farmerId?.avatar || consultation.farmerPhoto,
                animalName: consultation.animalId?.animalName || consultation.animalName,
                animalPhoto: consultation.animalId?.photo || consultation.animalId?.animalPhoto,
                consultationImage: consultationImage, // First image from consultation
              };
            });

          // Get incoming consultation requests (pending) with populated farmer data
          const requestsWithFarmerData = pendingRequests
            .slice(0, 2)
            .map(request => ({
              ...request,
              farmerName: request.farmerId?.name || request.farmerName || 'Farmer',
              farmerPhoto: request.farmerId?.profilePhoto || request.farmerId?.avatar || request.farmerPhoto,
              animalName: request.animalId?.animalName || request.animalName,
              symptoms: request.symptom || request.symptoms || request.description || 'Consultation',
              distance: request.distance, // Distance from vet
              distanceKm: request.distanceKm || (request.distance ? (request.distance / 1000).toFixed(1) : null), // Distance in km
              images: request.images || [], // Consultation images
            }));

          // Get online/active farmers count (fallback)
          let onlineFarmersCount = 0;
          try {
            // Try to get from a separate API if available, or use default
            // For now, we'll keep it as 0 in fallback since we don't have a direct API
            // The main dashboard API should provide this
          } catch (e) {
            // Silently handle
          }
          
          setDashboardData((prev) => ({
            ...prev,
            activePrescriptions: active.length,
            incomingConsultations: pendingRequests.length, // Real count from backend
            completedCases: completed.length,
            onlineFarmers: onlineFarmersCount, // Will be 0 in fallback, but main API should provide
            consultationRequests: requestsWithFarmerData, // Real pending requests
            recentActivities: recent, // Real recent activities with images
          }));
        } catch (consultationError) {
          // Silently handle consultation error - keep default values
          // Don't log expected errors
        }
      }
      
      // Process announcements (from parallel promise)
      if (announcementsResponse.status === 'fulfilled' && announcementsResponse.value?.data?.success) {
        const announcementsData = announcementsResponse.value.data.data || [];
        setAnnouncements(announcementsData);
      } else {
        setAnnouncements([]);
      }
    } catch (error) {
      // Silently handle any unexpected errors
      // Dashboard will show with default/fallback data
      // Still try to load announcements even if dashboard fails
      try {
        const announcementsResponse = await newsAPI.getAnnouncements();
        if (announcementsResponse.data.success) {
          const announcementsData = announcementsResponse.data.data || [];
          setAnnouncements(announcementsData);
        } else {
          setAnnouncements([]);
        }
      } catch (announcementsError) {
        setAnnouncements([]);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadDashboard();
  };

  const handleToggleAvailability = async (value) => {
    try {
      setTogglingAvailability(true);
      
      if (value) {
        // Turning ON - need location
        try {
          // Request location permission
          const { status } = await Location.requestForegroundPermissionsAsync();
          if (status !== 'granted') {
            Alert.alert(
              'Location Permission Required',
              'Location permission is required to make you available for consultations. Please enable it in settings.',
              [{ text: 'OK' }]
            );
            setTogglingAvailability(false);
            return;
          }

          // Get current location
          const location = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });
          
          const { latitude, longitude } = location.coords;

          // Update availability with location
          const response = await vetAPI.toggleAvailability(true, latitude, longitude);
          
          if (response.data.success) {
            setIsAvailable(true);
            Alert.alert('Success', 'You are now available for consultations within 25km radius');
            // Refresh dashboard to update data
            loadDashboard();
          } else {
            Alert.alert('Error', response.data.message || 'Failed to update availability');
          }
        } catch (locationError) {
          console.error('Location error:', locationError);
          Alert.alert(
            'Location Error',
            'Failed to get your location. Please ensure location services are enabled.',
            [{ text: 'OK' }]
          );
        }
      } else {
        // Turning OFF - no location needed
        const response = await vetAPI.toggleAvailability(false);
        
        if (response.data.success) {
          setIsAvailable(false);
          Alert.alert('Status Updated', 'You are now offline and will not receive consultation requests');
          // Refresh dashboard
          loadDashboard();
        } else {
          Alert.alert('Error', response.data.message || 'Failed to update availability');
        }
      }
    } catch (error) {
      console.error('Toggle availability error:', error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to update availability status');
    } finally {
      setTogglingAvailability(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
    });
  };

  const metricCards = [
    {
      id: 'active',
      value: dashboardData.activePrescriptions,
      label: 'Active Prescriptions',
      icon: { family: MaterialIcons, name: 'receipt-long' },
      colors: { 
        cardBg: '#dcfce7', 
        iconBg: '#16a34a', 
        iconColor: '#fff' 
      },
    },
    {
      id: 'incoming',
      value: dashboardData.incomingConsultations,
      label: 'Incoming Consults',
      icon: { family: Ionicons, name: 'add-circle' },
      colors: { 
        cardBg: '#dbeafe', 
        iconBg: '#2563eb', 
        iconColor: '#fff' 
      },
    },
    {
      id: 'completed',
      value: dashboardData.completedCases,
      label: 'Completed Cases',
      icon: { family: Ionicons, name: 'checkmark-circle' },
      colors: { 
        cardBg: '#f3e8ff', 
        iconBg: '#9333ea', 
        iconColor: '#fff' 
      },
    },
    {
      id: 'farmers',
      value: `${dashboardData.onlineFarmers}+`,
      label: 'My Farmers',
      icon: { family: Ionicons, name: 'people' },
      colors: { 
        cardBg: '#fef3c7', 
        iconBg: '#eab308', 
        iconColor: '#fff' 
      },
    },
  ];

  if (loading) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <ActivityIndicator size="large" color="#16a34a" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Gradient Header */}
      <LinearGradient
        colors={['#2E7D32', '#1976D2']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <View style={styles.headerTop}>
          <View style={styles.headerLeft}>
            <View style={styles.logoContainer}>
              <Ionicons name="leaf" size={rf(24)} color="#FFFFFF" />
            </View>
            <Text style={styles.headerTitle}>JEEVSARTHI</Text>
          </View>
          <View style={styles.headerIcons}>
            <TouchableOpacity
              style={styles.iconButton}
              onPress={() => navigation.navigate('VetAlerts')}
            >
              <Ionicons name="notifications-outline" size={rf(22)} color="#FFFFFF" />
              {dashboardData.alerts?.length > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>
                    {dashboardData.alerts.length > 9 ? '9+' : dashboardData.alerts.length}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.iconButton}
              onPress={() => navigation.navigate('NewsList')}
            >
              <Ionicons name="newspaper-outline" size={rf(22)} color="#FFFFFF" />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.iconButton}
              onPress={() => navigation.navigate('VetProfile')}
            >
              {profilePhoto || user?.avatar ? (
                <Image 
                  source={{ uri: profilePhoto || user.avatar }} 
                  style={styles.avatar}
                  cache="force-cache"
                  defaultSource={require('../../assets/icon.png')}
                  resizeMode="cover"
                />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Ionicons name="person" size={rf(20)} color="#FFFFFF" />
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>
        <Text style={styles.welcomeText}>
          Hello, Dr. {profile?.name?.split(' ')[0] || user?.name?.split(' ')[0] || 'Vet'}! 👋
        </Text>
      </LinearGradient>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#16a34a']} />
        }
      >
        {/* Availability Toggle Card */}
        <View style={styles.availabilityCard}>
          <View style={styles.availabilityContent}>
            <View style={styles.availabilityLeft}>
              <View style={[styles.availabilityIcon, { backgroundColor: isAvailable ? '#dcfce7' : '#fee2e2' }]}>
                <Ionicons 
                  name={isAvailable ? 'radio-button-on' : 'radio-button-off'} 
                  size={rf(24)} 
                  color={isAvailable ? '#16a34a' : '#ef4444'} 
                />
              </View>
              <View style={styles.availabilityTextContainer}>
                <Text style={styles.availabilityTitle}>
                  {isAvailable ? 'Available for Consultations' : 'Currently Offline'}
                </Text>
                <Text style={styles.availabilitySubtitle}>
                  {isAvailable 
                    ? 'You will receive consultation requests within 25km radius' 
                    : 'Turn on to receive consultation requests from nearby farmers'}
                </Text>
              </View>
            </View>
            <Switch
              value={isAvailable}
              onValueChange={handleToggleAvailability}
              disabled={togglingAvailability}
              trackColor={{ false: '#d1d5db', true: '#86efac' }}
              thumbColor={isAvailable ? '#16a34a' : '#f3f4f6'}
              ios_backgroundColor="#d1d5db"
            />
          </View>
          {togglingAvailability && (
            <View style={styles.availabilityLoading}>
              <ActivityIndicator size="small" color="#16a34a" />
              <Text style={styles.availabilityLoadingText}>Updating status...</Text>
            </View>
          )}
        </View>

        {/* Announcements Banner */}
        <LinearGradient
          colors={['#2E7D32', '#1976D2']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.announcementBanner}
        >
          <View style={styles.announcementIconContainer}>
            <Ionicons name="megaphone" size={rf(18)} color="#FFFFFF" />
          </View>
          <ScrollView
            ref={announcementScrollViewRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.announcementContent}
            bounces={false}
            scrollEnabled={false}
          >
            {/* Duplicate announcements for seamless infinite scroll */}
            {announcements.length > 0 ? (
              [...announcements, ...announcements].map((announcement, index) => (
                <TouchableOpacity
                  key={`${announcement._id || 'announcement'}-${index}`}
                  style={styles.announcementItem}
                  activeOpacity={0.8}
                  onPress={() => {
                    navigation.navigate('NewsDetail', {
                      newsId: announcement._id,
                      newsItem: announcement
                    });
                  }}
                >
                  <Text style={styles.announcementText}>{announcement.title || announcement.message || announcement}</Text>
                  <Text style={styles.announcementSeparator}> • </Text>
                </TouchableOpacity>
              ))
            ) : (
              <TouchableOpacity
                style={styles.announcementItem}
                activeOpacity={0.8}
                onPress={() => navigation.navigate('NewsList')}
              >
                <Text style={styles.announcementText}>No announcements available</Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        </LinearGradient>

        {/* Summary Metrics Card */}
        <View style={styles.metricsCard}>
          <View style={styles.metricsGrid}>
            {metricCards.map((card) => {
              const IconComponent = card.icon.family;
              
              const handlePress = () => {
                if (card.id === 'active') {
                  navigation.navigate('PrescriptionHistory', { filter: 'active' });
                } else if (card.id === 'incoming') {
                  navigation.navigate('ConsultationRequests');
                } else if (card.id === 'completed') {
                  navigation.navigate('CompletedCases');
                } else if (card.id === 'farmers') {
                  navigation.navigate('MyFarmers');
                }
              };

              return (
                <TouchableOpacity
                  key={card.id}
                  style={[
                    styles.metricItem,
                    { backgroundColor: card.colors.cardBg }
                  ]}
                  onPress={handlePress}
                  activeOpacity={0.7}
                >
                  <View style={[styles.metricIcon, { backgroundColor: card.colors.iconBg }]}>
                    <IconComponent name={card.icon.name} size={22} color={card.colors.iconColor} />
                  </View>
                  <View style={styles.metricContent}>
                    <Text style={styles.metricValue}>{card.value}</Text>
                    <Text style={styles.metricLabel}>{card.label}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* AI Tools Section */}
        <View style={styles.aiToolsSection}>
          <TouchableOpacity
            style={[styles.aiToolButton, { backgroundColor: Theme.colors.techBlue }]}
            onPress={() => navigation.navigate('AIPrescriptionHelper')}
            activeOpacity={0.85}
          >
            <Ionicons name="sparkles" size={22} color="#fff" />
            <Text style={styles.aiToolText}>Prescription Helper</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.aiToolButton, { backgroundColor: Theme.colors.primaryGreen }]}
            onPress={() => navigation.navigate('AIMRLHelper')}
            activeOpacity={0.85}
          >
            <Ionicons name="shield" size={22} color="#fff" />
            <Text style={styles.aiToolText}>MRL Helper</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.aiToolButton, { backgroundColor: '#9333ea' }]}
            onPress={() => navigation.navigate('OrderLabTest')}
            activeOpacity={0.85}
          >
            <Ionicons name="flask" size={22} color="#fff" />
            <Text style={styles.aiToolText}>Order Lab Test</Text>
          </TouchableOpacity>
        </View>

        {/* Scan Animal QR Button */}
        <TouchableOpacity
          style={styles.scanButton}
          onPress={() => navigation.navigate('QRScanner')}
          activeOpacity={0.85}
        >
          <View style={styles.scanButtonContent}>
            <Ionicons name="qr-code" size={26} color="#fff" />
            <Text style={styles.scanButtonText}>Scan Animal QR</Text>
            <Ionicons name="arrow-forward" size={22} color="#fff" />
          </View>
        </TouchableOpacity>

        {/* Recent Activities */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Activities</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.activitiesContainer}
          >
            {dashboardData.recentActivities.length > 0 ? (
              dashboardData.recentActivities.map((activity, index) => {
                // Priority: consultation images > animal photo > farmer photo
                let imageUrl = null;
                
                // First try consultation images
                if (activity.consultationImage) {
                  imageUrl = activity.consultationImage.startsWith('http') 
                    ? activity.consultationImage 
                    : `${getApiBaseUrl().replace('/api', '')}${activity.consultationImage.startsWith('/') ? activity.consultationImage : `/${activity.consultationImage}`}`;
                } 
                // Then try animal photo
                else if (activity.animalPhoto) {
                  imageUrl = activity.animalPhoto.startsWith('http') 
                    ? activity.animalPhoto 
                    : `${getApiBaseUrl().replace('/api', '')}${activity.animalPhoto.startsWith('/') ? activity.animalPhoto : `/${activity.animalPhoto}`}`;
                } 
                // Finally try farmer photo
                else if (activity.farmerPhoto) {
                  imageUrl = activity.farmerPhoto.startsWith('http') 
                    ? activity.farmerPhoto 
                    : `${getApiBaseUrl().replace('/api', '')}${activity.farmerPhoto.startsWith('/') ? activity.farmerPhoto : `/${activity.farmerPhoto}`}`;
                }

                return (
                  <TouchableOpacity
                    key={activity._id || index}
                    style={styles.activityCard}
                    onPress={() => {
                      // Navigate to consultation chat if consultation ID is available
                      if (activity._id) {
                        navigation.navigate('ConsultationChat', { consultationId: activity._id });
                      }
                    }}
                    activeOpacity={0.7}
                  >
                    {imageUrl ? (
                      <Image 
                        source={{ uri: imageUrl }} 
                        style={styles.activityImage}
                      />
                    ) : (
                      <View style={styles.activityImagePlaceholder}>
                        <Ionicons name="image" size={32} color="#9ca3af" />
                      </View>
                    )}
                    <Text style={styles.activityText} numberOfLines={2}>
                      {activity.farmerName || 'Consultation'}
                      {activity.animalName ? ` (${activity.animalName})` : ''}
                    </Text>
                  </TouchableOpacity>
                );
              })
            ) : (
              <>
                <View style={styles.activityCard}>
                  <View style={styles.activityImagePlaceholder}>
                    <Ionicons name="image" size={32} color="#9ca3af" />
                  </View>
                  <Text style={styles.activityText} numberOfLines={2}>
                    Consultation with Rajesh (Cow)
                  </Text>
                </View>
                <View style={styles.activityCard}>
                  <View style={styles.activityImagePlaceholder}>
                    <Ionicons name="image" size={32} color="#9ca3af" />
                  </View>
                  <Text style={styles.activityText} numberOfLines={2}>
                    Prescription for PASHU-1234
                  </Text>
                </View>
                <View style={styles.activityCard}>
                  <View style={styles.activityImagePlaceholder}>
                    <Ionicons name="image" size={32} color="#9ca3af" />
                  </View>
                  <Text style={styles.activityText} numberOfLines={2}>
                    Follow-up for (Buffalo)
                  </Text>
                </View>
              </>
            )}
          </ScrollView>
        </View>

        {/* Incoming Consultation Requests */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Incoming Consultation Requests</Text>
          <View style={styles.requestsContainer}>
            {dashboardData.consultationRequests.length > 0 ? (
              dashboardData.consultationRequests.map((request) => {
                return (
                  <TouchableOpacity
                    key={request._id}
                    style={styles.requestCard}
                    onPress={() => navigation.navigate('ConsultationRequests')}
                    activeOpacity={0.7}
                  >
                    <View style={styles.requestImagePlaceholder}>
                      <Ionicons name="person" size={26} color="#16a34a" />
                    </View>
                    <View style={styles.requestContent}>
                      <Text style={styles.requestName}>
                        {request.farmerName || 'Farmer'}
                      </Text>
                      <Text style={styles.requestDetails}>
                        {request.animalName || 'Animal'}, {request.symptoms || 'Consultation'}
                      </Text>
                      <View style={styles.locationBadge}>
                        <Ionicons name="location" size={12} color="#6b7280" />
                        <Text style={styles.locationBadgeText}>
                          {request.distance ? `${(request.distance / 1000).toFixed(1)} km away` : request.distanceKm ? `${request.distanceKm} km away` : 'Nearby'}
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })
            ) : (
              <>
                <TouchableOpacity
                  style={styles.requestCard}
                  onPress={() => navigation.navigate('ConsultationRequests')}
                  activeOpacity={0.7}
                >
                  <View style={styles.requestImagePlaceholder}>
                    <Ionicons name="person" size={26} color="#16a34a" />
                  </View>
                  <View style={styles.requestContent}>
                    <Text style={styles.requestName}>Rakesh Kumar</Text>
                    <Text style={styles.requestDetails}>Cow, Fever & Low milk</Text>
                    <View style={styles.locationBadge}>
                      <Ionicons name="location" size={12} color="#6b7280" />
                      <Text style={styles.locationBadgeText}>5 km away</Text>
                    </View>
                  </View>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.requestCard}
                  onPress={() => navigation.navigate('ConsultationRequests')}
                  activeOpacity={0.7}
                >
                  <View style={styles.requestImagePlaceholder}>
                    <Ionicons name="person" size={26} color="#16a34a" />
                  </View>
                  <View style={styles.requestContent}>
                    <Text style={styles.requestName}>Priya Sharma</Text>
                    <Text style={styles.requestDetails}>Goat, Skin infection</Text>
                    <View style={styles.locationBadge}>
                      <Ionicons name="location" size={12} color="#6b7280" />
                      <Text style={styles.locationBadgeText}>12 km away</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>

        {/* Vet Insights & Alerts */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Vet Insights & Alerts</Text>
            <TouchableOpacity onPress={() => navigation.navigate('VetAlerts')}>
              <Text style={styles.viewAllText}>View All</Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity
            style={styles.alertCard}
            onPress={() => navigation.navigate('VetAlerts')}
            activeOpacity={0.7}
          >
            <View style={[styles.alertIcon, { backgroundColor: '#dbeafe' }]}>
              <Ionicons name="megaphone" size={26} color="#2563eb" />
            </View>
            <View style={styles.alertContent}>
              <Text style={styles.alertCategory}>Government Policy</Text>
              <Text style={styles.alertTitle}>New FMD Vaccination Drive</Text>
              <Text style={styles.alertSubtitle}>Govt. policy update for your region.</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Bottom padding for tab bar */}
        <View style={{ height: hp(8) }} />
      </ScrollView>

      {/* AI Chatbot Button - Bottom Right (Like WhatsApp Meta AI) */}
      <TouchableOpacity
        style={styles.chatbotFab}
        onPress={() => navigation.navigate('Chatbot')}
        activeOpacity={0.8}
      >
        <View style={styles.chatbotIconContainer}>
          <Text style={styles.chatbotIcon}>🐄</Text>
        </View>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
    width: '100%',
  },
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    paddingTop: hp(7),
    paddingBottom: hp(4),
    paddingHorizontal: wp(4),
    borderBottomLeftRadius: rf(24),
    borderBottomRightRadius: rf(24),
    width: '100%',
    alignSelf: 'stretch',
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: hp(2),
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
  },
  logoContainer: {
    width: wp(10),
    height: wp(10),
    borderRadius: wp(5),
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: rf(22),
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  headerIcons: {
    flexDirection: 'row',
    gap: wp(2.5),
    alignItems: 'center',
  },
  iconButton: {
    width: wp(11),
    height: wp(11),
    borderRadius: wp(5.5),
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -hp(0.5),
    right: -wp(1),
    backgroundColor: '#EF4444',
    borderRadius: rf(10),
    minWidth: wp(5),
    height: wp(5),
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: wp(1.5),
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: rf(10),
    fontWeight: '700',
  },
  avatar: {
    width: wp(11),
    height: wp(11),
    borderRadius: wp(5.5),
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  avatarPlaceholder: {
    width: wp(11),
    height: wp(11),
    borderRadius: wp(5.5),
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  welcomeText: {
    fontSize: rf(16),
    color: 'rgba(255, 255, 255, 0.95)',
    fontWeight: '600',
  },
  announcementBanner: {
    borderRadius: rf(16),
    marginBottom: hp(2),
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: hp(1.2),
    paddingHorizontal: wp(3),
    overflow: 'hidden',
    ...Theme.shadows.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  announcementIconContainer: {
    width: wp(10),
    height: wp(10),
    borderRadius: wp(5),
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: wp(2),
    flexShrink: 0,
  },
  announcementContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: wp(4),
  },
  announcementItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: wp(10),
  },
  announcementText: {
    fontSize: rf(13),
    fontWeight: '600',
    color: '#FFFFFF',
    flexShrink: 0,
    lineHeight: rf(18),
  },
  announcementSeparator: {
    fontSize: rf(16),
    color: '#FFFFFF',
    opacity: 0.8,
    fontWeight: 'bold',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: wp(4),
    paddingTop: 0,
  },
  metricsCard: {
    backgroundColor: '#fff',
    borderRadius: 25,
    padding: wp(4),
    marginTop: hp(-0.5),
    marginBottom: hp(2.5),
    marginHorizontal: wp(1),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 6,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.04)',
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap:wp(2),
  },
  metricItem: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    paddingVertical: hp(2),
    paddingHorizontal: wp(3.5),
    minHeight: hp(8),
  },
  metricIcon: {
    width: wp(11),
    height: wp(11),
    borderRadius: wp(5.5),
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: wp(3),
  },
  metricContent: {
    flex: 1,
  },
  metricValue: {
    fontSize: rf(20),
    fontWeight: '700',
    color: '#11182b',
    marginBottom: hp(0.3),
    letterSpacing: -0.3,
  },
  metricLabel: {
    fontSize: rf(11.5),
    color: '#6b7280',
    fontWeight: '500',
    lineHeight: rf(14),
  },
  scanButton: {
    backgroundColor: '#16a34a',
    borderRadius: 18,
    paddingVertical: hp(2),
    paddingHorizontal: wp(5),
    marginBottom: hp(3.5),
    marginHorizontal: wp(1),
    shadowColor: '#16a34a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  scanButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  scanButtonText: {
    flex: 1,
    color: '#fff',
    fontSize: rf(17),
    fontWeight: '700',
    marginLeft: wp(3.5),
    letterSpacing: 0.3,
  },
  aiToolsSection: {
    flexDirection: 'row',
    gap: wp(2),
    marginBottom: hp(2),
  },
  aiToolButton: {
    flex: 1,
    paddingVertical: hp(1.5),
    borderRadius: rf(12),
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: wp(2),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  aiToolText: {
    fontSize: rf(13),
    fontWeight: '600',
    color: '#fff',
  },
  section: {
    marginBottom: hp(3.5),
    paddingHorizontal: wp(1),
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: hp(2.5),
  },
  sectionTitle: {
    fontSize: rf(19),
    fontWeight: '800',
    color: '#11182b',
    letterSpacing: -0.3,
  },
  viewAllText: {
    fontSize: rf(13),
    color: '#16a34a',
    fontWeight: '700',
  },
  activitiesContainer: {
    paddingRight: wp(4),
    paddingLeft: wp(1),
  },
  activityCard: {
    width: wp(33),
    marginRight: wp(4),
    alignItems: 'center',
  },
  activityImage: {
    width: '100%',
    height: hp(13),
    borderRadius: 14,
    backgroundColor: '#e5e7eb',
    resizeMode: 'cover',
    marginBottom: hp(1.2),
    borderWidth: 1,
    borderColor: '#d1d5db',
  },
  activityImagePlaceholder: {
    width: '100%',
    height: hp(13),
    backgroundColor: '#e5e7eb',
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: hp(1.2),
    borderWidth: 1,
    borderColor: '#d1d5db',
  },
  activityText: {
    fontSize: rf(11.5),
    color: '#6b7280',
    textAlign: 'center',
    fontWeight: '500',
    lineHeight: rf(15),
    paddingHorizontal: wp(1),
  },
  requestsContainer: {
    gap: hp(2),
  },
  requestCard: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: wp(4.5),
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.04)',
  },
  requestImage: {
    width: wp(17),
    height: wp(17),
    borderRadius: wp(8.5),
    backgroundColor: '#dcfce7',
    resizeMode: 'cover',
    marginRight: wp(4),
    borderWidth: 2,
    borderColor: '#bbf7d0',
  },
  requestImagePlaceholder: {
    width: wp(17),
    height: wp(17),
    borderRadius: wp(8.5),
    backgroundColor: '#dcfce7',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: wp(4),
    borderWidth: 2,
    borderColor: '#bbf7d0',
  },
  requestContent: {
    flex: 1,
  },
  requestName: {
    fontSize: rf(17),
    fontWeight: '700',
    color: '#11182b',
    marginBottom: hp(0.5),
    letterSpacing: -0.2,
  },
  requestDetails: {
    fontSize: rf(14),
    color: '#6b7280',
    marginBottom: hp(0.8),
    fontWeight: '500',
    lineHeight: rf(19),
  },
  locationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    alignSelf: 'flex-start',
    paddingHorizontal: wp(2.5),
    paddingVertical: hp(0.5),
    borderRadius: 14,
    gap: wp(1.5),
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  locationBadgeText: {
    fontSize: rf(11),
    color: '#6b7280',
    fontWeight: '600',
  },
  alertCard: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: wp(4.5),
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.04)',
  },
  alertIcon: {
    width: wp(15),
    height: wp(15),
    borderRadius: wp(7.5),
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: wp(4),
  },
  alertContent: {
    flex: 1,
  },
  alertCategory: {
    fontSize: rf(10),
    fontWeight: '700',
    color: '#2563eb',
    marginBottom: hp(0.3),
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  alertTitle: {
    fontSize: rf(17),
    fontWeight: '700',
    color: '#11182b',
    marginBottom: hp(0.5),
    letterSpacing: -0.2,
  },
  alertSubtitle: {
    fontSize: rf(13.5),
    color: '#6b7280',
    fontWeight: '500',
    lineHeight: rf(18),
  },
  chatbotFab: {
    position: 'absolute',
    bottom: hp(12), // Above bottom navigation
    right: wp(4),
    zIndex: 50,
    width: wp(14),
    height: wp(14),
    borderRadius: wp(7),
    backgroundColor: '#1976D2',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  chatbotIconContainer: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  chatbotIcon: {
    fontSize: rf(24),
  },
  availabilityCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: wp(4),
    marginBottom: hp(2.5),
    marginHorizontal: wp(1),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.05)',
  },
  availabilityContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  availabilityLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: wp(3),
  },
  availabilityIcon: {
    width: wp(12),
    height: wp(12),
    borderRadius: wp(6),
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: wp(3),
  },
  availabilityTextContainer: {
    flex: 1,
  },
  availabilityTitle: {
    fontSize: rf(16),
    fontWeight: '700',
    color: '#11182b',
    marginBottom: hp(0.5),
  },
  availabilitySubtitle: {
    fontSize: rf(12),
    color: '#6b7280',
    fontWeight: '500',
    lineHeight: rf(16),
  },
  availabilityLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: hp(1.5),
    paddingTop: hp(1.5),
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  availabilityLoadingText: {
    fontSize: rf(12),
    color: '#6b7280',
    marginLeft: wp(2),
    fontWeight: '500',
  },
});
