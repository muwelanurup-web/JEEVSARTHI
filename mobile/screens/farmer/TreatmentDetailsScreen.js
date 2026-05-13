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
  Clipboard,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../../constants/Theme';
import { useNavigation, useRoute } from '@react-navigation/native';
import { treatmentAPI } from '../../config/api';
import { useAuth } from '../../context/AuthContext';
import { wp, hp, rf } from '../../utils/responsive';

export default function TreatmentDetailsScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { user } = useAuth();
  const { treatmentId, treatment: treatmentParam } = route.params || {};
  const [treatment, setTreatment] = useState(treatmentParam);
  const [loading, setLoading] = useState(!treatmentParam);
  const [blockchainVerification, setBlockchainVerification] = useState(null);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    // If we have treatmentId but no treatment object, fetch it
    if (treatmentId && !treatmentParam) {
      loadTreatmentDetails();
    }
    // If we have treatment data, set it directly (for immediate display)
    if (treatmentParam && !treatment) {
      setTreatment(treatmentParam);
      setLoading(false);
    }
    // Verify blockchain if we have treatment or treatmentId
    if (treatment?.blockchainHash || treatmentParam?.blockchainHash || treatmentId) {
      verifyBlockchain();
    }
  }, [treatmentId, treatmentParam]);

  const verifyBlockchain = async () => {
    if (!treatment?._id && !treatmentId) return;
    
    try {
      setVerifying(true);
      const id = treatment?._id || treatmentId;
      const response = await treatmentAPI.verifyTreatment(id);
      if (response.data) {
        setBlockchainVerification(response.data);
      }
    } catch (error) {
      console.error('Error verifying blockchain:', error);
    } finally {
      setVerifying(false);
    }
  };

  const copyHash = () => {
    if (treatment?.blockchainHash) {
      Clipboard.setString(treatment.blockchainHash);
      Alert.alert('Copied', 'Blockchain hash copied to clipboard');
    }
  };

  const loadTreatmentDetails = async () => {
    try {
      setLoading(true);
      const response = await treatmentAPI.getTreatmentById(treatmentId);
      if (response.data.success) {
        setTreatment(response.data.data);
      } else {
        Alert.alert('Error', response.data.message || 'Failed to load treatment details');
        navigation.goBack();
      }
    } catch (error) {
      console.error('Error loading treatment:', error);
      Alert.alert('Error', 'Failed to load treatment details');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={rf(24)} color="#065F46" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Treatment Details</Text>
          <View style={{ width: rf(24) }} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#10B981" />
          <Text style={styles.loadingText}>Loading details...</Text>
        </View>
      </View>
    );
  }

  if (!treatment) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={rf(24)} color="#065F46" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Treatment Details</Text>
          <View style={{ width: rf(24) }} />
        </View>
        <View style={styles.loadingContainer}>
          <Text style={styles.errorText}>Treatment not found</Text>
        </View>
      </View>
    );
  }

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const getAnimalInfo = () => {
    if (treatment.animalId) {
      return {
        name: treatment.animalId.animalName || 'Unknown Animal',
        species: treatment.animalId.species || 'N/A',
        breed: treatment.animalId.breed || 'N/A',
        id: treatment.animalId.pashuAadhaarId || treatment.animalId._id?.slice(-6) || 'N/A',
      };
    }
    return {
      name: 'Unknown Animal',
      species: 'N/A',
      breed: 'N/A',
      id: 'N/A',
    };
  };

  const getVetName = () => {
    if (treatment.vetId?.name) return treatment.vetId.name;
    if (treatment.veterinarianName) return treatment.veterinarianName;
    return 'Not assigned';
  };

  const getFrequencyLabel = (freq) => {
    const labels = {
      once: 'Once',
      twice: 'Twice Daily',
      thrice: 'Thrice Daily',
      daily: 'Daily',
      weekly: 'Weekly',
    };
    return labels[freq] || freq;
  };

  const animalInfo = getAnimalInfo();

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={rf(24)} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Treatment Details</Text>
        <View style={{ width: rf(24) }} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Farmer Information Card - Show for vets */}
        {user?.role === 'vet' && treatment.farmerId && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons name="person" size={rf(24)} color="#10B981" />
              <Text style={styles.cardTitle}>Farmer Information</Text>
            </View>
            <View style={styles.infoSection}>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Farmer Name:</Text>
                <Text style={styles.infoValue}>
                  {treatment.farmerId?.name || 'N/A'}
                </Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Mobile Number:</Text>
                <Text style={styles.infoValue}>
                  {treatment.farmerId?.phone || 'N/A'}
                </Text>
              </View>
              {treatment.farmerId?.email && (
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Email:</Text>
                  <Text style={styles.infoValue}>
                    {treatment.farmerId.email}
                  </Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Animal Information Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="paw" size={rf(24)} color="#10B981" />
            <Text style={styles.cardTitle}>Animal Information</Text>
          </View>
          <View style={styles.infoSection}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Animal Name:</Text>
              <Text style={styles.infoValue}>{animalInfo.name}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Animal ID:</Text>
              <Text style={styles.infoValue}>{animalInfo.id}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Species:</Text>
              <Text style={styles.infoValue}>{animalInfo.species}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Breed:</Text>
              <Text style={styles.infoValue}>{animalInfo.breed}</Text>
            </View>
          </View>
        </View>

        {/* Treatment Information Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="medical" size={rf(24)} color="#10B981" />
            <Text style={styles.cardTitle}>Treatment Information</Text>
          </View>
          <View style={styles.infoSection}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Medicine Name:</Text>
              <Text style={styles.infoValue}>
                {treatment.medicine || 'N/A'}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Dosage:</Text>
              <Text style={styles.infoValue}>
                {treatment.dosage} {treatment.dosageUnit || 'mg'}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Frequency:</Text>
              <Text style={styles.infoValue}>
                {getFrequencyLabel(treatment.frequency)}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Duration:</Text>
              <Text style={styles.infoValue}>
                {treatment.duration} {treatment.durationUnit || 'days'}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Drug Type:</Text>
              <Text style={styles.infoValue}>
                {treatment.drugType || 'N/A'}
              </Text>
            </View>
          </View>
        </View>

        {/* Dates Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="calendar" size={rf(24)} color="#10B981" />
            <Text style={styles.cardTitle}>Dates</Text>
          </View>
          <View style={styles.infoSection}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Start Date:</Text>
              <Text style={styles.infoValue}>
                {formatDate(treatment.dateGiven)}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>End Date:</Text>
              <Text style={styles.infoValue}>
                {formatDate(treatment.withdrawalEndDate || treatment.expectedEndDate)}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Withdrawal Period:</Text>
              <Text style={styles.infoValue}>
                {treatment.withdrawalPeriod} {treatment.withdrawalPeriodUnit || 'days'}
                {treatment.mlPrediction && (
                  <Text style={styles.mlPredictionText}>
                    {'\n'}ML: {treatment.mlPrediction.withdrawalRange}
                  </Text>
                )}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Status:</Text>
              <View
                style={[
                  styles.statusBadge,
                  treatment.status === 'active' && styles.statusBadgeActive,
                  treatment.status === 'pending' && styles.statusBadgePending,
                  treatment.status === 'completed' && styles.statusBadgeCompleted,
                ]}
              >
                <Text
                  style={[
                    styles.statusText,
                    treatment.status === 'active' && styles.statusTextActive,
                    treatment.status === 'pending' && styles.statusTextPending,
                    treatment.status === 'completed' && styles.statusTextCompleted,
                  ]}
                >
                  {treatment.status?.toUpperCase() || 'ACTIVE'}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Veterinarian Card */}
        {treatment.vetId && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons name="medical" size={rf(24)} color="#10B981" />
              <Text style={styles.cardTitle}>Veterinarian</Text>
            </View>
            <View style={styles.infoSection}>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Veterinarian Name:</Text>
                <Text style={styles.infoValue}>{getVetName()}</Text>
              </View>
              {treatment.vetId?.email && (
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Email:</Text>
                  <Text style={styles.infoValue}>{treatment.vetId.email}</Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* ML Prediction Card */}
        {treatment.mlPrediction && (
          <View style={[styles.card, styles.mlCard]}>
            <View style={styles.cardHeader}>
              <Ionicons name="analytics" size={rf(24)} color="#3B82F6" />
              <Text style={styles.cardTitle}>AI Prediction</Text>
            </View>
            <View style={styles.infoSection}>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Withdrawal Range:</Text>
                <Text style={styles.infoValue}>
                  {treatment.mlPrediction.withdrawalRange} ({treatment.mlPrediction.withdrawalDaysMin}-{treatment.mlPrediction.withdrawalDaysMax} days)
                </Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>MRL Risk:</Text>
                <View style={[
                  styles.riskBadge,
                  treatment.mlPrediction.mrlRisk === 'critical' && styles.riskBadgeCritical,
                  treatment.mlPrediction.mrlRisk === 'high' && styles.riskBadgeHigh,
                  treatment.mlPrediction.mrlRisk === 'medium' && styles.riskBadgeMedium,
                  treatment.mlPrediction.mrlRisk === 'low' && styles.riskBadgeLow,
                ]}>
                  <Text style={[
                    styles.riskText,
                    treatment.mlPrediction.mrlRisk === 'critical' && styles.riskTextCritical,
                    treatment.mlPrediction.mrlRisk === 'high' && styles.riskTextHigh,
                    treatment.mlPrediction.mrlRisk === 'medium' && styles.riskTextMedium,
                    treatment.mlPrediction.mrlRisk === 'low' && styles.riskTextLow,
                  ]}>
                    {treatment.mlPrediction.mrlRisk.toUpperCase()}
                  </Text>
                </View>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>AMU Risk:</Text>
                <View style={[
                  styles.riskBadge,
                  treatment.mlPrediction.amuRisk === 'high' && styles.riskBadgeHigh,
                  treatment.mlPrediction.amuRisk === 'medium' && styles.riskBadgeMedium,
                  treatment.mlPrediction.amuRisk === 'low' && styles.riskBadgeLow,
                ]}>
                  <Text style={[
                    styles.riskText,
                    treatment.mlPrediction.amuRisk === 'high' && styles.riskTextHigh,
                    treatment.mlPrediction.amuRisk === 'medium' && styles.riskTextMedium,
                    treatment.mlPrediction.amuRisk === 'low' && styles.riskTextLow,
                  ]}>
                    {treatment.mlPrediction.amuRisk.toUpperCase()}
                  </Text>
                </View>
              </View>
              {treatment.mlPrediction.confidence && (
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Confidence:</Text>
                  <Text style={styles.infoValue}>
                    {(treatment.mlPrediction.confidence * 100).toFixed(0)}%
                  </Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Additional Information Card */}
        {(treatment.notes || treatment.symptoms) && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons name="document-text" size={rf(24)} color="#10B981" />
              <Text style={styles.cardTitle}>Additional Information</Text>
            </View>
            <View style={styles.infoSection}>
              {treatment.notes && (
                <View style={styles.infoColumn}>
                  <Text style={styles.infoLabel}>Notes:</Text>
                  <Text style={styles.infoValueText}>{treatment.notes}</Text>
                </View>
              )}
              {treatment.symptoms && (
                <View style={styles.infoColumn}>
                  <Text style={styles.infoLabel}>Symptoms:</Text>
                  <Text style={styles.infoValueText}>{treatment.symptoms}</Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Images Card */}
        {treatment.images && treatment.images.length > 0 && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons name="images" size={rf(24)} color="#10B981" />
              <Text style={styles.cardTitle}>Attachments</Text>
            </View>
            <View style={styles.imagesContainer}>
              {treatment.images.map((image, index) => (
                <Image
                  key={index}
                  source={{ uri: image }}
                  style={styles.image}
                  resizeMode="cover"
                />
              ))}
            </View>
          </View>
        )}

        {/* Blockchain Verification Card */}
        <View style={[styles.card, styles.blockchainCard]}>
          <View style={styles.cardHeader}>
            <Ionicons 
              name={blockchainVerification?.verified ? "shield-checkmark" : "shield-outline"} 
              size={rf(24)} 
              color={blockchainVerification?.verified ? "#10B981" : "#EF4444"} 
            />
            <Text style={styles.cardTitle}>Blockchain Verification</Text>
          </View>
          <View style={styles.infoSection}>
            {verifying ? (
              <View style={styles.verifyingContainer}>
                <ActivityIndicator size="small" color="#3B82F6" />
                <Text style={styles.verifyingText}>Verifying on blockchain...</Text>
              </View>
            ) : blockchainVerification ? (
              <>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Status:</Text>
                  <View style={[
                    styles.statusBadge,
                    blockchainVerification.verified 
                      ? styles.statusBadgeVerified 
                      : styles.statusBadgeTampered
                  ]}>
                    <Text style={[
                      styles.statusText,
                      blockchainVerification.verified 
                        ? styles.statusTextVerified 
                        : styles.statusTextTampered
                    ]}>
                      {blockchainVerification.verified ? '✓ Verified' : '⚠ Tampered'}
                    </Text>
                  </View>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Message:</Text>
                  <Text style={[
                    styles.infoValue,
                    blockchainVerification.verified ? styles.verifiedText : styles.tamperedText
                  ]}>
                    {blockchainVerification.message || 'Verification complete'}
                  </Text>
                </View>
                {treatment.blockchainHash && (
                  <>
                    <View style={styles.infoColumn}>
                      <Text style={styles.infoLabel}>Blockchain Hash:</Text>
                      <TouchableOpacity onPress={copyHash} style={styles.hashContainer}>
                        <Text style={styles.hashText} numberOfLines={1}>
                          {treatment.blockchainHash}
                        </Text>
                        <Ionicons name="copy-outline" size={rf(16)} color="#3B82F6" />
                      </TouchableOpacity>
                      <Text style={styles.hashHint}>Tap to copy hash</Text>
                    </View>
                    {blockchainVerification.timestamp && (
                      <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Stored On:</Text>
                        <Text style={styles.infoValue}>
                          {new Date(blockchainVerification.timestamp).toLocaleDateString()}
                        </Text>
                      </View>
                    )}
                  </>
                )}
              </>
            ) : treatment.blockchainHash ? (
              <View style={styles.infoColumn}>
                <Text style={styles.infoLabel}>Blockchain Hash:</Text>
                <TouchableOpacity onPress={copyHash} style={styles.hashContainer}>
                  <Text style={styles.hashText} numberOfLines={1}>
                    {treatment.blockchainHash}
                  </Text>
                  <Ionicons name="copy-outline" size={rf(16)} color="#3B82F6" />
                </TouchableOpacity>
                <Text style={styles.hashHint}>Tap to copy hash</Text>
                <TouchableOpacity 
                  onPress={verifyBlockchain} 
                  style={styles.verifyButton}
                >
                  <Text style={styles.verifyButtonText}>Verify Record</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.infoColumn}>
                <Text style={styles.infoValueText}>
                  No blockchain hash found for this treatment record.
                </Text>
              </View>
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F0FDF4',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: wp(4),
    paddingVertical: hp(2),
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#D1FAE5',
    ...Theme.shadows.sm,
  },
  headerTitle: {
    fontSize: rf(20),
    fontWeight: '700',
    color: '#065F46',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: hp(2),
  },
  loadingText: {
    fontSize: rf(14),
    color: '#6c757d',
    fontWeight: '500',
  },
  errorText: {
    fontSize: rf(16),
    color: '#DC3545',
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: wp(4),
    paddingBottom: hp(4),
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: rf(16),
    padding: wp(5),
    marginBottom: hp(2),
    ...Theme.shadows.md,
    borderWidth: 1.5,
    borderColor: '#D1FAE5',
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: hp(2),
    gap: wp(2),
    paddingBottom: hp(1),
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  cardTitle: {
    fontSize: rf(18),
    fontWeight: '700',
    color: '#065F46',
  },
  infoSection: {
    gap: hp(1),
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: hp(0.75),
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  infoColumn: {
    paddingVertical: hp(0.75),
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  infoLabel: {
    fontSize: rf(14),
    color: '#6B7280',
    fontWeight: '500',
    flex: 1,
  },
  infoValue: {
    fontSize: rf(14),
    fontWeight: '600',
    color: '#1F2937',
    textAlign: 'right',
    flex: 1,
  },
  infoValueText: {
    fontSize: rf(14),
    color: '#1F2937',
    marginTop: hp(0.5),
    lineHeight: rf(20),
  },
  statusBadge: {
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.5),
    borderRadius: rf(6),
  },
  statusBadgeActive: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
  },
  statusBadgePending: {
    backgroundColor: 'rgba(251, 191, 36, 0.1)',
  },
  statusBadgeCompleted: {
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
  },
  statusText: {
    fontSize: rf(11),
    fontWeight: '700',
  },
  statusTextActive: {
    color: '#10B981',
  },
  statusTextPending: {
    color: '#FBBF24',
  },
  statusTextCompleted: {
    color: '#3B82F6',
  },
  imagesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: wp(2),
  },
  image: {
    width: wp(28),
    height: wp(28),
    borderRadius: rf(8),
  },
  mlCard: {
    borderColor: '#3B82F6',
    backgroundColor: '#EFF6FF',
  },
  mlPredictionText: {
    fontSize: rf(11),
    color: '#3B82F6',
    fontWeight: '500',
  },
  riskBadge: {
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.5),
    borderRadius: rf(6),
  },
  riskBadgeCritical: {
    backgroundColor: 'rgba(220, 38, 38, 0.1)',
  },
  riskBadgeHigh: {
    backgroundColor: 'rgba(249, 115, 22, 0.1)',
  },
  riskBadgeMedium: {
    backgroundColor: 'rgba(251, 191, 36, 0.1)',
  },
  riskBadgeLow: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
  },
  riskText: {
    fontSize: rf(11),
    fontWeight: '700',
  },
  riskTextCritical: {
    color: '#DC2626',
  },
  riskTextHigh: {
    color: '#F97316',
  },
  riskTextMedium: {
    color: '#FBBF24',
  },
  riskTextLow: {
    color: '#10B981',
  },
  blockchainCard: {
    borderColor: '#3B82F6',
    backgroundColor: '#EFF6FF',
  },
  verifyingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: hp(2),
    gap: wp(2),
  },
  verifyingText: {
    fontSize: rf(14),
    color: '#3B82F6',
    fontWeight: '500',
  },
  statusBadgeVerified: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
  },
  statusBadgeTampered: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
  },
  statusTextVerified: {
    color: '#10B981',
  },
  statusTextTampered: {
    color: '#EF4444',
  },
  verifiedText: {
    color: '#10B981',
    fontWeight: '600',
  },
  tamperedText: {
    color: '#EF4444',
    fontWeight: '600',
  },
  hashContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    padding: wp(3),
    borderRadius: rf(8),
    marginTop: hp(0.5),
    gap: wp(2),
  },
  hashText: {
    fontSize: rf(11),
    fontFamily: 'monospace',
    color: '#1F2937',
    flex: 1,
  },
  hashHint: {
    fontSize: rf(10),
    color: '#6B7280',
    marginTop: hp(0.5),
    fontStyle: 'italic',
  },
  verifyButton: {
    backgroundColor: '#3B82F6',
    paddingVertical: hp(1.5),
    paddingHorizontal: wp(4),
    borderRadius: rf(8),
    marginTop: hp(1),
    alignItems: 'center',
  },
  verifyButtonText: {
    color: '#FFFFFF',
    fontSize: rf(14),
    fontWeight: '600',
  },
});

