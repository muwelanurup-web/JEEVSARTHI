import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Theme } from '../../constants/Theme';
import { wp, hp, rf } from '../../utils/responsive';

export default function ChemistFarmerHealthCardScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { farmer, farmerProfile, animals = [], prescriptions = [] } = route.params || {};

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const asText = (value, fallback = 'N/A') => {
    if (value === undefined || value === null) return fallback;
    if (typeof value === 'string' || typeof value === 'number') return String(value);
    if (typeof value === 'object') {
      if (value.name) return String(value.name);
      if (value.phone) return String(value.phone);
      if (value.id) return String(value.id);
    }
    return fallback;
  };

  if (!farmer) {
    return (
      <View style={styles.container}>
        <LinearGradient
          colors={['#2E7D32', '#1976D2']}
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
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle-outline" size={rf(48)} color={Theme.colors.textSecondary} />
          <Text style={styles.errorText}>Farmer information not found</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#2E7D32', '#1976D2']}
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
        {/* Farmer Information Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="person-outline" size={rf(20)} color={Theme.colors.primaryGreen} />
            <Text style={styles.cardTitle}>Farmer Information</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Name:</Text>
            <Text style={styles.infoValue}>{asText(farmer.name)}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Phone:</Text>
            <Text style={styles.infoValue}>{asText(farmer.phone)}</Text>
          </View>
          {farmerProfile && (
            <>
              {farmerProfile.state && (
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>State:</Text>
                  <Text style={styles.infoValue}>{asText(farmerProfile.state)}</Text>
                </View>
              )}
              {farmerProfile.district && (
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>District:</Text>
                  <Text style={styles.infoValue}>{asText(farmerProfile.district)}</Text>
                </View>
              )}
              {farmerProfile.village && (
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Village:</Text>
                  <Text style={styles.infoValue}>{asText(farmerProfile.village)}</Text>
                </View>
              )}
            </>
          )}
        </View>

        {/* Registered Animals Section */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="paw-outline" size={rf(20)} color={Theme.colors.primaryGreen} />
            <Text style={styles.cardTitle}>Registered Animals ({animals.length})</Text>
          </View>
          {animals.length > 0 ? (
            animals.map((animal, index) => (
              <View key={animal._id || index} style={styles.animalItem}>
                <View style={styles.animalInfo}>
                  <Text style={styles.animalName}>{asText(animal.animalName || animal.name)}</Text>
                  <Text style={styles.animalDetails}>
                    {asText(animal.species)} - {asText(animal.breed)}
                  </Text>
                  <Text style={styles.animalId}>ID: {asText(animal.tagId || animal.pashuAadhaarId)}</Text>
                </View>
                {animal.photo && (
                  <Image source={{ uri: animal.photo }} style={styles.animalPhoto} />
                )}
              </View>
            ))
          ) : (
            <Text style={styles.emptyText}>No animals registered</Text>
          )}
        </View>

        {/* Prescriptions Section */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="document-text-outline" size={rf(20)} color={Theme.colors.primaryGreen} />
            <Text style={styles.cardTitle}>Pending Prescriptions ({prescriptions.length})</Text>
          </View>
          {prescriptions.length > 0 ? (
            prescriptions.map((prescription, index) => (
              <TouchableOpacity
                key={prescription._id || index}
                style={styles.prescriptionItem}
                onPress={() => {
                  navigation.navigate('PrescriptionDetail', {
                    prescriptionId: prescription._id,
                  });
                }}
              >
                <View style={styles.prescriptionHeader}>
                  <View style={styles.prescriptionInfo}>
                    <Text style={styles.animalName}>
                      {asText(prescription.animalId?.animalName || prescription.animalId?.name)}
                    </Text>
                    <Text style={styles.vetName}>By: {asText(prescription.vetId?.name)}</Text>
                    <Text style={styles.dateText}>{formatDate(prescription.createdAt)}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={rf(20)} color={Theme.colors.textSecondary} />
                </View>
                {prescription.disease && (
                  <View style={styles.diseaseContainer}>
                    <Ionicons name="bug-outline" size={rf(14)} color="#EF4444" />
                    <Text style={styles.diseaseText}>{prescription.disease}</Text>
                  </View>
                )}
                {prescription.medicines && prescription.medicines.length > 0 && (
                  <View style={styles.medicinesContainer}>
                    <Text style={styles.medicinesLabel}>Medicines:</Text>
                    {prescription.medicines.slice(0, 3).map((medicine, mIndex) => (
                      <Text key={mIndex} style={styles.medicineText}>
                        • {medicine.name} {medicine.dosage} ({medicine.days} days)
                      </Text>
                    ))}
                    {prescription.medicines.length > 3 && (
                      <Text style={styles.moreMedicines}>+{prescription.medicines.length - 3} more</Text>
                    )}
                  </View>
                )}
                <TouchableOpacity
                  style={styles.dispenseButton}
                  onPress={(e) => {
                    e.stopPropagation();
                    navigation.navigate('ChemistPrescriptionList', {
                      animal: prescription.animalId,
                      farmer: farmer,
                      prescriptions: [prescription],
                    });
                  }}
                >
                  <Text style={styles.dispenseButtonText}>DISPENSE</Text>
                </TouchableOpacity>
              </TouchableOpacity>
            ))
          ) : (
            <Text style={styles.emptyText}>No pending prescriptions</Text>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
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
    fontSize: rf(18),
    fontWeight: 'bold',
    color: '#FFFFFF',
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
    borderRadius: rf(12),
    padding: wp(4),
    marginBottom: hp(2),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
    marginBottom: hp(2),
    paddingBottom: hp(1),
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  cardTitle: {
    fontSize: rf(16),
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: hp(0.5),
  },
  infoLabel: {
    fontSize: rf(14),
    color: Theme.colors.textSecondary,
    fontWeight: '600',
  },
  infoValue: {
    fontSize: rf(14),
    color: Theme.colors.textPrimary,
    flex: 1,
    textAlign: 'right',
  },
  animalItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: hp(1),
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  animalInfo: {
    flex: 1,
  },
  animalName: {
    fontSize: rf(15),
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
    marginBottom: hp(0.25),
  },
  animalDetails: {
    fontSize: rf(13),
    color: Theme.colors.textSecondary,
    marginBottom: hp(0.25),
  },
  animalId: {
    fontSize: rf(12),
    color: Theme.colors.textSecondary,
  },
  animalPhoto: {
    width: wp(15),
    height: wp(15),
    borderRadius: rf(8),
  },
  prescriptionItem: {
    padding: wp(3),
    marginBottom: hp(1.5),
    backgroundColor: '#F9FAFB',
    borderRadius: rf(8),
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  prescriptionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: hp(1),
  },
  prescriptionInfo: {
    flex: 1,
  },
  vetName: {
    fontSize: rf(13),
    color: Theme.colors.textSecondary,
    marginTop: hp(0.25),
  },
  dateText: {
    fontSize: rf(12),
    color: Theme.colors.textSecondary,
    marginTop: hp(0.25),
  },
  diseaseContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
    marginBottom: hp(1),
    paddingVertical: hp(0.5),
    paddingHorizontal: wp(2),
    backgroundColor: '#FFF5F5',
    borderRadius: rf(6),
    alignSelf: 'flex-start',
  },
  diseaseText: {
    fontSize: rf(12),
    color: '#EF4444',
    fontWeight: '600',
  },
  medicinesContainer: {
    marginBottom: hp(1),
  },
  medicinesLabel: {
    fontSize: rf(12),
    fontWeight: '600',
    color: Theme.colors.textPrimary,
    marginBottom: hp(0.5),
  },
  medicineText: {
    fontSize: rf(11),
    color: Theme.colors.textSecondary,
    marginLeft: wp(1),
    marginBottom: hp(0.25),
  },
  moreMedicines: {
    fontSize: rf(11),
    color: Theme.colors.primaryGreen,
    fontStyle: 'italic',
    marginLeft: wp(1),
  },
  dispenseButton: {
    backgroundColor: Theme.colors.primaryGreen,
    paddingVertical: hp(1),
    borderRadius: rf(8),
    alignItems: 'center',
    marginTop: hp(0.5),
  },
  dispenseButtonText: {
    color: '#FFFFFF',
    fontSize: rf(13),
    fontWeight: '600',
  },
  emptyText: {
    fontSize: rf(14),
    color: Theme.colors.textSecondary,
    textAlign: 'center',
    paddingVertical: hp(2),
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: wp(8),
  },
  errorText: {
    fontSize: rf(16),
    color: Theme.colors.textSecondary,
    marginTop: hp(2),
    textAlign: 'center',
  },
});

