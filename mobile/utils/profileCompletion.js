/**
 * Profile Completion Utility
 * Checks if farmer/vet profile is complete before allowing access to features
 */

import { farmerAPI, vetAPI } from '../config/api';

/**
 * Check if farmer profile is complete
 * Required fields: fullName, mobileNumber, state, district, village
 */
export const isFarmerProfileComplete = (profile) => {
  if (!profile) return false;
  
  const requiredFields = [
    'fullName',
    'mobileNumber',
    'state',
    'district',
    'village',
  ];
  
  return requiredFields.every(field => {
    const value = profile[field];
    return value && value.trim().length > 0;
  });
};

/**
 * Check if vet profile is complete
 * Required fields: name, mobile, registrationNumber, clinicName, clinicAddress
 */
export const isVetProfileComplete = (profile) => {
  if (!profile) return false;
  
  const requiredFields = [
    'name',
    'mobile',
    'registrationNumber',
    'clinicName',
    'clinicAddress',
  ];
  
  return requiredFields.every(field => {
    const value = profile[field];
    return value && value.trim().length > 0;
  });
};

/**
 * Get missing fields for farmer profile
 */
export const getMissingFarmerFields = (profile) => {
  if (!profile) return ['Profile not loaded'];
  
  const requiredFields = {
    fullName: 'Full Name',
    mobileNumber: 'Mobile Number',
    state: 'State',
    district: 'District',
    village: 'Village',
  };
  
  const missing = [];
  Object.keys(requiredFields).forEach(field => {
    const value = profile[field];
    if (!value || value.trim().length === 0) {
      missing.push(requiredFields[field]);
    }
  });
  
  return missing;
};

/**
 * Get missing fields for vet profile
 */
export const getMissingVetFields = (profile) => {
  if (!profile) return ['Profile not loaded'];
  
  const requiredFields = {
    name: 'Name',
    mobile: 'Mobile Number',
    registrationNumber: 'Registration Number',
    clinicName: 'Clinic Name',
    clinicAddress: 'Clinic Address',
  };
  
  const missing = [];
  Object.keys(requiredFields).forEach(field => {
    const value = profile[field];
    if (!value || value.trim().length === 0) {
      missing.push(requiredFields[field]);
    }
  });
  
  return missing;
};

/**
 * Check profile completion and return result
 * Used in screens before allowing access to features
 */
export const checkProfileCompletion = async (userRole) => {
  try {
    if (userRole === 'farmer') {
      const response = await farmerAPI.getProfile();
      if (response.data.success) {
        const profile = response.data.data;
        const isComplete = isFarmerProfileComplete(profile);
        return {
          isComplete,
          profile,
          missingFields: isComplete ? [] : getMissingFarmerFields(profile),
        };
      }
    } else if (userRole === 'vet') {
      const response = await vetAPI.getProfile();
      if (response.data.success) {
        const profile = response.data.data;
        const isComplete = isVetProfileComplete(profile);
        return {
          isComplete,
          profile,
          missingFields: isComplete ? [] : getMissingVetFields(profile),
        };
      }
    }
    
    return {
      isComplete: false,
      profile: null,
      missingFields: ['Unable to load profile'],
    };
  } catch (error) {
    console.error('Error checking profile completion:', error);
    return {
      isComplete: false,
      profile: null,
      missingFields: ['Error loading profile'],
    };
  }
};

