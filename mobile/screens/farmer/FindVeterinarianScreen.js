import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../../constants/Theme';
import { useNavigation } from '@react-navigation/native';
import { wp, hp, rf } from '../../utils/responsive';
import * as Location from 'expo-location';

export default function FindVeterinarianScreen() {
  const navigation = useNavigation();
  const [loading, setLoading] = useState(false);
  const [mapLoading, setMapLoading] = useState(true);
  const [region, setRegion] = useState({
    latitude: 20.5937, // Default to India center
    longitude: 78.9629,
    latitudeDelta: 0.05,
    longitudeDelta: 0.05,
  });
  const [userLocation, setUserLocation] = useState(null);

  useEffect(() => {
    loadUserLocation();
  }, []);

  const loadUserLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        const { latitude, longitude } = location.coords;
        setUserLocation({ latitude, longitude });
        setRegion({
          latitude,
          longitude,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        });
      }
    } catch (error) {
      console.error('Error loading location:', error);
    } finally {
      setMapLoading(false);
    }
  };

  const handleFindVeterinarian = async () => {
    try {
      setLoading(true);
      
      // Request location permission
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Location Permission',
          'Location permission is required to find nearby veterinarians. Please enable it in settings.'
        );
        setLoading(false);
        return;
      }

      // Get current location
      const location = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = location.coords;

      // Navigate to Nearby Vets screen with location
      navigation.navigate('NearbyVets', {
        latitude,
        longitude,
      });
    } catch (error) {
      console.error('Error getting location:', error);
      Alert.alert('Error', 'Failed to get your location. Please try again.');
    } finally {
      setLoading(false);
    }
  };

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
            <Text style={styles.headerTitle}>Find Veterinarian</Text>
          </View>
          <TouchableOpacity style={styles.headerButton}>
            <View style={styles.headerIconContainer}>
              <Ionicons name="help-circle-outline" size={rf(24)} color="#FFFFFF" />
            </View>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* Map Container */}
      <View style={styles.mapWrapper}>
        {mapLoading ? (
          <View style={styles.mapLoadingContainer}>
            <ActivityIndicator size="large" color="#13ecc8" />
            <Text style={styles.mapLoadingText}>Loading map...</Text>
          </View>
        ) : (
          <MapView
            provider={PROVIDER_GOOGLE}
            style={styles.map}
            region={region}
            showsUserLocation={true}
            showsMyLocationButton={false}
            mapType="standard"
            customMapStyle={mapStyle}
          >
            {userLocation && (
              <Marker
                coordinate={userLocation}
                title="Your Location"
                description="You are here"
              >
                <View style={styles.userMarkerContainer}>
                  <View style={styles.userMarker}>
                    <Ionicons name="location" size={rf(24)} color="#FFFFFF" />
                  </View>
                  <View style={styles.userMarkerPulse} />
                </View>
              </Marker>
            )}
          </MapView>
        )}
      </View>

      {/* Bottom Content */}
      <LinearGradient
        colors={['#FFFFFF', '#F8F9FA']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={styles.bottomContent}
      >
        <View style={styles.infoCard}>
          <View style={styles.infoIconContainer}>
            <Ionicons name="location" size={rf(28)} color="#16a34a" />
          </View>
          <View style={styles.infoTextContainer}>
            <Text style={styles.infoTitle}>Find Nearby Veterinarians</Text>
            <Text style={styles.infoSubtitle}>
              Discover qualified veterinarians within 25km of your location
            </Text>
          </View>
        </View>

        {/* Stats Cards */}
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Ionicons name="time-outline" size={rf(20)} color="#2563eb" />
            <Text style={styles.statValue}>24/7</Text>
            <Text style={styles.statLabel}>Available</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="people-outline" size={rf(20)} color="#9333ea" />
            <Text style={styles.statValue}>25km</Text>
            <Text style={styles.statLabel}>Radius</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="shield-checkmark-outline" size={rf(20)} color="#16a34a" />
            <Text style={styles.statValue}>Verified</Text>
            <Text style={styles.statLabel}>Vets</Text>
          </View>
        </View>

        {/* Find Veterinarian Button */}
        <TouchableOpacity
          style={styles.findButton}
          onPress={handleFindVeterinarian}
          disabled={loading}
          activeOpacity={0.85}
        >
          <LinearGradient
            colors={['#16a34a', '#15803d']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.findButtonGradient}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="search" size={rf(22)} color="#FFFFFF" />
                <Text style={styles.findButtonText}>Find Veterinarians</Text>
                <Ionicons name="arrow-forward" size={rf(20)} color="#FFFFFF" />
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </LinearGradient>
    </View>
  );
}

// Custom map style for modern look
const mapStyle = [
  {
    elementType: 'geometry',
    stylers: [{ color: '#f5f5f5' }],
  },
  {
    elementType: 'labels.icon',
    stylers: [{ visibility: 'off' }],
  },
  {
    elementType: 'labels.text.fill',
    stylers: [{ color: '#616161' }],
  },
  {
    elementType: 'labels.text.stroke',
    stylers: [{ color: '#f5f5f5' }],
  },
  {
    featureType: 'administrative.land_parcel',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#bdbdbd' }],
  },
  {
    featureType: 'poi',
    elementType: 'geometry',
    stylers: [{ color: '#eeeeee' }],
  },
  {
    featureType: 'poi',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#757575' }],
  },
  {
    featureType: 'poi.park',
    elementType: 'geometry',
    stylers: [{ color: '#e5e5e5' }],
  },
  {
    featureType: 'poi.park',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#9e9e9e' }],
  },
  {
    featureType: 'road',
    elementType: 'geometry',
    stylers: [{ color: '#ffffff' }],
  },
  {
    featureType: 'road.arterial',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#757575' }],
  },
  {
    featureType: 'road.highway',
    elementType: 'geometry',
    stylers: [{ color: '#dadada' }],
  },
  {
    featureType: 'road.highway.controlled_access',
    elementType: 'geometry',
    stylers: [{ color: '#e5e5e5' }],
  },
  {
    featureType: 'road.local',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#9e9e9e' }],
  },
  {
    featureType: 'transit.line',
    elementType: 'geometry',
    stylers: [{ color: '#e5e5e5' }],
  },
  {
    featureType: 'transit.station',
    elementType: 'geometry',
    stylers: [{ color: '#eeeeee' }],
  },
  {
    featureType: 'water',
    elementType: 'geometry',
    stylers: [{ color: '#c9c9c9' }],
  },
  {
    featureType: 'water',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#9e9e9e' }],
  },
];

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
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
  headerTitle: {
    fontSize: rf(22),
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  mapWrapper: {
    flex: 1,
    backgroundColor: '#E5E7EB',
  },
  map: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  mapLoadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    gap: hp(2),
  },
  mapLoadingText: {
    fontSize: rf(15),
    color: '#6B7280',
    fontWeight: '600',
  },
  userMarkerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  userMarker: {
    width: wp(12),
    height: wp(12),
    borderRadius: wp(6),
    backgroundColor: '#16a34a',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    ...Theme.shadows.lg,
  },
  userMarkerPulse: {
    position: 'absolute',
    width: wp(24),
    height: wp(24),
    borderRadius: wp(12),
    backgroundColor: 'rgba(22, 163, 74, 0.2)',
    borderWidth: 2,
    borderColor: 'rgba(22, 163, 74, 0.4)',
  },
  bottomContent: {
    paddingHorizontal: wp(4),
    paddingTop: hp(3),
    paddingBottom: hp(5),
    borderTopLeftRadius: rf(28),
    borderTopRightRadius: rf(28),
    ...Theme.shadows.lg,
    gap: hp(2.5),
  },
  infoCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: rf(20),
    padding: wp(4),
    alignItems: 'center',
    ...Theme.shadows.md,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.05)',
  },
  infoIconContainer: {
    width: wp(14),
    height: wp(14),
    borderRadius: wp(7),
    backgroundColor: '#dcfce7',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: wp(3),
  },
  infoTextContainer: {
    flex: 1,
  },
  infoTitle: {
    fontSize: rf(17),
    fontWeight: '700',
    color: '#11182b',
    marginBottom: hp(0.5),
  },
  infoSubtitle: {
    fontSize: rf(13),
    color: '#6b7280',
    fontWeight: '500',
    lineHeight: rf(18),
  },
  statsContainer: {
    flexDirection: 'row',
    gap: wp(2.5),
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: rf(16),
    padding: wp(3.5),
    alignItems: 'center',
    ...Theme.shadows.sm,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.04)',
  },
  statValue: {
    fontSize: rf(16),
    fontWeight: '700',
    color: '#11182b',
    marginTop: hp(0.5),
    marginBottom: hp(0.3),
  },
  statLabel: {
    fontSize: rf(11),
    color: '#6b7280',
    fontWeight: '500',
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
  findButton: {
    width: '100%',
    height: hp(7),
    borderRadius: rf(18),
    overflow: 'hidden',
    ...Theme.shadows.lg,
    marginTop: hp(1),
  },
  findButtonGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: wp(2.5),
    paddingHorizontal: wp(6),
  },
  findButtonText: {
    fontSize: rf(18),
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
});

