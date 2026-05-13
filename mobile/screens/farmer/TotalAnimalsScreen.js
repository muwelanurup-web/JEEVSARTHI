import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Image,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../../constants/Theme';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { useNavigation } from '@react-navigation/native';
import { farmerAPI } from '../../config/api';
import { useLanguage } from '../../context/LanguageContext';
import { wp, hp, rf } from '../../utils/responsive';
import { useAuth } from '../../context/AuthContext';

export default function TotalAnimalsScreen() {
  const navigation = useNavigation();
  const { t } = useLanguage();
  const { user } = useAuth();
  const [animals, setAnimals] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [withdrawalAlerts, setWithdrawalAlerts] = useState({}); // animalId -> withdrawal alert

  useEffect(() => {
    loadAnimals();
  }, []);

  useEffect(() => {
    if (animals.length > 0) {
      loadWithdrawalAlerts();
    }
  }, [animals]);

  const loadAnimals = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await farmerAPI.getAnimals();
      
      if (response.data.success) {
        const animalsData = response.data.data || [];
        setAnimals(animalsData);
      } else {
        throw new Error(response.data.message || 'Failed to load animals');
      }
    } catch (error) {
      // Determine error type and message
      let errorMessage = 'Failed to load animals';
      let isNetworkError = false;
      
      if (!error.response) {
        // Network error
        isNetworkError = true;
        if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
          errorMessage = 'Connection timeout. Please check your internet connection.';
        } else if (error.code === 'ECONNREFUSED' || error.message?.includes('Network Error')) {
          errorMessage = 'Cannot connect to server. Please ensure backend is running.';
        } else {
          errorMessage = 'Network error. Please check your connection.';
        }
      } else {
        // Server error
        errorMessage = error.response?.data?.message || error.message || 'Failed to load animals';
      }
      
      setError({
        message: errorMessage,
        isNetworkError,
      });
      
      // Show error alert
      Alert.alert(
        'Error',
        errorMessage,
        [
          { 
            text: 'Retry', 
            onPress: loadAnimals,
            style: 'default'
          },
          { 
            text: 'OK',
            style: 'cancel'
          }
        ]
      );
    } finally {
      setLoading(false);
    }
  };

  const loadWithdrawalAlerts = async () => {
    try {
      // Load alerts for all animals
      const response = await farmerAPI.getAlerts();
      if (response.data.success) {
        const allAlerts = response.data.data || [];
        
        // Filter alerts with withdrawal end date and group by animalId
        const alertsByAnimal = {};
        allAlerts.forEach(alert => {
          const metadata = alert.metadata || {};
          const withdrawalEndDate = metadata.withdrawalEndDate;
          if (!withdrawalEndDate || !alert.animalId) return;
          
          const animalId = alert.animalId._id || alert.animalId;
          const endDate = new Date(withdrawalEndDate);
          const now = new Date();
          
          // Check if withdrawal period is still active (not expired)
          const isActive = endDate >= now;
          
          if (isActive && (
            alert.type === 'warning' || 
            alert.title?.toLowerCase().includes('withdrawal') ||
            alert.prescriptionId
          )) {
            // Store only the latest alert for each animal
            if (!alertsByAnimal[animalId] || 
                new Date(alert.createdAt) > new Date(alertsByAnimal[animalId].createdAt)) {
              alertsByAnimal[animalId] = alert;
            }
          }
        });
        
        setWithdrawalAlerts(alertsByAnimal);
      }
    } catch (error) {
      console.error('Error loading withdrawal alerts:', error);
    }
  };

  const checkWithdrawalStatus = (animalId) => {
    const alert = withdrawalAlerts[animalId];
    if (!alert) {
      return { hasActiveWithdrawal: false, isExpired: false };
    }
    
    const withdrawalEndDate = alert.metadata?.withdrawalEndDate;
    if (!withdrawalEndDate) {
      return { hasActiveWithdrawal: false, isExpired: false };
    }
    
    const endDate = new Date(withdrawalEndDate);
    const now = new Date();
    const isExpired = endDate < now;
    
    return {
      hasActiveWithdrawal: !isExpired,
      isExpired,
      withdrawalEndDate,
    };
  };

  const handleDelete = async (animalId) => {
    Alert.alert(
      t('animals.deleteAnimal') || 'Delete Animal',
      t('animals.deleteConfirm') || 'Are you sure you want to delete this animal? This action cannot be undone.',
      [
        { text: t('common.cancel') || 'Cancel', style: 'cancel' },
        {
          text: t('common.delete') || 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              
              // Call delete API - we'll use deactivate endpoint
              const response = await farmerAPI.deleteAnimal(animalId);
              
              if (response.data.success) {
                Alert.alert(
                  'Success',
                  'Animal deleted successfully',
                  [{ text: 'OK' }]
                );
                // Reload animals list
                await loadAnimals();
              } else {
                throw new Error(response.data.message || 'Failed to delete animal');
              }
            } catch (error) {
              Alert.alert(
                'Error',
                error.response?.data?.message || error.message || 'Failed to delete animal. Please try again.',
                [{ text: 'OK' }]
              );
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'healthy':
        return '#22C55E';
      case 'warning':
        return '#FBBF24';
      case 'sick':
        return '#EF4444';
      default:
        return Theme.colors.textSecondary;
    }
  };

  const getStatusBgColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'healthy':
        return 'rgba(34, 197, 94, 0.1)';
      case 'warning':
        return 'rgba(251, 191, 36, 0.1)';
      case 'sick':
        return 'rgba(239, 68, 68, 0.1)';
      default:
        return Theme.colors.backgroundLight;
    }
  };

  const filteredAnimals = animals.filter((animal) =>
    animal.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    animal.pashuAadhaarId?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.headerLeft}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={rf(24)} color="#FFFFFF" />
          <View style={styles.logoContainer}>
            <Ionicons name="leaf" size={rf(20)} color="#FFFFFF" />
          </View>
          <Text style={styles.headerTitle}>JEEVSARTHI</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => navigation.navigate('FarmerProfile')}
          activeOpacity={0.7}
        >
          {user?.avatar ? (
            <Image source={{ uri: user.avatar }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Ionicons name="person" size={rf(18)} color="#FFFFFF" />
            </View>
          )}
        </TouchableOpacity>
      </View>

      {loading && animals.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Theme.colors.primaryGreen} />
          <Text style={styles.loadingText}>Loading animals...</Text>
        </View>
      ) : error && error.isNetworkError ? (
        <View style={styles.errorContainer}>
          <Ionicons name="cloud-offline-outline" size={rf(64)} color={Theme.colors.textSecondary} />
          <Text style={styles.errorTitle}>Network Error</Text>
          <Text style={styles.errorMessage}>{error.message}</Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={loadAnimals}
            activeOpacity={0.7}
          >
            <Ionicons name="refresh" size={rf(20)} color="#FFFFFF" />
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView 
          style={styles.scrollView} 
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={loadAnimals}
              colors={[Theme.colors.primaryGreen]}
              tintColor={Theme.colors.primaryGreen}
            />
          }
        >
        {/* Page Heading */}
        <View style={styles.headingContainer}>
          <Text style={styles.pageTitle}>My Animals</Text>
          <Text style={styles.pageSubtitle}>All registered livestock on your farm</Text>
        </View>

        {/* Search and Filter Bar */}
        <View style={styles.searchContainer}>
          <View style={styles.searchInputContainer}>
            <View style={styles.searchIconContainer}>
              <Ionicons name="search" size={rf(20)} color="#608a6b" />
            </View>
            <TextInput
              style={styles.searchInput}
              placeholder="Search by name or ID..."
              placeholderTextColor="#608a6b"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity
                onPress={() => setSearchQuery('')}
                style={styles.clearButton}
              >
                <Ionicons name="close-circle" size={rf(20)} color="#608a6b" />
              </TouchableOpacity>
            )}
          </View>
          <TouchableOpacity 
            style={styles.filterButton}
            activeOpacity={0.7}
          >
            <Ionicons name="filter" size={rf(24)} color="#111813" />
          </TouchableOpacity>
        </View>

        {/* Animal Cards */}
        <View style={styles.cardsContainer}>
          {filteredAnimals.length > 0 ? (
            filteredAnimals.map((animal) => {
              // Check withdrawal status first (takes priority)
              const withdrawalStatus = checkWithdrawalStatus(animal._id);
              
              let statusColor = '#28A745'; // Safe - Green (default)
              let statusBg = 'rgba(40, 167, 69, 0.1)';
              let statusText = 'Safe';
              
              // If animal has active withdrawal period, show as Unsafe (Red)
              if (withdrawalStatus.hasActiveWithdrawal) {
                statusColor = '#DC3545'; // Unsafe - Red
                statusBg = 'rgba(220, 53, 69, 0.1)';
                statusText = 'Unsafe';
              } else if (withdrawalStatus.isExpired) {
                // Withdrawal period completed, show as Safe (Green)
                statusColor = '#28A745'; // Safe - Green
                statusBg = 'rgba(40, 167, 69, 0.1)';
                statusText = 'Safe';
              } else {
                // No active withdrawal, check health status
                const healthStatus = animal.healthStatus || animal.status || 'healthy';
                const statusType = healthStatus.toLowerCase();
                
                if (statusType.includes('warning') || statusType.includes('moderate')) {
                  statusColor = '#FFC107'; // Warning - Yellow
                  statusBg = 'rgba(255, 193, 7, 0.1)';
                  statusText = 'Warning';
                } else if (statusType.includes('danger') || statusType.includes('critical') || statusType.includes('sick')) {
                  statusColor = '#DC3545'; // Danger - Red
                  statusBg = 'rgba(220, 53, 69, 0.1)';
                  statusText = 'Danger';
                }
              }
              
              // Determine border styling based on withdrawal status
              let borderStyle = {};
              
              if (withdrawalStatus.hasActiveWithdrawal) {
                // Unsafe: Bold red on top and right, light red on bottom and left
                borderStyle = {
                  borderTopWidth: 4,
                  borderTopColor: '#DC3545', // Bold red
                  borderRightWidth: 4,
                  borderRightColor: '#DC3545', // Bold red
                  borderBottomWidth: 2,
                  borderBottomColor: '#FFB3BA', // Light red
                  borderLeftWidth: 2,
                  borderLeftColor: '#FFB3BA', // Light red
                };
              } else {
                // Safe: Green border on all sides
                borderStyle = {
                  borderTopWidth: 3,
                  borderTopColor: '#28A745', // Green
                  borderRightWidth: 3,
                  borderRightColor: '#28A745', // Green
                  borderBottomWidth: 3,
                  borderBottomColor: '#28A745', // Green
                  borderLeftWidth: 3,
                  borderLeftColor: '#28A745', // Green
                };
              }
              
              return (
                <View 
                  key={animal._id} 
                  style={[
                    styles.animalCard,
                    borderStyle
                  ]}
                >
                  {/* Card Content */}
                  <View style={styles.cardContent}>
                    <View style={styles.animalInfoRow}>
                      {/* Animal Image */}
                      <View style={styles.animalImageContainer}>
                        {animal.frontPhoto ? (
                          <Image
                            source={{ uri: animal.frontPhoto }}
                            style={styles.animalImage}
                            resizeMode="cover"
                          />
                        ) : (
                          <View style={styles.animalImagePlaceholder}>
                            <Ionicons 
                              name="paw" 
                              size={rf(28)} 
                              color={Theme.colors.primaryGreen} 
                            />
                          </View>
                        )}
                      </View>
                      
                      {/* Animal Details */}
                      <View style={styles.animalDetailsColumn}>
                        <Text style={styles.animalName}>
                          {animal.animalName || animal.name || 'Unnamed Animal'}
                        </Text>
                        <Text style={styles.animalIdText}>
                          ID: {animal.pashuAadhaarId || animal.tagId || 'N/A'}
                          {animal.earTagNumber ? `, Ear Tag: ${animal.earTagNumber}` : ''}
                        </Text>
                        <Text style={styles.animalSpeciesText}>
                          Species: {animal.species ? animal.species.charAt(0).toUpperCase() + animal.species.slice(1) : 'N/A'}
                        </Text>
                        <View style={[styles.statusBadge, { backgroundColor: statusBg }]}>
                          <Text style={[styles.statusBadgeText, { color: statusColor }]}>
                            {statusText}
                          </Text>
                        </View>
                      </View>
                      
                      {/* QR Code Display */}
                      <TouchableOpacity
                        style={styles.qrIconContainer}
                        onPress={() => {
                          // Show QR code modal or navigate to QR view
                          if (animal.qrCode || animal.qrCodeUrl) {
                            // Navigate to QR view screen or show modal
                            navigation.navigate('AnimalDetails', {
                              animalId: animal._id,
                              animalData: animal,
                            });
                          } else {
                            Alert.alert('QR Code', 'QR code not available for this animal');
                          }
                        }}
                        activeOpacity={0.7}
                      >
                        {(() => {
                          // Check if qrCode exists and is a valid data URL or base64 string
                          let qrCodeUri = null;
                          let hasQRCode = false;
                          
                          if (animal.qrCode) {
                            hasQRCode = true;
                            // If it's already a data URL, use it directly
                            if (animal.qrCode.startsWith('data:image')) {
                              qrCodeUri = animal.qrCode;
                            } 
                            // If it's base64 without prefix, add the prefix
                            else if (!animal.qrCode.includes('data:')) {
                              qrCodeUri = `data:image/png;base64,${animal.qrCode}`;
                            } 
                            // Otherwise use as is
                            else {
                              qrCodeUri = animal.qrCode;
                            }
                          } else if (animal.qrCodeUrl) {
                            hasQRCode = true;
                            qrCodeUri = animal.qrCodeUrl;
                          }
                          
                          if (qrCodeUri && qrCodeUri.length > 0) {
                            return (
                              <View style={styles.qrCodeWrapper}>
                                <Image
                                  source={{ uri: qrCodeUri }}
                                  style={styles.qrCodeImage}
                                  resizeMode="contain"
                                  onError={() => {
                                    // Silently handle QR code image load error
                                  }}
                                  onLoad={() => {
                                    // QR code loaded successfully
                                  }}
                                />
                              </View>
                            );
                          }
                          
                          // Show placeholder icon if no QR code
                          return (
                            <View style={styles.qrCodePlaceholder}>
                              <Ionicons name="qr-code" size={rf(48)} color="#9E9E9E" />
                            </View>
                          );
                        })()}
                      </TouchableOpacity>
                    </View>
                  </View>
                  
                  {/* Action Buttons */}
                  <View style={styles.cardActions}>
                    <TouchableOpacity
                      style={styles.viewDetailsButton}
                      onPress={() => {
                        navigation.navigate('AnimalDetails', {
                          animalId: animal._id,
                          animalData: animal,
                        });
                      }}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.viewDetailsButtonText}>View Details</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.deleteIconButton}
                      onPress={() => handleDelete(animal._id)}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="trash" size={rf(20)} color="#DC3545" />
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })
          ) : (
            <View style={styles.emptyState}>
              <Ionicons name="paw-outline" size={rf(64)} color={Theme.colors.textSecondary} />
              <Text style={styles.emptyTitle}>
                {searchQuery ? t('animals.noAnimalsFound') : 'No Animals Registered'}
              </Text>
              <Text style={styles.emptyText}>
                {searchQuery 
                  ? 'Try a different search term'
                  : 'Register your first animal to get started'}
              </Text>
              {!searchQuery && (
                <TouchableOpacity
                  style={styles.addButton}
                  onPress={() => navigation.navigate('AddAnimal')}
                  activeOpacity={0.7}
                >
                  <Ionicons name="add-circle" size={rf(20)} color="#FFFFFF" />
                  <Text style={styles.addButtonText}>Add Animal</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>
      </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: wp(4),
    paddingTop: hp(2),
    paddingBottom: hp(1.5),
    backgroundColor: Theme.colors.primaryGreen,
    borderBottomLeftRadius: rf(24),
    borderBottomRightRadius: rf(24),
    ...Theme.shadows.lg,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
  },
  logoContainer: {
    width: wp(8),
    height: wp(8),
    borderRadius: wp(4),
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: rf(Theme.typography.fontSize.lg),
    fontWeight: 'bold',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  avatar: {
    width: wp(10),
    height: wp(10),
    borderRadius: wp(5),
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  avatarPlaceholder: {
    width: wp(10),
    height: wp(10),
    borderRadius: wp(5),
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  scrollView: {
    flex: 1,
  },
  headingContainer: {
    paddingHorizontal: wp(4),
    paddingTop: hp(2),
    paddingBottom: hp(1),
    gap: hp(0.5),
  },
  pageTitle: {
    fontSize: rf(24),
    fontWeight: '800',
    color: Theme.colors.textPrimary,
    letterSpacing: -0.3,
  },
  pageSubtitle: {
    fontSize: rf(16),
    color: Theme.colors.textSecondary,
  },
  searchContainer: {
    flexDirection: 'row',
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.5),
    gap: wp(3),
    alignItems: 'center',
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: 'row',
    height: hp(7),
    backgroundColor: Theme.colors.background,
    borderRadius: rf(14),
    borderWidth: 1,
    borderColor: Theme.colors.border,
    overflow: 'hidden',
    alignItems: 'center',
  },
  searchIconContainer: {
    width: wp(14),
    justifyContent: 'center',
    alignItems: 'center',
    paddingLeft: wp(4),
  },
  searchInput: {
    flex: 1,
    paddingHorizontal: wp(2),
    fontSize: rf(16),
    color: '#111813',
  },
  clearButton: {
    padding: wp(2),
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterButton: {
    width: wp(14),
    height: hp(7),
    backgroundColor: Theme.colors.background,
    borderRadius: rf(14),
    borderWidth: 1,
    borderColor: Theme.colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardsContainer: {
    paddingHorizontal: wp(4),
    paddingBottom: hp(4),
    gap: hp(2),
  },
  animalCard: {
    backgroundColor: Theme.colors.background,
    borderRadius: rf(20),
    marginBottom: hp(2),
    ...Theme.shadows.md,
    overflow: 'hidden',
  },
  cardContent: {
    padding: wp(4),
  },
  animalInfoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: wp(4),
  },
  animalImageContainer: {
    width: wp(16),
    height: wp(16),
    borderRadius: wp(8),
    overflow: 'hidden',
    backgroundColor: Theme.colors.backgroundLight,
  },
  animalImage: {
    width: '100%',
    height: '100%',
  },
  animalImagePlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(46, 125, 50, 0.08)',
  },
  animalDetailsColumn: {
    flex: 1,
    gap: hp(0.5),
  },
  animalName: {
    fontSize: rf(20),
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
    marginBottom: hp(0.25),
  },
  animalIdText: {
    fontSize: rf(14),
    color: Theme.colors.textSecondary,
    marginBottom: hp(0.25),
  },
  animalSpeciesText: {
    fontSize: rf(14),
    color: Theme.colors.textSecondary,
    marginBottom: hp(0.5),
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.5),
    borderRadius: rf(20),
  },
  statusBadgeText: {
    fontSize: rf(12),
    fontWeight: '600',
  },
  qrIconContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    width: wp(22),
    height: wp(22),
  },
  qrCodeWrapper: {
    width: wp(22),
    height: wp(22),
    borderRadius: rf(10),
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  qrCodeImage: {
    width: '100%',
    height: '100%',
  },
  qrCodePlaceholder: {
    width: wp(22),
    height: wp(22),
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    borderRadius: rf(10),
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: hp(1.5),
    paddingHorizontal: wp(4),
    paddingBottom: hp(1.5),
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
    gap: wp(3),
  },
  viewDetailsButton: {
    flex: 1,
    height: hp(5),
    backgroundColor: Theme.colors.techBlue,
    borderRadius: rf(10),
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: wp(20),
  },
  viewDetailsButtonText: {
    color: '#FFFFFF',
    fontSize: rf(14),
    fontWeight: 'bold',
  },
  deleteIconButton: {
    width: wp(10),
    height: hp(5),
    backgroundColor: 'rgba(220, 53, 69, 0.1)',
    borderRadius: rf(10),
    justifyContent: 'center',
    alignItems: 'center',
  },
  qrImage: {
    width: wp(20),
    height: wp(20),
    minWidth: wp(20),
    minHeight: wp(20),
  },
  qrPlaceholder: {
    width: wp(20),
    height: wp(20),
    justifyContent: 'center',
    alignItems: 'center',
    gap: hp(0.5),
  },
  qrPlaceholderText: {
    fontSize: rf(Theme.typography.fontSize.sm),
    color: Theme.colors.textSecondary,
    marginTop: hp(0.5),
    fontWeight: '500',
  },
  qrAnimalId: {
    fontSize: rf(Theme.typography.fontSize.xs),
    color: Theme.colors.textPrimary,
    marginTop: hp(0.5),
    fontFamily: 'monospace',
    fontWeight: '600',
  },
  qrDebugText: {
    fontSize: rf(Theme.typography.fontSize.xs),
    color: Theme.colors.textLight,
    marginTop: hp(0.25),
    fontStyle: 'italic',
    textAlign: 'center',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: hp(8),
    gap: hp(1.5),
    paddingHorizontal: wp(8),
  },
  emptyTitle: {
    fontSize: rf(Theme.typography.fontSize.xl),
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
    marginTop: Theme.spacing.md,
  },
  emptyText: {
    fontSize: rf(Theme.typography.fontSize.md),
    color: Theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: rf(22),
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.primaryGreen,
    paddingHorizontal: Theme.spacing.xl,
    paddingVertical: Theme.spacing.md,
    borderRadius: rf(16),
    gap: Theme.spacing.sm,
    marginTop: Theme.spacing.lg,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: rf(Theme.typography.fontSize.md),
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: hp(10),
  },
  loadingText: {
    marginTop: Theme.spacing.md,
    fontSize: rf(Theme.typography.fontSize.md),
    color: Theme.colors.textSecondary,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Theme.spacing.xl,
    paddingVertical: hp(10),
  },
  errorTitle: {
    fontSize: rf(Theme.typography.fontSize.xl),
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
    marginTop: Theme.spacing.lg,
    marginBottom: Theme.spacing.sm,
  },
  errorMessage: {
    fontSize: rf(Theme.typography.fontSize.md),
    color: Theme.colors.textSecondary,
    textAlign: 'center',
    marginBottom: Theme.spacing.xl,
    lineHeight: rf(22),
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.primaryGreen,
    paddingHorizontal: Theme.spacing.xl,
    paddingVertical: Theme.spacing.md,
    borderRadius: rf(16),
    gap: Theme.spacing.sm,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: rf(Theme.typography.fontSize.md),
    fontWeight: '600',
  },
});
