import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  Modal,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { Theme } from '../../constants/Theme';
import { farmerAPI, prescriptionAPI } from '../../config/api';
import { wp, hp, rf } from '../../utils/responsive';

export default function FarmerHealthCardScreen() {
  const navigation = useNavigation();
  const [profile, setProfile] = useState(null);
  const [animals, setAnimals] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingPrescriptions, setLoadingPrescriptions] = useState(false);
  const [showQrPreview, setShowQrPreview] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const [profileRes, animalsRes] = await Promise.all([
          farmerAPI.getProfile(),
          farmerAPI.getAnimals(),
        ]);

        if (profileRes.data?.success) {
          setProfile(profileRes.data.data);
        }
        if (animalsRes.data?.success) {
          const animalsData = animalsRes.data.data || [];
          setAnimals(animalsData);
          // Load prescriptions for all animals
          loadPrescriptions(animalsData);
        }
      } catch (error) {
        console.error('Error loading health card data:', error);
        Alert.alert('Error', 'Failed to load Pashu Swasthya Card details.');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const loadPrescriptions = async (animalsList) => {
    try {
      setLoadingPrescriptions(true);
      
      // Use optimized endpoint to get all prescriptions for farmer's animals at once
      const prescriptionResponse = await prescriptionAPI.getFarmerAllPrescriptions();
      if (prescriptionResponse.data.success) {
        const allPrescriptions = prescriptionResponse.data.data || [];
        // Show all prescriptions (both pending and completed) for farmer to see full history
        // Filter only to show relevant ones (exclude any cancelled/rejected if status field has that)
        const relevantPrescriptions = allPrescriptions.filter(
          p => p.status === 'PENDING' || p.status === 'DISPENSED' || p.status === 'ACTIVE'
        );
        
        // Add animal name from populated animalId or from animalsList
        const prescriptionsWithAnimalName = relevantPrescriptions.map(prescription => ({
          ...prescription,
          animalName: prescription.animalId?.animalName || 
                     prescription.animalId?.name || 
                     animalsList?.find(a => a._id === prescription.animalId?._id || a._id === prescription.animalId)?.name ||
                     'Unknown',
        }));
        
        // Sort by date - most recent first
        prescriptionsWithAnimalName.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        setPrescriptions(prescriptionsWithAnimalName);
      }
    } catch (error) {
      // Silently handle prescription error - prescriptions are optional
      setPrescriptions([]);
    } finally {
      setLoadingPrescriptions(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const getMasterQrSource = () => {
    // Preferred: dedicated master QR from backend
    if (profile?.masterQrCode) {
      return { uri: profile.masterQrCode };
    }
    if (profile?.masterQrCodeUrl) {
      return { uri: profile.masterQrCodeUrl };
    }

    // Fallback: use first animal's QR so that card never looks empty
    const firstAnimal = animals?.[0];
    if (!firstAnimal) return null;

    if (firstAnimal.qrCode) {
      if (firstAnimal.qrCode.startsWith('data:image')) {
        return { uri: firstAnimal.qrCode };
      }
      if (!firstAnimal.qrCode.includes('data:')) {
        return { uri: `data:image/png;base64,${firstAnimal.qrCode}` };
      }
      return { uri: firstAnimal.qrCode };
    }
    if (firstAnimal.qrCodeUrl) {
      return { uri: firstAnimal.qrCodeUrl };
    }

    return null;
  };

  // Generic safe text helper – never lets a raw object reach a Text node
  const asText = (value, fallback = 'N/A') => {
    if (value === undefined || value === null) return fallback;
    if (typeof value === 'string' || typeof value === 'number') return String(value);

    // Common nested shapes from backend (user/owner objects, etc.)
    if (typeof value === 'object') {
      if (value.name) return String(value.name);
      if (value.phone) return String(value.phone);
      if (value.id) return String(value.id);
    }

    return fallback;
  };

  const getSafeMobile = () => {
    const raw =
      profile?.mobileNumber !== undefined && profile?.mobileNumber !== null
        ? profile.mobileNumber
        : profile?.phone;

    return asText(raw);
  };

  const getSafeName = () => {
    if (!profile) return 'N/A';
    const raw = profile.fullName ?? profile.name;
    return asText(raw);
  };

  const getAnimalQrSource = (animal) => {
    if (animal.qrCode) {
      if (animal.qrCode.startsWith('data:image')) {
        return { uri: animal.qrCode };
      }
      if (!animal.qrCode.includes('data:')) {
        return { uri: `data:image/png;base64,${animal.qrCode}` };
      }
      return { uri: animal.qrCode };
    }
    if (animal.qrCodeUrl) {
      return { uri: animal.qrCodeUrl };
    }
    return null;
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <ActivityIndicator size="large" color={Theme.colors.primaryGreen} />
        <Text style={styles.loadingText}>Loading health card...</Text>
      </View>
    );
  }

  const masterQrSource = getMasterQrSource();

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient
        colors={[Theme.colors.gradientStart, Theme.colors.gradientEnd]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={rf(24)} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>PASHU SWASTHYA CARD</Text>
          <View style={{ width: rf(24) }} />
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Master QR Card */}
        <View style={styles.masterCardWrapper}>
          <LinearGradient
            colors={['#1D4ED8', '#0EA5E9']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.masterCard}
          >
            <View style={styles.masterCardHeader}>
              <View>
                <Text style={styles.masterTitle}>MASTER QR CODE</Text>
                <Text style={styles.masterSubtitle}>Jeevsarthi Health Card</Text>
              </View>
              <View style={styles.masterIconPill}>
                <View style={styles.masterIconDot} />
                <View style={[styles.masterIconDot, { opacity: 0.6 }]} />
                <View style={[styles.masterIconDot, { opacity: 0.3 }]} />
              </View>
            </View>

            <View style={styles.masterContentRow}>
              <TouchableOpacity
                style={styles.masterQrContainer}
                activeOpacity={0.85}
                onPress={() => masterQrSource && setShowQrPreview(true)}
              >
                {masterQrSource ? (
                  <Image source={masterQrSource} style={styles.masterQrImage} />
                ) : (
                  <View style={styles.masterQrPlaceholder}>
                    <Ionicons name="qr-code" size={rf(36)} color="#FFFFFF" />
                  </View>
                )}
              </TouchableOpacity>
              <View style={styles.masterInfo}>
                <Text style={styles.masterInfoLabel}>Farmer ID</Text>
                <Text style={styles.masterInfoValue}>
                  {asText(profile?.farmerId, 'FMR-XXXX-XXXX')}
                </Text>
                <Text style={styles.masterInfoHint}>Scan for all animals</Text>
              </View>
            </View>
          </LinearGradient>
        </View>

        {/* Farmer Info */}
        <View style={styles.farmerInfoCard}>
          <Text style={styles.farmerInfoTitle}>Personal Information</Text>
          <View style={styles.farmerInfoRow}>
            <Text style={styles.farmerInfoLabel}>Farmer Name</Text>
            <Text style={styles.farmerInfoValue}>
              {getSafeName()}
            </Text>
          </View>
          <View style={styles.farmerInfoRow}>
            <Text style={styles.farmerInfoLabel}>Mobile</Text>
            <Text style={styles.farmerInfoValue}>{getSafeMobile()}</Text>
          </View>
          <View style={styles.farmerInfoRow}>
            <Text style={styles.farmerInfoLabel}>Village</Text>
            <Text style={styles.farmerInfoValue} numberOfLines={1}>
              {profile?.village && profile?.district && profile?.state
                ? `${asText(profile.village, '')}, ${asText(profile.district, '')}, ${asText(
                    profile.state,
                    ''
                  )}`
                : asText(profile?.village)}
            </Text>
          </View>
          <View style={styles.farmerInfoRow}>
            <Text style={styles.farmerInfoLabel}>Farmer ID</Text>
            <Text style={styles.farmerInfoValue}>
              {asText(profile?.farmerId, 'FMR-XXXX-XXXX')}
            </Text>
          </View>
        </View>

        {/* Registered Animals List */}
        <View style={styles.animalsHeaderRow}>
          <Text style={styles.animalsTitle}>
            Registered Animals ({animals.length || 0})
          </Text>
        </View>

        {animals.map((animal, index) => {
          const qrSource = getAnimalQrSource(animal);
          return (
            <View key={animal._id || index} style={styles.animalCard}>
              <View style={styles.animalMainRow}>
                <View style={styles.animalIconCircle}>
                  <Ionicons
                    name={
                      (animal.species || '').toLowerCase().includes('buffalo')
                        ? 'water'
                        : (animal.species || '').toLowerCase().includes('goat')
                        ? 'trail-sign'
                        : 'paw'
                    }
                    size={rf(18)}
                    color="#FFFFFF"
                  />
                </View>
                <View style={styles.animalTextColumn}>
                  <Text style={styles.animalTitle}>
                    {asText(animal.species, 'Animal')} –{' '}
                    {asText(animal.animalName ?? animal.name, 'Unnamed')}
                  </Text>
                  <Text style={styles.animalMeta}>
                    Tag: {asText(animal.tagId ?? animal.pashuAadhaarId)}
                  </Text>
                  <Text style={styles.animalMeta}>
                    Breed: {asText(animal.breed)} · Age:{' '}
                    {asText(animal.age ?? animal.approxAge)}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.viewIconButton}
                  onPress={() =>
                    navigation.navigate('AnimalDetails', {
                      animalId: animal._id,
                      animalData: animal,
                    })
                  }
                  activeOpacity={0.8}
                >
                  <Ionicons name="eye-outline" size={rf(18)} color={Theme.colors.techBlue} />
                </TouchableOpacity>
              </View>

              <View style={styles.animalQrRow}>
                {qrSource ? (
                  <Image source={qrSource} style={styles.animalQrImage} />
                ) : (
                  <View style={styles.animalQrPlaceholder}>
                    <Ionicons name="qr-code" size={rf(24)} color={Theme.colors.textSecondary} />
                  </View>
                )}
                <Text style={styles.animalQrHint}>Scan for this animal’s records</Text>
              </View>
            </View>
          );
        })}

        {/* Prescriptions Section */}
        <View style={styles.prescriptionsHeaderRow}>
          <Text style={styles.prescriptionsTitle}>
            Prescriptions {prescriptions.length > 0 ? `(${prescriptions.length})` : ''}
          </Text>
        </View>

        {loadingPrescriptions ? (
          <View style={styles.prescriptionsLoadingContainer}>
            <ActivityIndicator size="small" color={Theme.colors.primaryGreen} />
            <Text style={styles.prescriptionsLoadingText}>Loading prescriptions...</Text>
          </View>
        ) : prescriptions.length > 0 ? (
          prescriptions.map((prescription, index) => (
            <TouchableOpacity
              key={prescription._id || index}
              style={styles.prescriptionCard}
              onPress={() => {
                navigation.navigate('PrescriptionDetail', {
                  prescriptionId: prescription._id,
                  prescription: prescription,
                });
              }}
              activeOpacity={0.8}
            >
              <View style={styles.prescriptionHeader}>
                <View style={styles.prescriptionHeaderLeft}>
                  <Text style={styles.prescriptionAnimalName}>{prescription.animalName}</Text>
                  <Text style={styles.prescriptionDisease}>{prescription.disease || 'N/A'}</Text>
                  {prescription.vetId?.name && (
                    <Text style={styles.prescriptionVet}>
                      By: {prescription.vetId.name}
                    </Text>
                  )}
                  {prescription.createdAt && (
                    <Text style={styles.prescriptionDate}>{formatDate(prescription.createdAt)}</Text>
                  )}
                </View>
                <Ionicons name="chevron-forward" size={rf(20)} color={Theme.colors.textSecondary} />
              </View>

              {/* Medicines Preview */}
              {prescription.medicines && prescription.medicines.length > 0 && (
                <View style={styles.prescriptionMedicines}>
                  <Text style={styles.prescriptionMedicinesLabel}>Medicines:</Text>
                  <Text style={styles.prescriptionMedicinesText} numberOfLines={2}>
                    {prescription.medicines.map((m, i) => m.name).join(', ')}
                  </Text>
                </View>
              )}

              {/* Status Badge */}
              <View style={styles.prescriptionStatusRow}>
                {prescription.chemistStatus === 'DONE' && prescription.farmerStatus === 'NOT_DONE' && (
                  <View style={styles.statusBadge}>
                    <Ionicons name="checkmark-circle" size={rf(14)} color="#66BB6A" />
                    <Text style={styles.statusBadgeText}>Ready to Mark Done</Text>
                  </View>
                )}
                {prescription.status === 'PENDING' && prescription.chemistStatus === 'NOT_DONE' && (
                  <View style={[styles.statusBadge, styles.statusBadgePending]}>
                    <Ionicons name="time" size={rf(14)} color="#FF9800" />
                    <Text style={[styles.statusBadgeText, styles.statusBadgeTextPending]}>Pending</Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>
          ))
        ) : (
          <View style={styles.noPrescriptionsContainer}>
            <Ionicons name="document-text-outline" size={rf(32)} color={Theme.colors.textSecondary} />
            <Text style={styles.noPrescriptionsText}>No active prescriptions</Text>
            <Text style={styles.noPrescriptionsSubtext}>
              Prescriptions assigned by veterinarians will appear here
            </Text>
          </View>
        )}

        {/* Footer hint */}
        <View style={styles.footerHint}>
          <Text style={styles.footerHintText}>
            Click any animal card to view its full profile and health records.
          </Text>
        </View>
      </ScrollView>

      {/* Fullscreen QR Preview */}
      {masterQrSource && (
        <Modal
          visible={showQrPreview}
          transparent
          animationType="fade"
          onRequestClose={() => setShowQrPreview(false)}
        >
          <View style={styles.qrModalOverlay}>
            <TouchableOpacity
              style={StyleSheet.absoluteFill}
              activeOpacity={1}
              onPress={() => setShowQrPreview(false)}
            />
            <View style={styles.qrModalCard}>
              <Text style={styles.qrModalTitle}>Farmer Master QR</Text>
              <View style={styles.qrModalImageWrapper}>
                <Image source={masterQrSource} style={styles.qrModalImage} />
              </View>
              <Text style={styles.qrModalHint}>
                Show this code to vet or chemist to open your Pashu Swasthya Card.
              </Text>
              <TouchableOpacity
                style={styles.qrModalCloseButton}
                onPress={() => setShowQrPreview(false)}
                activeOpacity={0.8}
              >
                <Ionicons name="close" size={rf(18)} color="#FFFFFF" />
                <Text style={styles.qrModalCloseText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}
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
  loadingText: {
    marginTop: hp(1),
    fontSize: rf(14),
    color: Theme.colors.textSecondary,
  },
  header: {
    paddingTop: hp(6),
    paddingBottom: hp(3),
    paddingHorizontal: wp(4),
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontSize: rf(20),
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.6,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: wp(4),
    paddingBottom: hp(4),
    gap: hp(2),
  },
  masterCardWrapper: {
    marginTop: 1,
  },
  masterCard: {
    borderRadius: rf(18),
    paddingVertical: hp(2.2),
    paddingHorizontal: wp(4),
    ...Theme.shadows.md,
  },
  masterCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: hp(1.5),
  },
  masterTitle: {
    fontSize: rf(14),
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.8,
  },
  masterSubtitle: {
    fontSize: rf(11),
    color: 'rgba(255,255,255,0.8)',
    marginTop: hp(0.3),
  },
  masterIconPill: {
    width: wp(9),
    height: hp(4),
    borderRadius: wp(5),
    backgroundColor: 'rgba(15, 23, 42, 0.18)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
  },
  masterIconDot: {
    width: wp(1.4),
    height: wp(1.4),
    borderRadius: wp(0.7),
    backgroundColor: '#FFFFFF',
  },
  masterContentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: hp(0.5),
  },
  masterQrContainer: {
    width: wp(24),
    height: wp(24),
    borderRadius: rf(16),
    backgroundColor: 'rgba(15, 23, 42, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: wp(1.2),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  masterQrImage: {
    width: '100%',
    height: '100%',
    borderRadius: rf(12),
  },
  masterQrPlaceholder: {
    width: '100%',
    height: '100%',
    borderRadius: rf(12),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  masterInfo: {
    flex: 1,
    marginLeft: wp(4),
  },
  masterInfoLabel: {
    fontSize: rf(12),
    color: 'rgba(239,246,255,0.9)',
  },
  masterInfoValue: {
    fontSize: rf(18),
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: hp(0.4),
    letterSpacing: 0.5,
  },
  masterInfoHint: {
    fontSize: rf(11),
    color: 'rgba(239,246,255,0.9)',
    marginTop: hp(0.6),
  },
  farmerInfoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: rf(16),
    paddingVertical: hp(2),
    paddingHorizontal: wp(4),
    ...Theme.shadows.sm,
    gap: hp(0.8),
  },
  farmerInfoTitle: {
    fontSize: rf(14),
    fontWeight: '700',
    color: Theme.colors.textPrimary,
    marginBottom: hp(1),
  },
  farmerInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
  },
  farmerInfoLabel: {
    fontSize: rf(12),
    color: Theme.colors.textSecondary,
  },
  farmerInfoValue: {
    fontSize: rf(14),
    fontWeight: '600',
    color: Theme.colors.textPrimary,
    flex: 1,
  },
  animalsHeaderRow: {
    marginTop: hp(1),
    marginBottom: hp(0.5),
  },
  animalsTitle: {
    fontSize: rf(16),
    fontWeight: '700',
    color: Theme.colors.textPrimary,
  },
  animalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: rf(14),
    paddingVertical: hp(1.6),
    paddingHorizontal: wp(4),
    marginBottom: hp(0.8),
    borderWidth: 1,
    borderColor: Theme.colors.border,
    ...Theme.shadows.sm,
  },
  animalMainRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  animalIconCircle: {
    width: wp(9),
    height: wp(9),
    borderRadius: wp(4.5),
    backgroundColor: Theme.colors.primaryGreen,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: wp(3),
  },
  animalTextColumn: {
    flex: 1,
  },
  animalTitle: {
    fontSize: rf(14),
    fontWeight: '700',
    color: Theme.colors.textPrimary,
    marginBottom: hp(0.2),
  },
  animalMeta: {
    fontSize: rf(12),
    color: Theme.colors.textSecondary,
  },
  viewIconButton: {
    paddingHorizontal: wp(1.5),
  },
  animalQrRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: hp(1.2),
    gap: wp(3),
  },
  animalQrImage: {
    width: wp(14),
    height: wp(14),
    borderRadius: rf(8),
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  animalQrPlaceholder: {
    width: wp(14),
    height: wp(14),
    borderRadius: rf(8),
    borderWidth: 1,
    borderColor: Theme.colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Theme.colors.backgroundLight,
  },
  animalQrHint: {
    fontSize: rf(12),
    color: Theme.colors.textSecondary,
    flex: 1,
  },
  qrModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: wp(6),
  },
  qrModalCard: {
    width: '100%',
    borderRadius: rf(20),
    backgroundColor: '#FFFFFF',
    paddingVertical: hp(3),
    paddingHorizontal: wp(5),
    alignItems: 'center',
  },
  qrModalTitle: {
    fontSize: rf(18),
    fontWeight: '700',
    color: Theme.colors.textPrimary,
    marginBottom: hp(1.5),
  },
  qrModalImageWrapper: {
    width: wp(60),
    height: wp(60),
    borderRadius: rf(16),
    backgroundColor: Theme.colors.backgroundLight,
    justifyContent: 'center',
    alignItems: 'center',
    padding: wp(3),
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  qrModalImage: {
    width: '100%',
    height: '100%',
    borderRadius: rf(12),
  },
  qrModalHint: {
    marginTop: hp(1.5),
    fontSize: rf(13),
    color: Theme.colors.textSecondary,
    textAlign: 'center',
  },
  qrModalCloseButton: {
    marginTop: hp(2),
    backgroundColor: Theme.colors.primaryGreen,
    borderRadius: rf(16),
    paddingHorizontal: wp(5),
    paddingVertical: hp(1),
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(1.5),
  },
  qrModalCloseText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: rf(14),
  },
  footerHint: {
    marginTop: hp(1.5),
    backgroundColor: '#DBEAFE',
    borderRadius: rf(12),
    paddingVertical: hp(1.2),
    paddingHorizontal: wp(3),
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerHintText: {
    fontSize: rf(12),
    color: '#1D4ED8',
    fontWeight: '600',
    textAlign: 'center',
  },
  prescriptionsHeaderRow: {
    marginTop: hp(1.5),
    marginBottom: hp(0.5),
  },
  prescriptionsTitle: {
    fontSize: rf(16),
    fontWeight: '700',
    color: Theme.colors.textPrimary,
  },
  prescriptionsLoadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: hp(3),
    backgroundColor: '#FFFFFF',
    borderRadius: rf(14),
    marginBottom: hp(0.8),
  },
  prescriptionsLoadingText: {
    fontSize: rf(12),
    color: Theme.colors.textSecondary,
    marginTop: hp(1),
  },
  prescriptionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: rf(14),
    paddingVertical: hp(1.6),
    paddingHorizontal: wp(4),
    marginBottom: hp(0.8),
    borderWidth: 1,
    borderColor: Theme.colors.border,
    ...Theme.shadows.sm,
  },
  prescriptionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  prescriptionHeaderLeft: {
    flex: 1,
  },
  prescriptionAnimalName: {
    fontSize: rf(14),
    fontWeight: '700',
    color: Theme.colors.textPrimary,
    marginBottom: hp(0.3),
  },
  prescriptionDisease: {
    fontSize: rf(15),
    fontWeight: '600',
    color: Theme.colors.textPrimary,
    marginBottom: hp(0.3),
  },
  prescriptionVet: {
    fontSize: rf(12),
    color: Theme.colors.textSecondary,
    marginBottom: hp(0.2),
  },
  prescriptionDate: {
    fontSize: rf(11),
    color: Theme.colors.textLight,
    marginTop: hp(0.3),
  },
  prescriptionMedicines: {
    marginTop: hp(1),
    paddingTop: hp(1),
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  prescriptionMedicinesLabel: {
    fontSize: rf(12),
    fontWeight: '600',
    color: Theme.colors.textSecondary,
    marginBottom: hp(0.3),
  },
  prescriptionMedicinesText: {
    fontSize: rf(13),
    color: Theme.colors.textPrimary,
    lineHeight: rf(18),
  },
  prescriptionStatusRow: {
    marginTop: hp(1),
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.4),
    borderRadius: rf(12),
    gap: wp(1.5),
  },
  statusBadgePending: {
    backgroundColor: '#FFF3E0',
  },
  statusBadgeText: {
    fontSize: rf(11),
    fontWeight: '600',
    color: '#66BB6A',
  },
  statusBadgeTextPending: {
    color: '#FF9800',
  },
  noPrescriptionsContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: hp(4),
    backgroundColor: '#FFFFFF',
    borderRadius: rf(14),
    marginBottom: hp(0.8),
  },
  noPrescriptionsText: {
    fontSize: rf(14),
    fontWeight: '600',
    color: Theme.colors.textSecondary,
    marginTop: hp(1),
  },
  noPrescriptionsSubtext: {
    fontSize: rf(12),
    color: Theme.colors.textLight,
    textAlign: 'center',
    marginTop: hp(0.5),
    paddingHorizontal: wp(8),
  },
});


