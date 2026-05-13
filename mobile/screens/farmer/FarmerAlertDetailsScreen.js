import React, { useMemo, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert as RNAlert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../../constants/Theme';
import { useNavigation, useRoute } from '@react-navigation/native';
import { farmerAPI } from '../../config/api';
import { wp, hp, rf } from '../../utils/responsive';

const getAlertSeverityInfo = (alert) => {
  const type = alert.type || 'warning';
  const severity = alert.severity || 'medium';

  if (type === 'violation' || severity === 'critical') {
    return { label: 'Critical Alert', color: '#EF4444', icon: 'alert-circle' };
  }

  if (type === 'warning' || severity === 'high') {
    return { label: 'Warning Alert', color: '#F97316', icon: 'warning' };
  }

  return { label: 'Information', color: '#10B981', icon: 'information-circle' };
};

// Get ML Prediction Data
const getMLPredictionData = (alert) => {
  const metadata = alert.metadata || {};
  const mlPrediction = metadata.mlPrediction || {};
  
  return {
    hasMLPrediction: !!mlPrediction.withdrawalRange || !!metadata.withdrawalRange,
    withdrawalRange: mlPrediction.withdrawalRange || metadata.withdrawalRange || null,
    withdrawalDaysMin: mlPrediction.withdrawalDaysMin || metadata.withdrawalDaysMin || null,
    withdrawalDaysMax: mlPrediction.withdrawalDaysMax || metadata.withdrawalDaysMax || null,
    withdrawalEndDate: metadata.withdrawalEndDate || null,
    mrlRisk: mlPrediction.mrlRisk || metadata.mrlRisk || null,
    amuRisk: mlPrediction.amuRisk || metadata.amuRisk || null,
    mrlLimit: metadata.mrlLimit || null,
    mrlLimitUnit: metadata.mrlLimitUnit || null,
    predictionValue: mlPrediction.predictionValue || null,
  };
};

// Get Risk Badge Info
const getRiskBadgeInfo = (riskLevel) => {
  if (!riskLevel) return null;
  
  const risk = riskLevel.toLowerCase();
  if (risk === 'critical') {
    return { label: 'Critical Risk', color: '#DC2626', bgColor: '#FEE2E2', icon: 'alert-circle' };
  }
  if (risk === 'high') {
    return { label: 'High Risk', color: '#EA580C', bgColor: '#FFEDD5', icon: 'warning' };
  }
  if (risk === 'medium') {
    return { label: 'Medium Risk', color: '#F59E0B', bgColor: '#FEF3C7', icon: 'information-circle' };
  }
  if (risk === 'low') {
    return { label: 'Low Risk', color: '#10B981', bgColor: '#D1FAE5', icon: 'checkmark-circle' };
  }
  return null;
};

const FarmerAlertDetailsScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const alert = route.params?.alert;
  const [isMarkingRead, setIsMarkingRead] = useState(false);

  // Automatically mark alert as read when viewing details
  useEffect(() => {
    const markAlertAsRead = async () => {
      if (alert && !alert.readStatus && alert._id && !isMarkingRead) {
        try {
          setIsMarkingRead(true);
          await farmerAPI.markAlertAsRead(alert._id);
          // Alert is now marked as read - it will automatically disappear from list
          // when user goes back (since only unread alerts are shown)
        } catch (error) {
          // Silently fail - don't show error to user
          console.log('Failed to mark alert as read:', error);
        } finally {
          setIsMarkingRead(false);
        }
      }
    };

    markAlertAsRead();
  }, [alert?._id, alert?.readStatus]);

  if (!alert) {
    return (
      <View style={styles.missingContainer}>
        <Text style={styles.missingText}>Alert details unavailable.</Text>
        <TouchableOpacity style={styles.backButtonLarge} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
          <Text style={styles.backButtonText}>Go back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const severityInfo = getAlertSeverityInfo(alert);
  const metadata = alert.metadata || {};
  const animal = alert.animalId || {};
  const prescription = alert.prescriptionId || {};
  const treatment = alert.treatmentId || metadata.treatment || {};
  const mlData = getMLPredictionData(alert);
  
  // Get medicine information from prescription or metadata
  const getMedicineInfo = () => {
    // First try to get from prescription medicines array
    if (prescription?.medicines && prescription.medicines.length > 0) {
      const alertMedicineName = metadata.medicine || metadata.drug;
      // Find the medicine that matches this alert
      const matchedMedicine = prescription.medicines.find(
        med => med.name?.toUpperCase() === alertMedicineName?.toUpperCase()
      ) || prescription.medicines[0]; // Fallback to first medicine
      
      return {
        name: matchedMedicine.name || 'N/A',
        dosage: matchedMedicine.dosage || 'N/A',
        frequency: matchedMedicine.frequency || 'N/A',
        duration: matchedMedicine.days ? `${matchedMedicine.days} days` : 'N/A',
        quantity: matchedMedicine.quantity || 'N/A',
        notes: matchedMedicine.notes || '',
        allMedicines: prescription.medicines, // All medicines in prescription
      };
    }
    
    // Fallback to metadata or treatment
    return {
      name: treatment.medicine || metadata.drug || metadata.medicine || metadata.medicineDetails?.name || 'N/A',
      dosage: metadata.medicineDetails?.dosage || treatment.dosage 
        ? `${treatment.dosage} ${treatment.dosageUnit || 'mg'}` 
        : metadata.dosage || 'N/A',
      frequency: metadata.medicineDetails?.frequency || treatment.frequency || metadata.frequency || 'N/A',
      duration: metadata.medicineDetails?.duration || treatment.duration 
        ? `${treatment.duration} days` 
        : metadata.duration || 'N/A',
      quantity: metadata.medicineDetails?.quantity || 'N/A',
      notes: metadata.medicineDetails?.notes || '',
      allMedicines: [],
    };
  };
  
  const medicineInfo = getMedicineInfo();
  const medicineName = medicineInfo.name;
  
  // Get full animal information
  const getAnimalInfo = () => {
    return {
      pashuAadhaarId: animal.pashuAadhaarId || 'N/A',
      animalName: animal.animalName || 'N/A',
      species: animal.species || 'N/A',
      breed: animal.breed || 'N/A',
      gender: animal.gender || 'N/A',
      weight: animal.weight ? `${animal.weight} ${animal.weightUnit || 'kg'}` : 'N/A',
      age: animal.age ? `${animal.age} ${animal.ageUnit || 'years'}` : 'N/A',
      tagId: animal.tagId || animal.earTagNumber || 'N/A',
      dateOfBirth: animal.dateOfBirth ? new Date(animal.dateOfBirth).toLocaleDateString('hi-IN') : 'N/A',
    };
  };
  
  const animalInfo = getAnimalInfo();

  // Enhanced withdrawal info with ML prediction
  const withdrawalInfo = useMemo(() => {
    const endDate = metadata.withdrawalEndDate ? new Date(metadata.withdrawalEndDate) : null;
    const startDate = metadata.withdrawalStartDate ? new Date(metadata.withdrawalStartDate) : new Date();
    
    let totalDays = null;
    if (mlData.withdrawalDaysMax) {
      totalDays = mlData.withdrawalDaysMax;
    } else if (metadata.withdrawalDays || metadata.withdrawalPeriod) {
      totalDays = metadata.withdrawalDays || metadata.withdrawalPeriod;
    } else if (endDate && startDate) {
      totalDays = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24));
    }

    let progress = 0;
    let daysRemaining = 0;
    if (endDate && startDate) {
      const today = new Date();
      const total = endDate - startDate;
      const elapsed = Math.min(Math.max(today - startDate, 0), total);
      progress = total > 0 ? Math.round((elapsed / total) * 100) : 0;
      daysRemaining = Math.ceil((endDate - today) / (1000 * 60 * 60 * 24));
    }

    return {
      startDate: startDate?.toLocaleDateString('hi-IN', { 
        day: 'numeric', 
        month: 'long', 
        year: 'numeric' 
      }) || new Date().toLocaleDateString('hi-IN'),
      endDate: endDate?.toLocaleDateString('hi-IN', { 
        day: 'numeric', 
        month: 'long', 
        year: 'numeric' 
      }) || 'N/A',
      totalDays,
      progress: Math.min(100, Math.max(0, progress)),
      daysRemaining: daysRemaining > 0 ? daysRemaining : 0,
    };
  }, [metadata, mlData]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerButton}>
          <Ionicons name="arrow-back" size={rf(22)} color={Theme.colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Alert Details</Text>
        <View style={styles.headerButton} />
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Alert Header Card */}
        <View style={styles.severityCard}>
          <View style={[styles.severityIcon, { backgroundColor: `${severityInfo.color}20` }]}>
            <Ionicons name={severityInfo.icon} size={rf(26)} color={severityInfo.color} />
          </View>
          <View style={styles.severityTextBlock}>
            <Text style={[styles.severityLabel, { color: severityInfo.color }]}>
              {alert.title || severityInfo.label}
            </Text>
            <Text style={styles.severityMessage}>{alert.message}</Text>
          </View>
        </View>

        {/* ML Model Prediction Section */}
        {mlData.hasMLPrediction && (
          <View style={styles.mlPredictionSection}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionHeaderLeft}>
                <Ionicons name="analytics" size={rf(20)} color={Theme.colors.techBlue} />
                <Text style={styles.sectionTitle}>AI Model Prediction</Text>
              </View>
              <View style={styles.mlBadge}>
                <Text style={styles.mlBadgeText}>ML Powered</Text>
              </View>
            </View>

            {/* Withdrawal Period Prediction */}
            {mlData.withdrawalRange && (
              <View style={styles.mlCard}>
                <View style={styles.mlCardHeader}>
                  <View style={[styles.mlCardIcon, { backgroundColor: '#FEF3C7' }]}>
                    <Ionicons name="timer-outline" size={rf(24)} color="#F59E0B" />
                  </View>
                  <View style={styles.mlCardContent}>
                    <Text style={styles.mlCardTitle}>Withdrawal Period (वापसी अवधि)</Text>
                    <Text style={styles.mlCardValue}>
                      {mlData.withdrawalRange.replace('_days', ' दिन')}
                    </Text>
                    {mlData.withdrawalDaysMin && mlData.withdrawalDaysMax && (
                      <Text style={styles.mlCardSubtext}>
                        Range: {mlData.withdrawalDaysMin}-{mlData.withdrawalDaysMax} days
                      </Text>
                    )}
                    {withdrawalInfo.daysRemaining > 0 && (
                      <View style={styles.daysRemainingBadge}>
                        <Text style={styles.daysRemainingText}>
                          {withdrawalInfo.daysRemaining} दिन बाकी
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
              </View>
            )}

            {/* MRL Risk Prediction */}
            {mlData.mrlRisk && getRiskBadgeInfo(mlData.mrlRisk) && (
              <View style={styles.mlCard}>
                <View style={styles.mlCardHeader}>
                  <View style={[styles.mlCardIcon, { backgroundColor: `${getRiskBadgeInfo(mlData.mrlRisk).bgColor}` }]}>
                    <Ionicons name="flask-outline" size={rf(24)} color={getRiskBadgeInfo(mlData.mrlRisk).color} />
                  </View>
                  <View style={styles.mlCardContent}>
                    <Text style={styles.mlCardTitle}>MRL Risk (अवशेष स्तर जोखिम)</Text>
                    <View style={[styles.riskBadge, { backgroundColor: getRiskBadgeInfo(mlData.mrlRisk).bgColor }]}>
                      <Ionicons 
                        name={getRiskBadgeInfo(mlData.mrlRisk).icon} 
                        size={rf(16)} 
                        color={getRiskBadgeInfo(mlData.mrlRisk).color} 
                      />
                      <Text style={[styles.riskBadgeText, { color: getRiskBadgeInfo(mlData.mrlRisk).color }]}>
                        {getRiskBadgeInfo(mlData.mrlRisk).label}
                      </Text>
                    </View>
                    {mlData.mrlLimit && (
                      <Text style={styles.mlCardSubtext}>
                        Safe Limit: {mlData.mrlLimit} {mlData.mrlLimitUnit || 'mg/kg'}
                      </Text>
                    )}
                    <Text style={styles.mlCardDescription}>
                      Maximum Residue Limit risk level predicted by AI model. Higher risk requires longer withdrawal period.
                    </Text>
                  </View>
                </View>
              </View>
            )}

            {/* AMU Risk Prediction */}
            {mlData.amuRisk && getRiskBadgeInfo(mlData.amuRisk) && (
              <View style={styles.mlCard}>
                <View style={styles.mlCardHeader}>
                  <View style={[styles.mlCardIcon, { backgroundColor: `${getRiskBadgeInfo(mlData.amuRisk).bgColor}` }]}>
                    <Ionicons name="medical-outline" size={rf(24)} color={getRiskBadgeInfo(mlData.amuRisk).color} />
                  </View>
                  <View style={styles.mlCardContent}>
                    <Text style={styles.mlCardTitle}>AMU Risk (एंटीमाइक्रोबियल उपयोग जोखिम)</Text>
                    <View style={[styles.riskBadge, { backgroundColor: getRiskBadgeInfo(mlData.amuRisk).bgColor }]}>
                      <Ionicons 
                        name={getRiskBadgeInfo(mlData.amuRisk).icon} 
                        size={rf(16)} 
                        color={getRiskBadgeInfo(mlData.amuRisk).color} 
                      />
                      <Text style={[styles.riskBadgeText, { color: getRiskBadgeInfo(mlData.amuRisk).color }]}>
                        {getRiskBadgeInfo(mlData.amuRisk).label}
                      </Text>
                    </View>
                    <Text style={styles.mlCardDescription}>
                      Antimicrobial Use risk detected. This treatment may contribute to antimicrobial resistance. Follow withdrawal period strictly.
                    </Text>
                  </View>
                </View>
              </View>
            )}
          </View>
        )}

        {/* Withdrawal Timeline */}
        {withdrawalInfo.endDate !== 'N/A' && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Ionicons name="calendar-outline" size={rf(18)} color="#DC2626" />
              <Text style={styles.sectionTitle}>Withdrawal Timeline</Text>
            </View>
            <View style={styles.withdrawalCard}>
              <View style={styles.withdrawalDates}>
                <View style={styles.dateBox}>
                  <Text style={styles.dateLabel}>Start Date</Text>
                  <Text style={styles.dateValue}>{withdrawalInfo.startDate}</Text>
                </View>
                <View style={styles.arrowContainer}>
                  <Ionicons name="arrow-forward" size={rf(20)} color={Theme.colors.textSecondary} />
                </View>
                <View style={styles.dateBox}>
                  <Text style={styles.dateLabel}>End Date</Text>
                  <Text style={[styles.dateValue, styles.endDateValue]}>{withdrawalInfo.endDate}</Text>
                </View>
              </View>
              
              {withdrawalInfo.totalDays && (
                <View style={styles.progressContainer}>
                  <View style={styles.progressHeader}>
                    <Text style={styles.progressLabel}>Withdrawal Progress</Text>
                    <Text style={styles.progressPercent}>{withdrawalInfo.progress}%</Text>
                  </View>
                  <View style={styles.progressTrack}>
                    <View 
                      style={[
                        styles.progressFill, 
                        { 
                          width: `${withdrawalInfo.progress}%`,
                          backgroundColor: withdrawalInfo.progress >= 100 ? '#10B981' : '#DC2626'
                        }
                      ]} 
                    />
                  </View>
                  <View style={styles.progressFooter}>
                    <Text style={styles.progressText}>
                      {withdrawalInfo.daysRemaining > 0 
                        ? `${withdrawalInfo.daysRemaining} दिन बाकी (${withdrawalInfo.totalDays} दिन का withdrawal period)`
                        : `Withdrawal period completed (${withdrawalInfo.totalDays} दिन)`}
                    </Text>
                  </View>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Prescription Information */}
        {prescription?.disease && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Ionicons name="document-text-outline" size={rf(18)} color="#8B5CF6" />
              <Text style={styles.sectionTitle}>Prescription Details</Text>
            </View>
            <View style={styles.infoCard}>
              <InfoRow label="Disease" value={prescription.disease || 'N/A'} highlight />
              {prescription.symptoms && prescription.symptoms.length > 0 && (
                <InfoRow 
                  label="Symptoms" 
                  value={Array.isArray(prescription.symptoms) 
                    ? prescription.symptoms.join(', ') 
                    : prescription.symptoms} 
                />
              )}
              {prescription.diagnosis && (
                <InfoRow label="Diagnosis" value={prescription.diagnosis} />
              )}
              {prescription.vetId?.name && (
                <InfoRow label="Prescribed By" value={prescription.vetId.name} />
              )}
            </View>
          </View>
        )}

        {/* Medicine Information */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="medical-outline" size={rf(18)} color="#1D4ED8" />
            <Text style={styles.sectionTitle}>Medicine Information</Text>
          </View>
          <View style={styles.infoCard}>
            <InfoRow label="Medicine Name" value={medicineInfo.name} highlight />
            <InfoRow label="Dosage" value={medicineInfo.dosage} />
            <InfoRow label="Frequency" value={medicineInfo.frequency} />
            <InfoRow label="Duration" value={medicineInfo.duration} />
            {medicineInfo.quantity !== 'N/A' && (
              <InfoRow label="Quantity" value={medicineInfo.quantity.toString()} />
            )}
            {medicineInfo.notes && (
              <View style={styles.notesContainer}>
                <Text style={styles.notesLabel}>Notes:</Text>
                <Text style={styles.notesText}>{medicineInfo.notes}</Text>
              </View>
            )}
          </View>
          
          {/* Show all medicines if prescription has multiple */}
          {medicineInfo.allMedicines && medicineInfo.allMedicines.length > 1 && (
            <View style={styles.allMedicinesCard}>
              <Text style={styles.allMedicinesTitle}>
                All Medicines in Prescription ({medicineInfo.allMedicines.length})
              </Text>
              {medicineInfo.allMedicines.map((med, index) => (
                <View key={index} style={styles.medicineItem}>
                  <View style={styles.medicineItemHeader}>
                    <Text style={styles.medicineItemName}>
                      {index + 1}. {med.name}
                    </Text>
                    {med.name?.toUpperCase() === medicineName?.toUpperCase() && (
                      <View style={styles.currentMedicineBadge}>
                        <Text style={styles.currentMedicineBadgeText}>Current Alert</Text>
                      </View>
                    )}
                  </View>
                  <View style={styles.medicineItemDetails}>
                    <Text style={styles.medicineItemDetail}>
                      {med.dosage} • {med.frequency} • {med.days} days
                    </Text>
                    {med.quantity && (
                      <Text style={styles.medicineItemDetail}>
                        Quantity: {med.quantity}
                      </Text>
                    )}
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Animal Information */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="paw-outline" size={rf(18)} color="#059669" />
            <Text style={styles.sectionTitle}>Animal Information</Text>
          </View>
          <View style={styles.infoCard}>
            <InfoRow label="Pashu Aadhaar ID" value={animalInfo.pashuAadhaarId} highlight />
            {animalInfo.animalName !== 'N/A' && (
              <InfoRow label="Animal Name" value={animalInfo.animalName} />
            )}
            <InfoRow label="Species" value={animalInfo.species} />
            <InfoRow label="Breed" value={animalInfo.breed} />
            {animalInfo.gender !== 'N/A' && animalInfo.gender !== 'unknown' && (
              <InfoRow label="Gender" value={animalInfo.gender} />
            )}
            <InfoRow label="Weight" value={animalInfo.weight} />
            {animalInfo.age !== 'N/A' && (
              <InfoRow label="Age" value={animalInfo.age} />
            )}
            {animalInfo.tagId !== 'N/A' && (
              <InfoRow label="Tag ID" value={animalInfo.tagId} />
            )}
            {animalInfo.dateOfBirth !== 'N/A' && (
              <InfoRow label="Date of Birth" value={animalInfo.dateOfBirth} />
            )}
          </View>
        </View>

        {/* Action Required */}
        {alert.actionRequired && (
          <View style={styles.actionRequiredSection}>
            <View style={styles.actionRequiredHeader}>
              <Ionicons name="warning" size={rf(20)} color="#F59E0B" />
              <Text style={styles.actionRequiredTitle}>Action Required</Text>
            </View>
            <View style={styles.actionRequiredContent}>
              <Text style={styles.actionRequiredText}>
                ⚠️ कृपया ध्यान दें:
              </Text>
              <Text style={styles.actionRequiredPoint}>
                • दूध या मांस बेचने से पहले withdrawal period पूरा होने का इंतजार करें
              </Text>
              <Text style={styles.actionRequiredPoint}>
                • Withdrawal period: {mlData.withdrawalDaysMax || withdrawalInfo.totalDays || 'N/A'} दिन
              </Text>
              <Text style={styles.actionRequiredPoint}>
                • End date: {withdrawalInfo.endDate}
              </Text>
              {mlData.mrlRisk === 'critical' || mlData.mrlRisk === 'high' && (
                <Text style={[styles.actionRequiredPoint, { color: '#DC2626', fontWeight: '700' }]}>
                  • High MRL risk detected - Strictly follow withdrawal period
                </Text>
              )}
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const InfoRow = ({ label, value, highlight = false }) => (
  <View style={[styles.infoRow, highlight && styles.infoRowHighlight]}>
    <Text style={styles.infoLabel}>{label}</Text>
    <Text style={[styles.infoValue, highlight && styles.infoValueHighlight]}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.backgroundLight,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: wp(4),
    paddingVertical: hp(2),
    backgroundColor: Theme.colors.background,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border,
  },
  headerButton: {
    width: wp(10),
    height: wp(10),
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: rf(18),
    fontWeight: '700',
    color: Theme.colors.textPrimary,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: wp(4),
    paddingBottom: hp(4),
    gap: hp(2),
  },
  severityCard: {
    flexDirection: 'row',
    gap: wp(4),
    backgroundColor: '#FFFFFF',
    padding: wp(4),
    borderRadius: rf(16),
    ...Theme.shadows.md,
  },
  severityIcon: {
    width: wp(12),
    height: wp(12),
    borderRadius: wp(6),
    justifyContent: 'center',
    alignItems: 'center',
  },
  severityTextBlock: {
    flex: 1,
  },
  severityLabel: {
    fontSize: rf(16),
    fontWeight: '700',
    marginBottom: hp(0.5),
  },
  severityMessage: {
    fontSize: rf(14),
    color: Theme.colors.textSecondary,
    lineHeight: rf(20),
  },
  section: {
    backgroundColor: '#FFFFFF',
    padding: wp(4),
    borderRadius: rf(16),
    ...Theme.shadows.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
    marginBottom: hp(1.5),
  },
  sectionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
    flex: 1,
  },
  sectionTitle: {
    fontSize: rf(16),
    fontWeight: '700',
    color: Theme.colors.textPrimary,
  },
  mlPredictionSection: {
    backgroundColor: '#F0F9FF',
    padding: wp(4),
    borderRadius: rf(16),
    borderWidth: 2,
    borderColor: '#E0F2FE',
    ...Theme.shadows.md,
  },
  mlBadge: {
    backgroundColor: Theme.colors.techBlue,
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.5),
    borderRadius: rf(8),
  },
  mlBadgeText: {
    color: '#FFFFFF',
    fontSize: rf(10),
    fontWeight: '700',
  },
  mlCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: rf(12),
    padding: wp(4),
    marginBottom: hp(1.5),
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  mlCardHeader: {
    flexDirection: 'row',
    gap: wp(3),
  },
  mlCardIcon: {
    width: wp(12),
    height: wp(12),
    borderRadius: wp(6),
    justifyContent: 'center',
    alignItems: 'center',
  },
  mlCardContent: {
    flex: 1,
  },
  mlCardTitle: {
    fontSize: rf(14),
    fontWeight: '600',
    color: Theme.colors.textPrimary,
    marginBottom: hp(0.5),
  },
  mlCardValue: {
    fontSize: rf(20),
    fontWeight: '700',
    color: '#F59E0B',
    marginBottom: hp(0.3),
  },
  mlCardSubtext: {
    fontSize: rf(12),
    color: Theme.colors.textSecondary,
    marginTop: hp(0.3),
  },
  mlCardDescription: {
    fontSize: rf(12),
    color: Theme.colors.textSecondary,
    marginTop: hp(0.5),
    lineHeight: rf(18),
  },
  riskBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(1.5),
    alignSelf: 'flex-start',
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.5),
    borderRadius: rf(8),
    marginTop: hp(0.3),
  },
  riskBadgeText: {
    fontSize: rf(12),
    fontWeight: '700',
  },
  daysRemainingBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.5),
    borderRadius: rf(8),
    marginTop: hp(0.5),
  },
  daysRemainingText: {
    fontSize: rf(12),
    fontWeight: '700',
    color: '#92400E',
  },
  withdrawalCard: {
    gap: hp(1.5),
  },
  withdrawalDates: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: hp(1),
  },
  dateBox: {
    flex: 1,
  },
  dateLabel: {
    fontSize: rf(12),
    color: Theme.colors.textSecondary,
    marginBottom: hp(0.3),
  },
  dateValue: {
    fontSize: rf(15),
    fontWeight: '600',
    color: Theme.colors.textPrimary,
  },
  endDateValue: {
    color: '#DC2626',
    fontWeight: '700',
  },
  arrowContainer: {
    paddingHorizontal: wp(2),
  },
  progressContainer: {
    marginTop: hp(1),
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: hp(0.5),
  },
  progressLabel: {
    fontSize: rf(13),
    fontWeight: '600',
    color: Theme.colors.textPrimary,
  },
  progressPercent: {
    fontSize: rf(13),
    fontWeight: '700',
    color: '#DC2626',
  },
  progressTrack: {
    width: '100%',
    height: hp(1.5),
    borderRadius: hp(0.75),
    backgroundColor: '#E5E7EB',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: hp(0.75),
  },
  progressFooter: {
    marginTop: hp(0.5),
  },
  progressText: {
    fontSize: rf(12),
    color: Theme.colors.textSecondary,
    lineHeight: rf(18),
  },
  infoCard: {
    gap: hp(1),
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: hp(0.5),
  },
  infoRowHighlight: {
    backgroundColor: '#F9FAFB',
    padding: wp(3),
    borderRadius: rf(8),
    marginHorizontal: wp(-1),
  },
  infoLabel: {
    fontSize: rf(13),
    color: Theme.colors.textSecondary,
    flex: 1,
  },
  infoValue: {
    fontSize: rf(14),
    fontWeight: '600',
    color: Theme.colors.textPrimary,
    flex: 1,
    textAlign: 'right',
  },
  infoValueHighlight: {
    fontSize: rf(15),
    fontWeight: '700',
    color: Theme.colors.techBlue,
  },
  actionRequiredSection: {
    backgroundColor: '#FFFBEB',
    padding: wp(4),
    borderRadius: rf(16),
    borderLeftWidth: 4,
    borderLeftColor: '#F59E0B',
    ...Theme.shadows.sm,
  },
  actionRequiredHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
    marginBottom: hp(1),
  },
  actionRequiredTitle: {
    fontSize: rf(16),
    fontWeight: '700',
    color: '#92400E',
  },
  actionRequiredContent: {
    gap: hp(0.8),
  },
  actionRequiredText: {
    fontSize: rf(14),
    fontWeight: '700',
    color: '#92400E',
  },
  actionRequiredPoint: {
    fontSize: rf(13),
    color: '#78350F',
    lineHeight: rf(20),
  },
  missingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: wp(6),
    gap: hp(2),
  },
  missingText: {
    fontSize: rf(15),
    color: Theme.colors.textSecondary,
    textAlign: 'center',
  },
  backButtonLarge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Theme.colors.techBlue,
    paddingHorizontal: wp(5),
    paddingVertical: hp(1.2),
    borderRadius: rf(10),
  },
  backButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  notesContainer: {
    marginTop: hp(1),
    padding: wp(3),
    backgroundColor: '#F9FAFB',
    borderRadius: rf(8),
  },
  notesLabel: {
    fontSize: rf(12),
    fontWeight: '600',
    color: Theme.colors.textSecondary,
    marginBottom: hp(0.3),
  },
  notesText: {
    fontSize: rf(13),
    color: Theme.colors.textPrimary,
    lineHeight: rf(18),
  },
  allMedicinesCard: {
    marginTop: hp(1.5),
    padding: wp(3),
    backgroundColor: '#F0F9FF',
    borderRadius: rf(12),
    borderWidth: 1,
    borderColor: '#E0F2FE',
  },
  allMedicinesTitle: {
    fontSize: rf(14),
    fontWeight: '700',
    color: Theme.colors.textPrimary,
    marginBottom: hp(1),
  },
  medicineItem: {
    padding: wp(3),
    backgroundColor: '#FFFFFF',
    borderRadius: rf(8),
    marginBottom: hp(0.8),
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  medicineItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: hp(0.5),
  },
  medicineItemName: {
    fontSize: rf(14),
    fontWeight: '700',
    color: Theme.colors.textPrimary,
    flex: 1,
  },
  currentMedicineBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: wp(2),
    paddingVertical: hp(0.3),
    borderRadius: rf(6),
  },
  currentMedicineBadgeText: {
    fontSize: rf(10),
    fontWeight: '700',
    color: '#92400E',
  },
  medicineItemDetails: {
    gap: hp(0.3),
  },
  medicineItemDetail: {
    fontSize: rf(12),
    color: Theme.colors.textSecondary,
  },
});

export default FarmerAlertDetailsScreen;
