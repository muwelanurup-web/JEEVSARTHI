import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { Theme } from '../../constants/Theme';
import { Card } from '../../components/common/Card';
import { useNavigation } from '@react-navigation/native';
import * as Location from 'expo-location';
import { vetAPI } from '../../config/api';

export default function MapViewScreen() {
  const navigation = useNavigation();
  const [region, setRegion] = useState({
    latitude: 20.5937,
    longitude: 78.9629,
    latitudeDelta: 0.0922,
    longitudeDelta: 0.0421,
  });
  const [vets, setVets] = useState([]);
  const [farmers, setFarmers] = useState([]);
  const [selectedMarker, setSelectedMarker] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadLocation();
    loadNearbyVets();
  }, []);

  const loadLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const location = await Location.getCurrentPositionAsync({});
        setRegion({
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          latitudeDelta: 0.0922,
          longitudeDelta: 0.0421,
        });
      }
    } catch (error) {
      console.error('Error loading location:', error);
    }
  };

  const loadNearbyVets = async () => {
    try {
      const response = await vetAPI.searchNearbyVets(
        region.latitude,
        region.longitude
      );
      if (response.data.success) {
        setVets(response.data.data || []);
      }
    } catch (error) {
      console.error('Error loading vets:', error);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Nearby Vets & Farmers</Text>
        <View style={{ width: 60 }} />
      </View>

      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search location..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholderTextColor={Theme.colors.textLight}
        />
      </View>

      <MapView style={styles.map} region={region} onRegionChangeComplete={setRegion}>
        {/* User Location */}
        <Marker
          coordinate={{
            latitude: region.latitude,
            longitude: region.longitude,
          }}
          title="Your Location"
          pinColor={Theme.colors.primaryGreen}
        />

        {/* Vets */}
        {vets.map((vet) => (
          <Marker
            key={vet._id}
            coordinate={{
              latitude: vet.location?.coordinates[1] || 0,
              longitude: vet.location?.coordinates[0] || 0,
            }}
            title={vet.clinicName || 'Veterinarian'}
            description={vet.name}
            pinColor={Theme.colors.techBlue}
            onPress={() => setSelectedMarker({ type: 'vet', data: vet })}
          />
        ))}

        {/* Farmers would be loaded similarly */}
      </MapView>

      {selectedMarker && (
        <Card style={styles.markerCard}>
          <Text style={styles.markerTitle}>
            {selectedMarker.type === 'vet' ? '👨‍⚕️' : '👨‍🌾'}{' '}
            {selectedMarker.data.name || selectedMarker.data.clinicName}
          </Text>
          {selectedMarker.data.mobile && (
            <Text style={styles.markerDetail}>
              📞 {selectedMarker.data.mobile}
            </Text>
          )}
          {selectedMarker.data.clinicAddress && (
            <Text style={styles.markerDetail}>
              📍 {selectedMarker.data.clinicAddress}
            </Text>
          )}
          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => setSelectedMarker(null)}
          >
            <Text style={styles.closeButtonText}>Close</Text>
          </TouchableOpacity>
        </Card>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.backgroundLight,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Theme.spacing.md,
    backgroundColor: Theme.colors.background,
    ...Theme.shadows.sm,
  },
  backButton: {
    fontSize: Theme.typography.fontSize.md,
    color: Theme.colors.techBlue,
  },
  title: {
    fontSize: Theme.typography.fontSize.xl,
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
  },
  searchContainer: {
    padding: Theme.spacing.md,
    backgroundColor: Theme.colors.background,
  },
  searchInput: {
    backgroundColor: Theme.colors.backgroundLight,
    borderRadius: Theme.borderRadius.md,
    padding: Theme.spacing.md,
    fontSize: Theme.typography.fontSize.md,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  map: {
    flex: 1,
  },
  markerCard: {
    position: 'absolute',
    bottom: 20,
    left: Theme.spacing.md,
    right: Theme.spacing.md,
  },
  markerTitle: {
    fontSize: Theme.typography.fontSize.lg,
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
    marginBottom: Theme.spacing.sm,
  },
  markerDetail: {
    fontSize: Theme.typography.fontSize.sm,
    color: Theme.colors.textSecondary,
    marginBottom: Theme.spacing.xs,
  },
  closeButton: {
    backgroundColor: Theme.colors.techBlue,
    padding: Theme.spacing.sm,
    borderRadius: Theme.borderRadius.md,
    alignItems: 'center',
    marginTop: Theme.spacing.sm,
  },
  closeButtonText: {
    color: '#FFFFFF',
    fontSize: Theme.typography.fontSize.sm,
    fontWeight: '600',
  },
});

