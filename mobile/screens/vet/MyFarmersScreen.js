import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Image,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../../constants/Theme';
import { useNavigation } from '@react-navigation/native';
import { vetAPI, getApiBaseUrl } from '../../config/api';
import { wp, hp, rf } from '../../utils/responsive';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function MyFarmersScreen() {
  const navigation = useNavigation();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [farmers, setFarmers] = useState([]);

  useEffect(() => {
    loadFarmers();
  }, []);

  const loadFarmers = async () => {
    try {
      setLoading(true);
      const response = await vetAPI.getJoinedFarmers();
      if (response.data.success) {
        setFarmers(response.data.data || []);
      } else {
        Alert.alert('Error', response.data.message || 'Failed to load farmers');
        setFarmers([]);
      }
    } catch (error) {
      console.error('Error loading farmers:', error);
      Alert.alert('Error', 'Failed to load farmers. Please try again.');
      setFarmers([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadFarmers();
  };

  const getProfilePhotoUri = (profilePhoto) => {
    if (!profilePhoto) return null;
    if (profilePhoto.startsWith('http://') || profilePhoto.startsWith('https://')) {
      return profilePhoto;
    }
    const baseUrl = getApiBaseUrl();
    return `${baseUrl}${profilePhoto.startsWith('/') ? profilePhoto : `/${profilePhoto}`}`;
  };

  const formatPhone = (phone) => {
    if (!phone) return 'N/A';
    const phoneStr = typeof phone === 'object' && phone.phone ? phone.phone : String(phone);
    if (phoneStr.length === 10) {
      return `${phoneStr.slice(0, 5)} ${phoneStr.slice(5)}`;
    }
    return phoneStr;
  };

  const formatDate = (date) => {
    if (!date) return 'N/A';
    const d = new Date(date);
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  if (loading && !refreshing) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <ActivityIndicator size="large" color={Theme.colors.primaryGreen} />
        <Text style={styles.loadingText}>Loading farmers...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient
        colors={['#2E7D32', '#1976D2']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <SafeAreaView edges={['top']}>
          <View style={styles.headerContent}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation.goBack()}
              activeOpacity={0.7}
            >
              <Ionicons name="arrow-back" size={rf(24)} color="#FFFFFF" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>My Farmers</Text>
            <View style={styles.headerRight} />
          </View>
        </SafeAreaView>
      </LinearGradient>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Theme.colors.primaryGreen]} />
        }
      >
        {farmers.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="people-outline" size={rf(80)} color={Theme.colors.textSecondary} />
            <Text style={styles.emptyTitle}>No Farmers Yet</Text>
            <Text style={styles.emptyText}>
              Farmers will appear here once they book a consultation that you accept or when you prescribe medicine to them.
            </Text>
          </View>
        ) : (
          <>
            <View style={styles.statsContainer}>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>{farmers.length}</Text>
                <Text style={styles.statLabel}>Total Farmers</Text>
              </View>
            </View>

            {farmers.map((farmer, index) => (
              <View key={farmer._id || index} style={styles.farmerCard}>
                <View style={styles.farmerHeader}>
                  <View style={styles.farmerPhotoContainer}>
                    {getProfilePhotoUri(farmer.profilePhoto) ? (
                      <Image
                        source={{ uri: getProfilePhotoUri(farmer.profilePhoto) }}
                        style={styles.farmerPhoto}
                        defaultSource={require('../../assets/icon.png')}
                      />
                    ) : (
                      <View style={styles.farmerPhotoPlaceholder}>
                        <Ionicons name="person" size={rf(30)} color={Theme.colors.textSecondary} />
                      </View>
                    )}
                  </View>
                  <View style={styles.farmerInfo}>
                    <Text style={styles.farmerName}>{farmer.name || 'Unknown Farmer'}</Text>
                    <View style={styles.farmerDetails}>
                      <Ionicons name="call-outline" size={rf(16)} color={Theme.colors.textSecondary} />
                      <Text style={styles.farmerDetailText}>{formatPhone(farmer.phone)}</Text>
                    </View>
                    {farmer.email && (
                      <View style={styles.farmerDetails}>
                        <Ionicons name="mail-outline" size={rf(16)} color={Theme.colors.textSecondary} />
                        <Text style={styles.farmerDetailText}>{farmer.email}</Text>
                      </View>
                    )}
                  </View>
                </View>

                <View style={styles.divider} />

                <View style={styles.farmerMeta}>
                  <View style={styles.metaItem}>
                    <Ionicons
                      name={farmer.joinedVia === 'consultation' ? 'medical-outline' : 'receipt-outline'}
                      size={rf(16)}
                      color={farmer.joinedVia === 'consultation' ? '#2563eb' : '#16a34a'}
                    />
                    <Text style={styles.metaText}>
                      Joined via {farmer.joinedVia === 'consultation' ? 'Consultation' : 'Prescription'}
                    </Text>
                  </View>
                  <View style={styles.metaItem}>
                    <Ionicons name="calendar-outline" size={rf(16)} color={Theme.colors.textSecondary} />
                    <Text style={styles.metaText}>{formatDate(farmer.joinedAt)}</Text>
                  </View>
                </View>
              </View>
            ))}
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
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: Theme.spacing.md,
    fontSize: rf(Theme.typography.fontSize.md),
    color: Theme.colors.textSecondary,
  },
  header: {
    paddingBottom: hp(2),
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: wp(4),
    paddingTop: hp(1),
  },
  backButton: {
    padding: wp(2),
  },
  headerTitle: {
    fontSize: rf(Theme.typography.fontSize.xl),
    fontWeight: 'bold',
    color: '#FFFFFF',
    flex: 1,
    textAlign: 'center',
    marginRight: wp(10),
  },
  headerRight: {
    width: wp(10),
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: wp(4),
    paddingTop: hp(2),
    paddingBottom: hp(4),
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: hp(10),
    paddingHorizontal: wp(8),
  },
  emptyTitle: {
    fontSize: rf(Theme.typography.fontSize.xl),
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
    marginTop: hp(3),
    marginBottom: hp(1),
  },
  emptyText: {
    fontSize: rf(Theme.typography.fontSize.md),
    color: Theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: rf(22),
  },
  statsContainer: {
    marginBottom: hp(2),
  },
  statCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: rf(16),
    padding: wp(5),
    alignItems: 'center',
    ...Theme.shadows.md,
  },
  statValue: {
    fontSize: rf(36),
    fontWeight: 'bold',
    color: Theme.colors.primaryGreen,
    marginBottom: hp(0.5),
  },
  statLabel: {
    fontSize: rf(Theme.typography.fontSize.md),
    color: Theme.colors.textSecondary,
    fontWeight: '500',
  },
  farmerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: rf(16),
    padding: wp(4),
    marginBottom: hp(2),
    ...Theme.shadows.md,
  },
  farmerHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  farmerPhotoContainer: {
    marginRight: wp(4),
  },
  farmerPhoto: {
    width: wp(16),
    height: wp(16),
    borderRadius: rf(30),
    backgroundColor: Theme.colors.backgroundLight,
  },
  farmerPhotoPlaceholder: {
    width: wp(16),
    height: wp(16),
    borderRadius: rf(30),
    backgroundColor: Theme.colors.backgroundLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  farmerInfo: {
    flex: 1,
  },
  farmerName: {
    fontSize: rf(Theme.typography.fontSize.lg),
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
    marginBottom: hp(1),
  },
  farmerDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: hp(0.5),
  },
  farmerDetailText: {
    fontSize: rf(Theme.typography.fontSize.sm),
    color: Theme.colors.textSecondary,
    marginLeft: wp(2),
  },
  divider: {
    height: 1,
    backgroundColor: Theme.colors.border,
    marginVertical: hp(1.5),
  },
  farmerMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  metaText: {
    fontSize: rf(Theme.typography.fontSize.sm),
    color: Theme.colors.textSecondary,
    marginLeft: wp(2),
  },
});

