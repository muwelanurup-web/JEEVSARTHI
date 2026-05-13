import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Image,
  TextInput,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../../constants/Theme';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { useNavigation } from '@react-navigation/native';
import { farmerAPI } from '../../config/api';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { wp, hp, rf } from '../../utils/responsive';
import * as ImagePicker from 'expo-image-picker';

export default function FarmerProfileScreen() {
  const navigation = useNavigation();
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    mobileNumber: '',
    aadhaarNumber: '',
    state: '',
    district: '',
    village: '',
    pinCode: '',
  });
  const [aadhaarDisplay, setAadhaarDisplay] = useState('XXXX-XXXX-XXXX');
  const [isAadhaarEditing, setIsAadhaarEditing] = useState(false);
  const [profilePhoto, setProfilePhoto] = useState(null);
  const [profilePhotoUri, setProfilePhotoUri] = useState(null);

  useEffect(() => {
    loadProfile();
  }, []);

  const getSafePhone = (raw) => {
    if (raw === undefined || raw === null) return '';
    if (typeof raw === 'string' || typeof raw === 'number') return String(raw);
    if (typeof raw === 'object' && raw.phone) return String(raw.phone);
    return '';
  };

  const loadProfile = async () => {
    try {
      const response = await farmerAPI.getProfile();
      if (response.data.success) {
        const profileData = response.data.data;
        setProfile(profileData);
        // Initialize form data
        const aadhaar = profileData.aadhaarNumber || '';
        setFormData({
          fullName: profileData.fullName || user?.name || '',
          email: profileData.email || user?.email || '',
          mobileNumber: getSafePhone(profileData.mobileNumber ?? user?.phone),
          aadhaarNumber: aadhaar,
          state: profileData.state || '',
          district: profileData.district || '',
          village: profileData.village || '',
          pinCode: profileData.pinCode || '',
        });
        if (aadhaar && aadhaar.length >= 4) {
          setAadhaarDisplay(`XXXX-XXXX-${aadhaar.slice(-4)}`);
        } else {
          setAadhaarDisplay('XXXX-XXXX-XXXX');
        }
        setIsAadhaarEditing(false);
        if (profileData.profilePhoto) {
          setProfilePhotoUri(profileData.profilePhoto);
        }
      }
    } catch (error) {
      console.error('Error loading profile:', error);
      Alert.alert('Error', 'Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const handleImagePicker = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'Camera roll permission is required');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
      base64: true,
    });

    if (!result.canceled && result.assets[0]) {
      const imageUri = result.assets[0].uri;
      const base64 = result.assets[0].base64;
      setProfilePhotoUri(imageUri);
      setProfilePhoto(`data:image/jpeg;base64,${base64}`);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      
      const updateData = {
        ...formData,
      };

      // Add profile photo if selected
      if (profilePhoto) {
        updateData.profilePhoto = profilePhoto;
      }

      const response = await farmerAPI.updateProfile(updateData);
      
      if (response.data.success) {
        // Update local profile state
        setProfile(response.data.data);
        setIsEditing(false);
        // Reload profile to get latest data
        await loadProfile();
        Alert.alert('Success', 'Profile updated successfully!');
      } else {
        throw new Error('Failed to update profile');
      }
    } catch (error) {
      console.error('Error updating profile:', error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    // Reset form data to original profile values
    if (profile) {
      setFormData({
        fullName: profile.fullName || user?.name || '',
        email: profile.email || user?.email || '',
        mobileNumber: getSafePhone(profile.mobileNumber ?? user?.phone),
        state: profile.state || '',
        district: profile.district || '',
        village: profile.village || '',
        pinCode: profile.pinCode || '',
      });
      setProfilePhotoUri(profile.profilePhoto || null);
      setProfilePhoto(null);
    }
    setIsEditing(false);
  };

  const handleLogout = () => {
    Alert.alert(
      t('profile.logoutTitle'),
      t('profile.logoutConfirm'),
      [
        {
          text: t('common.cancel'),
          style: 'cancel',
        },
        {
          text: t('profile.logout'),
          style: 'destructive',
          onPress: async () => {
            await logout();
            navigation.reset({
              index: 0,
              routes: [{ name: 'DIDLogin' }],
            });
          },
        },
      ],
      { cancelable: true }
    );
  };

  const getMemberSince = () => {
    if (!user?.createdAt) return 'N/A';
    const date = new Date(user.createdAt);
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 
                   'July', 'August', 'September', 'October', 'November', 'December'];
    return `${months[date.getMonth()]} ${date.getFullYear()}`;
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <ActivityIndicator size="large" color={Theme.colors.primaryGreen} />
        <Text style={styles.loadingText}>{t('common.loading')}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Gradient Header */}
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
          <Text style={styles.headerTitle}>{t('profile.profile')}</Text>
          {!isEditing ? (
            <TouchableOpacity onPress={() => setIsEditing(true)}>
              <Ionicons name="create-outline" size={rf(24)} color="#FFFFFF" />
            </TouchableOpacity>
          ) : (
            <View style={{ width: rf(24) }} />
          )}
        </View>
      </LinearGradient>

      <ScrollView 
        style={styles.scrollView} 
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile Header Card */}
        <Card style={styles.profileCard}>
          <View style={styles.profileContent}>
            <TouchableOpacity
              style={styles.avatarWrapper}
              onPress={isEditing ? handleImagePicker : undefined}
              disabled={!isEditing}
              activeOpacity={isEditing ? 0.7 : 1}
            >
              {profilePhotoUri || profile?.profilePhoto ? (
                <Image 
                  source={{ uri: profilePhotoUri || profile.profilePhoto }} 
                  style={styles.avatarImage}
                />
              ) : (
                <LinearGradient
                  colors={['#2E7D32', '#4CAF50']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.avatarContainer}
                >
                  <Ionicons name="person" size={rf(40)} color="#FFFFFF" />
                </LinearGradient>
              )}
              {isEditing && (
                <View style={styles.editPhotoBadge}>
                  <Ionicons name="camera" size={rf(16)} color="#FFFFFF" />
                </View>
              )}
              {!isEditing && (
                <View style={styles.verifiedBadge}>
                  <Ionicons name="checkmark-circle" size={rf(20)} color="#4CAF50" />
                </View>
              )}
            </TouchableOpacity>
            {isEditing ? (
              <TextInput
                style={styles.profileNameInput}
                value={formData.fullName}
                onChangeText={(text) => setFormData(prev => ({ ...prev, fullName: text }))}
                placeholder="Enter your name"
                placeholderTextColor={Theme.colors.textSecondary}
              />
            ) : (
              <Text style={styles.profileName}>
                {profile?.fullName || user?.name || 'N/A'}
              </Text>
            )}
            <View style={styles.roleContainer}>
              <Ionicons name="leaf" size={rf(16)} color={Theme.colors.primaryGreen} />
              <Text style={styles.profileRole}>{t('auth.farmer')}</Text>
            </View>
            <View style={styles.memberSinceContainer}>
              <Ionicons name="calendar-outline" size={rf(14)} color={Theme.colors.textSecondary} />
              <Text style={styles.memberSinceText}>
                {t('profile.memberSince')} {getMemberSince()}
              </Text>
            </View>
          </View>
        </Card>

        {/* Pashu Swasthya Card - Master QR Preview */}
        <Card style={styles.healthCard}>
          <LinearGradient
            colors={['#1D4ED8', '#0EA5E9']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.healthCardGradient}
          >
            <View style={styles.healthCardHeader}>
              <View>
                <Text style={styles.healthCardTitle}>Jeevsarthi Pashu Swasthya Card</Text>
              </View>
              <TouchableOpacity
                style={styles.healthCardViewIcon}
                onPress={() => navigation.navigate('FarmerHealthCard')}
                activeOpacity={0.8}
              >
                <Ionicons name="eye-outline" size={rf(18)} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <View style={styles.healthCardContent}>
              <TouchableOpacity
                style={styles.healthCardQrPreview}
                activeOpacity={0.8}
                onPress={() => navigation.navigate('FarmerHealthCard')}
              >
                {profile?.masterQrCode ? (
                  <Image
                    source={{ uri: profile.masterQrCode }}
                    style={styles.healthCardQrImage}
                  />
                ) : (
                  <Ionicons name="qr-code" size={rf(40)} color="#FFFFFF" />
                )}
              </TouchableOpacity>
              <View style={styles.healthCardInfo}>
                <Text style={styles.healthCardInfoLabel}>Farmer ID</Text>
                <Text style={styles.healthCardInfoValue}>
                  {user?.farmerId || 'FMR-XXXX-XXXX'}
                </Text>
                <Text style={styles.healthCardInfoHint}>Scan to view all animals & records</Text>
              </View>
            </View>
          </LinearGradient>
        </Card>

        {/* Personal Information Card */}
        <Card style={styles.infoCard}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIconContainer}>
              <Ionicons name="person-outline" size={rf(22)} color={Theme.colors.primaryGreen} />
            </View>
            <Text style={styles.sectionTitle}>{t('profile.personalInformation')}</Text>
          </View>
          
          <View style={styles.infoList}>
            <View style={styles.infoItem}>
              <View style={[styles.iconContainer, styles.emailIcon]}>
                <Ionicons name="mail" size={rf(18)} color="#1976D2" />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>{t('profile.email')}</Text>
                {isEditing ? (
                  <TextInput
                    style={styles.infoInput}
                    value={formData.email}
                    onChangeText={(text) => setFormData(prev => ({ ...prev, email: text }))}
                    placeholder="Enter email address"
                    placeholderTextColor={Theme.colors.textSecondary}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                ) : (
                  <Text style={styles.infoValue} numberOfLines={1}>
                    {profile?.email || user?.email || 'N/A'}
                  </Text>
                )}
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.infoItem}>
              <View style={[styles.iconContainer, styles.phoneIcon]}>
                <Ionicons name="call" size={rf(18)} color="#2E7D32" />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>{t('profile.mobile')}</Text>
                {isEditing ? (
                  <TextInput
                    style={styles.infoInput}
                    value={formData.mobileNumber}
                    onChangeText={(text) => setFormData(prev => ({ ...prev, mobileNumber: text }))}
                    placeholder="Enter mobile number"
                    placeholderTextColor={Theme.colors.textSecondary}
                    keyboardType="phone-pad"
                  />
                ) : (
                  <Text style={styles.infoValue}>
                    {getSafePhone(profile?.mobileNumber ?? user?.phone) || 'N/A'}
                  </Text>
                )}
              </View>
            </View>

            <View style={styles.divider} />

            {/* Farmer ID Field */}
            <View style={styles.infoItem}>
              <View style={[styles.iconContainer, { backgroundColor: 'rgba(46, 125, 50, 0.1)' }]}>
                <Ionicons name="id-card" size={rf(18)} color="#2E7D32" />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Farmer ID</Text>
                <Text style={[styles.infoValue, { fontWeight: 'bold', color: Theme.colors.primaryGreen }]}>
                  {user?.farmerId || 'N/A'}
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            {isEditing ? (
              <>
                <View style={styles.infoItem}>
                  <View style={[styles.iconContainer, styles.locationIcon]}>
                    <Ionicons name="location" size={rf(18)} color="#FF9800" />
                  </View>
                  <View style={styles.infoContent}>
                    <Text style={styles.infoLabel}>State</Text>
                    <TextInput
                      style={styles.infoInput}
                      value={formData.state}
                      onChangeText={(text) => setFormData(prev => ({ ...prev, state: text }))}
                      placeholder="Enter state"
                      placeholderTextColor={Theme.colors.textSecondary}
                    />
                  </View>
                </View>
                <View style={styles.divider} />
                <View style={styles.infoItem}>
                  <View style={[styles.iconContainer, styles.locationIcon]}>
                    <Ionicons name="location" size={rf(18)} color="#FF9800" />
                  </View>
                  <View style={styles.infoContent}>
                    <Text style={styles.infoLabel}>District</Text>
                    <TextInput
                      style={styles.infoInput}
                      value={formData.district}
                      onChangeText={(text) => setFormData(prev => ({ ...prev, district: text }))}
                      placeholder="Enter district"
                      placeholderTextColor={Theme.colors.textSecondary}
                    />
                  </View>
                </View>
                <View style={styles.divider} />
                <View style={styles.infoItem}>
                  <View style={[styles.iconContainer, styles.locationIcon]}>
                    <Ionicons name="location" size={rf(18)} color="#FF9800" />
                  </View>
                  <View style={styles.infoContent}>
                    <Text style={styles.infoLabel}>Village</Text>
                    <TextInput
                      style={styles.infoInput}
                      value={formData.village}
                      onChangeText={(text) => setFormData(prev => ({ ...prev, village: text }))}
                      placeholder="Enter village"
                      placeholderTextColor={Theme.colors.textSecondary}
                    />
                  </View>
                </View>
                <View style={styles.divider} />
                <View style={styles.infoItem}>
                  <View style={[styles.iconContainer, styles.locationIcon]}>
                    <Ionicons name="location" size={rf(18)} color="#FF9800" />
                  </View>
                  <View style={styles.infoContent}>
                    <Text style={styles.infoLabel}>PIN Code</Text>
                    <TextInput
                      style={styles.infoInput}
                      value={formData.pinCode}
                      onChangeText={(text) => setFormData(prev => ({ ...prev, pinCode: text }))}
                      placeholder="Enter PIN code"
                      placeholderTextColor={Theme.colors.textSecondary}
                      keyboardType="number-pad"
                      maxLength={6}
                    />
                  </View>
                </View>
              </>
            ) : (
              <View style={styles.infoItem}>
                <View style={[styles.iconContainer, styles.locationIcon]}>
                  <Ionicons name="location" size={rf(18)} color="#FF9800" />
                </View>
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>{t('profile.location')}</Text>
                  <Text style={styles.infoValue} numberOfLines={2}>
                    {profile?.village && profile?.district && profile?.state
                      ? `${profile.village}, ${profile.district}, ${profile.state}`
                      : profile?.location || 'N/A'}
                  </Text>
                </View>
              </View>
            )}

            <View style={styles.divider} />

            <View style={styles.infoItem}>
              <View style={[styles.iconContainer, styles.aadhaarIcon]}>
                <Ionicons name="card" size={rf(18)} color="#9C27B0" />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>{t('profile.aadhaar')}</Text>
                {isEditing ? (
                  <View style={styles.aadhaarInputContainer}>
                    <TextInput
                      style={styles.aadhaarInput}
                      value={isAadhaarEditing ? formData.aadhaarNumber : aadhaarDisplay}
                      onChangeText={(text) => {
                        const cleaned = text.replace(/\D/g, '');
                        if (cleaned.length <= 12) {
                          setFormData(prev => ({ ...prev, aadhaarNumber: cleaned }));
                          // Format while typing
                          if (cleaned.length > 0) {
                            let formatted = '';
                            if (cleaned.length <= 4) {
                              formatted = cleaned;
                            } else if (cleaned.length <= 8) {
                              formatted = `${cleaned.slice(0, 4)}-${cleaned.slice(4)}`;
                            } else {
                              formatted = `${cleaned.slice(0, 4)}-${cleaned.slice(4, 8)}-${cleaned.slice(8)}`;
                            }
                            setAadhaarDisplay(formatted);
                          } else {
                            setAadhaarDisplay('');
                          }
                          setIsAadhaarEditing(true);
                        }
                      }}
                      onFocus={() => setIsAadhaarEditing(true)}
                      onBlur={() => {
                        if (formData.aadhaarNumber && formData.aadhaarNumber.length === 12) {
                          setAadhaarDisplay(`XXXX-XXXX-${formData.aadhaarNumber.slice(-4)}`);
                        } else if (formData.aadhaarNumber && formData.aadhaarNumber.length > 0) {
                          setAadhaarDisplay(`XXXX-XXXX-${formData.aadhaarNumber.slice(-4)}`);
                        } else {
                          setAadhaarDisplay('XXXX-XXXX-XXXX');
                        }
                        setIsAadhaarEditing(false);
                      }}
                      placeholder="Enter 12-digit Aadhaar"
                      placeholderTextColor="#9CA3AF"
                      keyboardType="numeric"
                      maxLength={14}
                    />
                    <TouchableOpacity
                      onPress={() => {
                        if (formData.aadhaarNumber && formData.aadhaarNumber.length === 12) {
                          // Show animals list
                          navigation.navigate('TotalAnimals');
                        } else {
                          Alert.alert('Info', 'Please enter complete 12-digit Aadhaar number to view animals');
                        }
                      }}
                      style={styles.viewAnimalsButton}
                    >
                      <Ionicons name="paw" size={rf(16)} color="#28A745" />
                      <Text style={styles.viewAnimalsText}>View Animals</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={styles.aadhaarViewContainer}>
                    <Text style={styles.infoValue}>
                      {aadhaarDisplay}
                    </Text>
                    {formData.aadhaarNumber && formData.aadhaarNumber.length === 12 && (
                      <TouchableOpacity
                        onPress={() => navigation.navigate('TotalAnimals')}
                        style={styles.viewAnimalsLink}
                      >
                        <Ionicons name="paw" size={rf(14)} color="#28A745" />
                        <Text style={styles.viewAnimalsLinkText}>View Animals</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.infoItem}>
              <View style={[styles.iconContainer, styles.animalsIcon]}>
                <Ionicons name="paw" size={rf(18)} color="#E91E63" />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>{t('dashboard.totalAnimals')}</Text>
                <View style={styles.animalsValueContainer}>
                  <Text style={styles.infoValue}>{profile?.totalAnimals || 0}</Text>
                  <View style={styles.animalsBadge}>
                    <Text style={styles.animalsBadgeText}>Active</Text>
                  </View>
                </View>
              </View>
            </View>
          </View>
        </Card>

        {/* Settings Card */}
        <Card style={styles.settingsCard}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIconContainer}>
              <Ionicons name="settings-outline" size={rf(22)} color={Theme.colors.techBlue} />
            </View>
            <Text style={styles.sectionTitle}>{t('profile.settings')}</Text>
          </View>
          
          <View style={styles.settingsList}>
            <TouchableOpacity
              style={styles.settingItem}
              onPress={() => navigation.navigate('ChangePassword')}
              activeOpacity={0.7}
            >
              <View style={styles.settingItemLeft}>
                <View style={[styles.settingIconContainer, styles.passwordIcon]}>
                  <Ionicons name="lock-closed" size={rf(20)} color="#1976D2" />
                </View>
                <Text style={styles.settingText}>{t('profile.changePassword')}</Text>
              </View>
              <Ionicons name="chevron-forward" size={rf(20)} color={Theme.colors.textSecondary} />
            </TouchableOpacity>

            <View style={styles.settingDivider} />

            <TouchableOpacity
              style={styles.settingItem}
              onPress={() => navigation.navigate('LanguageSettings')}
              activeOpacity={0.7}
            >
              <View style={styles.settingItemLeft}>
                <View style={[styles.settingIconContainer, styles.languageIcon]}>
                  <Ionicons name="language" size={rf(20)} color="#2E7D32" />
                </View>
                <Text style={styles.settingText}>{t('profile.languageSettings')}</Text>
              </View>
              <Ionicons name="chevron-forward" size={rf(20)} color={Theme.colors.textSecondary} />
            </TouchableOpacity>

            <View style={styles.settingDivider} />

            <TouchableOpacity
              style={styles.settingItem}
              onPress={() => navigation.navigate('FaceRegister')}
              activeOpacity={0.7}
            >
              <View style={styles.settingItemLeft}>
                <View style={[styles.settingIconContainer, styles.faceIcon]}>
                  <Ionicons name="scan-circle" size={rf(20)} color="#9C27B0" />
                </View>
                <Text style={styles.settingText}>
                  {profile?.faceEnabled ? 'Update Face Login' : 'Enable Face Login'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={rf(20)} color={Theme.colors.textSecondary} />
            </TouchableOpacity>

            <View style={styles.settingDivider} />

            <TouchableOpacity
              style={styles.settingItem}
              onPress={() => navigation.navigate('RewardPoints')}
              activeOpacity={0.7}
            >
              <View style={styles.settingItemLeft}>
                <View style={[styles.settingIconContainer, styles.rewardIcon]}>
                  <Ionicons name="trophy-outline" size={rf(20)} color="#FFB74D" />
                </View>
                <Text style={styles.settingText}>Reward Points</Text>
              </View>
              <Ionicons name="chevron-forward" size={rf(20)} color={Theme.colors.textSecondary} />
            </TouchableOpacity>

            <View style={styles.settingDivider} />

            <TouchableOpacity
              style={styles.settingItem}
              onPress={() => navigation.navigate('TermsPrivacy')}
              activeOpacity={0.7}
            >
              <View style={styles.settingItemLeft}>
                <View style={[styles.settingIconContainer, styles.termsIcon]}>
                  <Ionicons name="document-text" size={rf(20)} color="#FF9800" />
                </View>
                <Text style={styles.settingText}>{t('profile.termsPrivacy')}</Text>
              </View>
              <Ionicons name="chevron-forward" size={rf(20)} color={Theme.colors.textSecondary} />
            </TouchableOpacity>
          </View>
        </Card>

        {/* Save/Cancel Buttons when editing */}
        {isEditing && (
          <View style={styles.editButtonsContainer}>
            <TouchableOpacity
              style={[styles.editButton, styles.cancelButton]}
              onPress={handleCancel}
              activeOpacity={0.7}
              disabled={saving}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.editButton, styles.saveButton]}
              onPress={handleSave}
              activeOpacity={0.7}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="checkmark" size={rf(20)} color="#FFFFFF" />
                  <Text style={styles.saveButtonText}>Save</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* Logout Button */}
        {!isEditing && (
          <TouchableOpacity
            style={styles.logoutButton}
            onPress={handleLogout}
            activeOpacity={0.8}
          >
            <Ionicons name="log-out-outline" size={rf(20)} color={Theme.colors.danger} />
            <Text style={styles.logoutButtonText}>{t('profile.logout')}</Text>
          </TouchableOpacity>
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
    paddingTop: hp(6),
    paddingBottom: hp(10),
    paddingHorizontal: wp(4),
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: rf(Theme.typography.fontSize.xl),
    fontWeight: 'bold',
    color: '#FFFFFF',
    flex: 1,
    textAlign: 'center',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: wp(4),
    paddingBottom: hp(8),
    marginTop: -hp(3),
  },
  profileCard: {
    padding: Theme.spacing.xl,
    marginBottom: Theme.spacing.lg,
    borderRadius: rf(28),
    borderWidth: 0,
    backgroundColor: '#FFFFFF',
    ...Theme.shadows.lg,
  },
  healthCard: {
    padding: 0,
    marginBottom: Theme.spacing.lg,
    borderRadius: rf(24),
    overflow: 'hidden',
    backgroundColor: 'transparent',
    ...Theme.shadows.lg,
  },
  healthCardGradient: {
    padding: wp(4),
    borderRadius: rf(24),
  },
  healthCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: hp(1.5),
  },
  healthCardTitle: {
    fontSize: rf(13),
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.8,
  },
  healthCardSubtitle: {
    fontSize: rf(11),
    color: 'rgba(239,246,255,0.9)',
    marginTop: hp(0.3),
  },
  healthCardViewIcon: {
    width: wp(10),
    height: wp(10),
    borderRadius: wp(5),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(15,23,42,0.2)',
  },
  healthCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: hp(0.5),
  },
  healthCardQrPreview: {
    width: wp(20),
    height: wp(20),
    borderRadius: rf(14),
    backgroundColor: 'rgba(15,23,42,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: wp(4),
  },
  healthCardQrImage: {
    width: '100%',
    height: '100%',
    borderRadius: rf(12),
  },
  healthCardInfo: {
    flex: 1,
  },
  healthCardInfoLabel: {
    fontSize: rf(11),
    color: 'rgba(239,246,255,0.9)',
  },
  healthCardInfoValue: {
    fontSize: rf(18),
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: hp(0.3),
    letterSpacing: 0.5,
  },
  healthCardInfoHint: {
    fontSize: rf(11),
    color: 'rgba(239,246,255,0.9)',
    marginTop: hp(0.6),
  },
  profileContent: {
    alignItems: 'center',
  },
  avatarWrapper: {
    position: 'relative',
    marginBottom: Theme.spacing.md,
  },
  avatarContainer: {
    width: wp(28),
    height: wp(28),
    borderRadius: wp(14),
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarImage: {
    width: wp(28),
    height: wp(28),
    borderRadius: wp(14),
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  verifiedBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderRadius: rf(12),
    padding: rf(2),
    ...Theme.shadows.sm,
  },
  profileName: {
    fontSize: rf(Theme.typography.fontSize['2xl']),
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
    marginBottom: Theme.spacing.xs,
    textAlign: 'center',
  },
  roleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Theme.spacing.sm,
    gap: rf(6),
  },
  profileRole: {
    fontSize: rf(Theme.typography.fontSize.md),
    color: Theme.colors.primaryGreen,
    fontWeight: '600',
  },
  memberSinceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: Theme.spacing.xs,
    gap: rf(6),
    paddingHorizontal: Theme.spacing.md,
    paddingVertical: Theme.spacing.xs,
    backgroundColor: Theme.colors.backgroundLight,
    borderRadius: rf(16),
  },
  memberSinceText: {
    fontSize: rf(Theme.typography.fontSize.xs),
    color: Theme.colors.textSecondary,
  },
  infoCard: {
    padding: Theme.spacing.lg,
    marginBottom: Theme.spacing.lg,
    borderRadius: rf(24),
    borderWidth: 0,
    backgroundColor: '#FFFFFF',
    ...Theme.shadows.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Theme.spacing.lg,
    gap: Theme.spacing.sm,
  },
  sectionIconContainer: {
    width: wp(10),
    height: wp(10),
    justifyContent: 'center',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: rf(Theme.typography.fontSize.lg),
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
  },
  infoList: {
    gap: 0,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: Theme.spacing.md,
  },
  divider: {
    height: 1,
    backgroundColor: Theme.colors.border,
    marginLeft: wp(14),
  },
  iconContainer: {
    width: wp(12),
    height: wp(12),
    borderRadius: rf(14),
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Theme.spacing.md,
  },
  emailIcon: {
    backgroundColor: '#E3F2FD',
  },
  phoneIcon: {
    backgroundColor: '#E8F5E9',
  },
  locationIcon: {
    backgroundColor: '#FFF3E0',
  },
  aadhaarIcon: {
    backgroundColor: '#F3E5F5',
  },
  aadhaarInputContainer: {
    gap: hp(0.8),
  },
  aadhaarInput: {
    fontSize: rf(Theme.typography.fontSize.md),
    fontWeight: '600',
    color: Theme.colors.textPrimary,
    borderBottomWidth: 2,
    borderBottomColor: Theme.colors.primaryGreen,
    paddingVertical: hp(0.5),
  },
  aadhaarViewContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
  },
  viewAnimalsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(1.5),
    backgroundColor: 'rgba(40, 167, 69, 0.1)',
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.5),
    borderRadius: rf(8),
    marginTop: hp(0.5),
  },
  viewAnimalsText: {
    fontSize: rf(12),
    fontWeight: '600',
    color: '#28A745',
  },
  viewAnimalsLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(1),
    marginLeft: wp(2),
  },
  viewAnimalsLinkText: {
    fontSize: rf(12),
    fontWeight: '600',
    color: '#28A745',
  },
  animalsIcon: {
    backgroundColor: '#FCE4EC',
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: rf(Theme.typography.fontSize.xs),
    color: Theme.colors.textSecondary,
    marginBottom: rf(4),
    fontWeight: '500',
  },
  infoValue: {
    fontSize: rf(Theme.typography.fontSize.md),
    color: Theme.colors.textPrimary,
    fontWeight: '600',
  },
  animalsValueContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.sm,
  },
  animalsBadge: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: Theme.spacing.sm,
    paddingVertical: rf(2),
    borderRadius: rf(8),
  },
  animalsBadgeText: {
    fontSize: rf(Theme.typography.fontSize.xs),
    color: Theme.colors.primaryGreen,
    fontWeight: '600',
  },
  settingsCard: {
    padding: Theme.spacing.lg,
    marginBottom: Theme.spacing.lg,
    borderRadius: rf(24),
    borderWidth: 0,
    backgroundColor: '#FFFFFF',
    ...Theme.shadows.md,
  },
  settingsList: {
    gap: 0,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Theme.spacing.md,
  },
  settingItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: Theme.spacing.md,
  },
  settingIconContainer: {
    width: wp(11),
    height: wp(11),
    borderRadius: rf(12),
    justifyContent: 'center',
    alignItems: 'center',
  },
  passwordIcon: {
    backgroundColor: '#E3F2FD',
  },
  languageIcon: {
    backgroundColor: '#E8F5E9',
  },
  termsIcon: {
    backgroundColor: '#FFF3E0',
  },
  faceIcon: {
    backgroundColor: '#F3E5F5',
  },
  rewardIcon: {
    backgroundColor: '#FFF8E1',
  },
  settingDivider: {
    height: 1,
    backgroundColor: Theme.colors.border,
    marginLeft: wp(15),
  },
  settingText: {
    fontSize: rf(Theme.typography.fontSize.md),
    color: Theme.colors.textPrimary,
    fontWeight: '500',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Theme.spacing.md,
    marginBottom: Theme.spacing.xl,
    borderWidth: 2,
    borderColor: Theme.colors.danger,
    borderRadius: rf(16),
    height: hp(7),
    backgroundColor: '#FFFFFF',
    gap: Theme.spacing.sm,
  },
  logoutButtonText: {
    color: Theme.colors.danger,
    fontWeight: '600',
    fontSize: rf(Theme.typography.fontSize.md),
  },
  profileNameInput: {
    fontSize: rf(Theme.typography.fontSize['2xl']),
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
    textAlign: 'center',
    borderBottomWidth: 2,
    borderBottomColor: Theme.colors.primaryGreen,
    paddingBottom: hp(0.5),
    marginBottom: Theme.spacing.xs,
    minWidth: wp(60),
  },
  infoInput: {
    fontSize: rf(Theme.typography.fontSize.md),
    color: Theme.colors.textPrimary,
    fontWeight: '600',
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border,
    paddingBottom: hp(0.5),
    paddingTop: hp(0.5),
  },
  editPhotoBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: Theme.colors.primaryGreen,
    borderRadius: rf(12),
    padding: rf(4),
    ...Theme.shadows.sm,
  },
  editButtonsContainer: {
    flexDirection: 'row',
    gap: wp(3),
    marginTop: Theme.spacing.md,
    marginBottom: Theme.spacing.xl,
  },
  editButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: hp(1.5),
    borderRadius: rf(16),
    gap: wp(2),
  },
  cancelButton: {
    backgroundColor: Theme.colors.backgroundLight,
    borderWidth: 2,
    borderColor: Theme.colors.border,
  },
  cancelButtonText: {
    color: Theme.colors.textPrimary,
    fontWeight: '600',
    fontSize: rf(Theme.typography.fontSize.md),
  },
  saveButton: {
    backgroundColor: Theme.colors.primaryGreen,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: rf(Theme.typography.fontSize.md),
  },
});
