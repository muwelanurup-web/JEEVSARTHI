import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Image, Alert } from 'react-native';
import { Theme } from '../../constants/Theme';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { Button } from '../../components/common/Button';
import { wp, hp, rf } from '../../utils/responsive';
import { Ionicons } from '@expo/vector-icons';
import { authAPI } from '../../config/api';
import * as SecureStore from 'expo-secure-store';
import * as IdentityService from '../../services/IdentityService';

export default function RoleSelectionScreen({ route }) {
  const navigation = useNavigation();
  const { user, updateUserRole, googleAuth, phoneLogin } = useAuth();
  const { t } = useLanguage();
  const [selectedRole, setSelectedRole] = useState(null);
  const [loading, setLoading] = useState(false);
  
  // Check if coming from Google signup
  const googleAuthData = route?.params?.googleAuthData;
  // Check if coming from DID signup or DID login
  const fromDIDSignup = route?.params?.fromDIDSignup;
  const fromDIDLogin = route?.params?.fromDIDLogin;
  const didData = route?.params;

  const handleRoleSelect = (role) => {
    setSelectedRole(role);
  };

  const handleContinue = async () => {
    if (!selectedRole) {
      return;
    }

    setLoading(true);
    try {
      // If coming from DID signup or DID login (user hasn't selected role yet)
      if ((fromDIDSignup || fromDIDLogin) && didData?.did) {
        console.log('🔄 Updating role for DID user...', {
          did: didData.did,
          selectedRole: selectedRole,
        });
        
        // Normalize role to lowercase
        const normalizedRole = selectedRole?.toLowerCase()?.trim();
        console.log('🔄 Normalized role:', normalizedRole);
        
        // Update role on backend
        const response = await authAPI.didUpdateRole({
          did: didData.did,
          role: normalizedRole,
        });
        
        console.log('🔄 DID update role response:', response.data);
        
        const { data } = response.data;
        
        if (data && data.token && data.user) {
          // Save token and user data
          // Ensure token and user are strings before saving
          const tokenString = typeof data.token === 'string' ? data.token : String(data.token || '');
          const userString = typeof data.user === 'string' ? data.user : JSON.stringify(data.user || {});
          
          console.log('🔑 Saving token and user:', {
            tokenLength: tokenString.length,
            userRole: data.user?.role,
          });
          
          await SecureStore.setItemAsync('token', tokenString);
          await SecureStore.setItemAsync('user', userString);
          
          // Verify token was saved
          const savedToken = await SecureStore.getItemAsync('token');
          const savedUser = await SecureStore.getItemAsync('user');
          console.log('✅ Token saved verification:', {
            tokenPresent: !!savedToken,
            userPresent: !!savedUser,
            userRole: savedUser ? JSON.parse(savedUser)?.role : null,
          });
          
          // Update auth context
          await phoneLogin({
            token: data.token,
            user: data.user,
          });
          
          // Navigate to location permission for all roles (including chemist)
          // Location permission is required for all users
          console.log('✅ RoleSelection (DID): Role updated successfully, navigating to LocationPermission');
          navigation.replace('LocationPermission');
        } else {
          console.error('❌ DID update role failed:', {
            hasData: !!data,
            hasToken: !!data?.token,
            hasUser: !!data?.user,
            response: response.data,
          });
          Alert.alert(t('common.error'), 'Failed to update role. Please try again.');
        }
      }
      // If coming from Google signup, authenticate with Google first
      else if (googleAuthData) {
        const googleAuthResult = await googleAuth(googleAuthData, selectedRole);
        
        if (googleAuthResult.success) {
          // Google signup successful, navigate to location permission
          navigation.replace('LocationPermission');
        } else {
          Alert.alert(t('common.error'), googleAuthResult.error || t('auth.googleSignupFailed'));
        }
      } else {
        // Regular signup flow - just update role locally
        console.log('🔄 RoleSelection: Regular signup flow, selected role:', selectedRole);
        
        if (!selectedRole) {
          Alert.alert(t('common.error'), 'Please select a role');
          setLoading(false);
          return;
        }
        
        const result = await updateUserRole(selectedRole);
        
        console.log('🔄 RoleSelection: updateUserRole result:', result);
        
        if (result.success) {
          console.log('✅ RoleSelection: Role updated successfully, navigating to LocationPermission');
          // Small delay to ensure state is saved
          setTimeout(() => {
            navigation.replace('LocationPermission');
          }, 100);
        } else {
          console.error('❌ RoleSelection: Failed to update role:', result.error);
          Alert.alert(t('common.error'), result.error || t('profile.updateRoleFailed'));
          setLoading(false);
        }
      }
    } catch (error) {
      console.error('Error in continue:', error);
      Alert.alert(t('common.error'), error.response?.data?.message || error.message || t('auth.errorOccurred'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView 
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>{t('auth.chooseYourRole')}</Text>
        <Text style={styles.subtitle}>{t('auth.selectProfession')}</Text>
      </View>

      {/* Role Selection Cards */}
      <View style={styles.rolesContainer}>
        {/* Farmer Card */}
        <TouchableOpacity
          style={[
            styles.roleCard,
            selectedRole === 'farmer' && styles.roleCardSelected,
            selectedRole === 'farmer' && styles.farmerCardSelected,
          ]}
          onPress={() => handleRoleSelect('farmer')}
          activeOpacity={0.9}
        >
          {/* Check Icon */}
          <View
            style={[
              styles.checkIconContainer,
              selectedRole === 'farmer' && styles.checkIconContainerSelected,
              selectedRole === 'farmer' && styles.farmerCheckIconSelected,
            ]}
          >
            {selectedRole === 'farmer' && (
              <Ionicons name="checkmark" size={rf(16)} color="#FFFFFF" />
            )}
          </View>

          <View style={styles.cardContent}>
            {/* Image/Icon */}
            <View style={styles.imageContainer}>
              <Image
                source={{
                  uri: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDC88MIPt0TBvSujHt7oupPd0rnQMP5SxkMw1T8zMrYEAMk4peauA5kcy119D-8q7-c_MWzzGLdUpFIEu9gDIKlxTsPoMX3LqcD0jMn7U9ekFna4fn-zZ63CDNCpm8ymVIluLOI6DjU05u2BGaAJS9vACeZovdlSgfAeKGhkXcLja0LkOeItO1qic_VpHleHASyRCIQzpD4YhK-nU10y2hwUdAH1sUFMkEPjZ5V9LDRMv5A-Fza0-RLmORmN6UxPNfM51f0m5S9pok',
                }}
                style={styles.roleImage}
                resizeMode="contain"
              />
            </View>

            {/* Text Content */}
            <View style={styles.textContainer}>
              <Text style={styles.roleTitle}>{t('auth.livestockOwner')}</Text>
              <Text style={styles.roleDescription}>
                {t('auth.manageLivestock')}
              </Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* Veterinarian Card */}
        <TouchableOpacity
          style={[
            styles.roleCard,
            selectedRole === 'vet' && styles.roleCardSelected,
            selectedRole === 'vet' && styles.vetCardSelected,
          ]}
          onPress={() => handleRoleSelect('vet')}
          activeOpacity={0.9}
        >
          {/* Check Icon */}
          <View
            style={[
              styles.checkIconContainer,
              selectedRole === 'vet' && styles.checkIconContainerSelected,
              selectedRole === 'vet' && styles.vetCheckIconSelected,
            ]}
          >
            {selectedRole === 'vet' && (
              <Ionicons name="checkmark" size={rf(16)} color="#FFFFFF" />
            )}
          </View>

          <View style={styles.cardContent}>
            {/* Image/Icon */}
            <View style={styles.imageContainer}>
              <Image
                source={{
                  uri: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDC3PBn2swinXfu1CtkjwrgPgJjJHBGhSIybE_0xcctkR6C-VzddacoVwqaX-83y3USqFQdJkh9VeJwSAh2Mtmjdvr2y3UR7m_7kiZr1xpzzKqqLSRPsS4oLeZNp-PEDazEB0CgwsD80ocIii6PB-iyu5k_GDIphkNm8ffzhpZZQEEzm0HOWxIYHaHyjnWT1HfW3G1GaRecOBGW9tKPBn1rN0mLKIFl6hXwCH6mGX5DbqKkIti11bbtN-hZBx8GSAe75x_qJRVFYFo',
                }}
                style={styles.roleImage}
                resizeMode="contain"
              />
            </View>

            {/* Text Content */}
            <View style={styles.textContainer}>
              <Text style={styles.roleTitle}>{t('auth.veterinarian')}</Text>
              <Text style={styles.roleDescription}>
                {t('auth.provideConsultation')}
              </Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* Chemist Card */}
        <TouchableOpacity
          style={[
            styles.roleCard,
            selectedRole === 'chemist' && styles.roleCardSelected,
            selectedRole === 'chemist' && styles.chemistCardSelected,
          ]}
          onPress={() => handleRoleSelect('chemist')}
          activeOpacity={0.9}
        >
          {/* Check Icon */}
          <View
            style={[
              styles.checkIconContainer,
              selectedRole === 'chemist' && styles.checkIconContainerSelected,
              selectedRole === 'chemist' && styles.chemistCheckIconSelected,
            ]}
          >
            {selectedRole === 'chemist' && (
              <Ionicons name="checkmark" size={rf(16)} color="#FFFFFF" />
            )}
          </View>

          <View style={styles.cardContent}>
            {/* Icon */}
            <View style={styles.imageContainer}>
              <Ionicons name="medical" size={rf(80)} color="#9C27B0" />
            </View>

            {/* Text Content */}
            <View style={styles.textContainer}>
              <Text style={styles.roleTitle}>Chemist</Text>
              <Text style={styles.roleDescription}>
                Dispense medicines and manage prescriptions
              </Text>
            </View>
          </View>
        </TouchableOpacity>
      </View>

      {/* Footer Button */}
      <View style={styles.footer}>
        <Button
          title={t('auth.continue')}
          onPress={handleContinue}
          disabled={!selectedRole || loading}
          loading={loading}
          variant={selectedRole ? 'secondary' : 'outline'}
          style={[
            styles.continueButton,
            !selectedRole && styles.continueButtonDisabled,
          ]}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F6F6F8',
  },
  contentContainer: {
    flexGrow: 1,
    paddingHorizontal: wp(4),
    paddingTop: hp(6),
    paddingBottom: hp(3),
    maxWidth: wp(100),
    alignSelf: 'center',
    width: '100%',
  },
  header: {
    alignItems: 'center',
    marginBottom: hp(3),
    paddingTop: hp(4),
    paddingBottom: hp(2),
    width: '100%',
  },
  title: {
    fontSize: rf(28),
    fontWeight: '900',
    color: Theme.colors.textPrimary,
    marginBottom: Theme.spacing.xs,
    textAlign: 'center',
    letterSpacing: -0.5,
    paddingHorizontal: wp(5),
  },
  subtitle: {
    fontSize: rf(Theme.typography.fontSize.md),
    color: Theme.colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: wp(5),
    lineHeight: rf(22),
  },
  rolesContainer: {
    flex: 1,
    justifyContent: 'center',
    gap: Theme.spacing.lg,
    marginVertical: hp(2),
    width: '100%',
    paddingHorizontal: wp(2),
  },
  roleCard: {
    borderRadius: Theme.borderRadius.xl,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    padding: Theme.spacing.md,
    ...Theme.shadows.sm,
    position: 'relative',
    overflow: 'hidden',
    minHeight: hp(28),
    width: '100%',
    alignSelf: 'center',
  },
  roleCardSelected: {
    borderWidth: 2,
    ...Theme.shadows.lg,
  },
  farmerCardSelected: {
    borderColor: Theme.colors.primaryGreen,
  },
  vetCardSelected: {
    borderColor: Theme.colors.techBlue,
  },
  chemistCardSelected: {
    borderColor: '#9C27B0',
  },
  checkIconContainer: {
    position: 'absolute',
    top: Theme.spacing.md,
    right: Theme.spacing.md,
    width: rf(24),
    height: rf(24),
    borderRadius: rf(12),
    borderWidth: 2,
    borderColor: '#D1D5DB',
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  checkIconContainerSelected: {
    borderWidth: 2,
  },
  farmerCheckIconSelected: {
    borderColor: Theme.colors.primaryGreen,
    backgroundColor: Theme.colors.primaryGreen,
  },
  vetCheckIconSelected: {
    borderColor: Theme.colors.techBlue,
    backgroundColor: Theme.colors.techBlue,
  },
  chemistCheckIconSelected: {
    borderColor: '#9C27B0',
    backgroundColor: '#9C27B0',
  },
  cardContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Theme.spacing.md,
    width: '100%',
  },
  imageContainer: {
    width: wp(40),
    height: wp(40),
    maxWidth: rf(160),
    maxHeight: rf(160),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Theme.spacing.md,
  },
  roleImage: {
    width: '100%',
    height: '100%',
  },
  textContainer: {
    alignItems: 'center',
    gap: Theme.spacing.xs,
    paddingHorizontal: Theme.spacing.md,
    width: '100%',
  },
  roleTitle: {
    fontSize: rf(Theme.typography.fontSize.lg),
    fontWeight: '700',
    color: Theme.colors.textPrimary,
    textAlign: 'center',
    marginBottom: Theme.spacing.xs,
  },
  roleDescription: {
    fontSize: rf(Theme.typography.fontSize.sm),
    color: Theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: rf(20),
    paddingHorizontal: Theme.spacing.xs,
  },
  footer: {
    paddingTop: Theme.spacing.xl,
    paddingBottom: Theme.spacing.md,
    width: '100%',
    paddingHorizontal: wp(2),
  },
  continueButton: {
    width: '100%',
    minHeight: rf(56),
    maxWidth: wp(95),
    alignSelf: 'center',
  },
  continueButtonDisabled: {
    opacity: 0.5,
  },
});

