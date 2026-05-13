import React, { useState, useEffect } from 'react';

import {

  View,

  Text,

  StyleSheet,

  ScrollView,

  TouchableOpacity,

  Alert,

  Image,

  ActivityIndicator,

  TextInput,

} from 'react-native';

import { Ionicons } from '@expo/vector-icons';

import { Theme } from '../../constants/Theme';

import { useNavigation } from '@react-navigation/native';

import { vetAPI, getApiBaseUrl } from '../../config/api';

import { useAuth } from '../../context/AuthContext';

import { useLanguage } from '../../context/LanguageContext';

import { wp, hp, rf } from '../../utils/responsive';

import * as ImagePicker from 'expo-image-picker';

export default function VetProfileScreen() {

  const navigation = useNavigation();

  const { user, logout } = useAuth();

  const { t } = useLanguage();

  const [profile, setProfile] = useState(null);

  const [loading, setLoading] = useState(true);

  const [isEditMode, setIsEditMode] = useState(false);

  const [formData, setFormData] = useState({

    name: '',

    email: '',

    mobile: '',

    aadhaarNumber: '',

    registrationNumber: '',

    clinicName: '',

    clinicAddress: '',

    openDays: '',

  });

  const [aadhaarDisplay, setAadhaarDisplay] = useState('XXXX-XXXX-XXXX');

  const [isAadhaarEditing, setIsAadhaarEditing] = useState(false);

  const [profilePhoto, setProfilePhoto] = useState(null);

  const [profilePhotoFile, setProfilePhotoFile] = useState(null);

  useEffect(() => {

    loadProfile();

  }, []);

  const loadProfile = async () => {

    setLoading(true);

    try {

      const response = await vetAPI.getProfile();

      if (response.data.success) {

        const data = response.data.data;

        setProfile(data);

        const aadhaar = data.aadhaarNumber || '';

        setFormData({

          name: data.name || '',

          email: data.email || '',

          mobile: data.mobile || '',

          aadhaarNumber: aadhaar,

          registrationNumber: data.registrationNumber || '',

          clinicName: data.clinicName || '',

          clinicAddress: typeof data.clinicAddress === 'object'

            ? `${data.clinicAddress.street || ''}, ${data.clinicAddress.city || ''}, ${data.clinicAddress.state || ''} - ${data.clinicAddress.pincode || ''}`

            : data.clinicAddress || '',

          openDays: data.availability

            ? data.availability.filter(a => a.isAvailable).map(a => a.day).join(', ')

            : 'Monday – Saturday',

        });

        if (aadhaar && aadhaar.length >= 4) {

          setAadhaarDisplay(`XXXX-XXXX-${aadhaar.slice(-4)}`);

        } else {

          setAadhaarDisplay('XXXX-XXXX-XXXX');

        }

        setIsAadhaarEditing(false);

        if (data.profilePhotoUrl) {

          // Construct full URL if it's a relative path

          const baseUrl = getApiBaseUrl().replace('/api', '');

          const photoUrl = data.profilePhotoUrl.startsWith('http')

            ? data.profilePhotoUrl

            : `${baseUrl}${data.profilePhotoUrl}`;

          console.log('📸 Profile photo URL:', photoUrl);

          setProfilePhoto(photoUrl);

        } else {

          setProfilePhoto(null);

        }

      }

    } catch (error) {

      console.error('Error loading profile:', error);

      Alert.alert('Error', 'Failed to load profile');

    } finally {

      setLoading(false);

    }

  };

  const handleImagePick = async () => {

    try {

      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (status !== 'granted') {

        Alert.alert('Permission Denied', 'Please grant camera roll permissions');

        return;

      }

      const result = await ImagePicker.launchImageLibraryAsync({

        mediaTypes: ImagePicker.MediaTypeOptions.Images,

        allowsEditing: true,

        aspect: [1, 1],

        quality: 0.8,

      });

      if (!result.canceled && result.assets[0]) {

        setProfilePhoto(result.assets[0].uri);

        setProfilePhotoFile(result.assets[0]);

      }

    } catch (error) {

      console.error('Error picking image:', error);

      Alert.alert('Error', 'Failed to pick image');

    }

  };

  const handleSave = async () => {

    try {

      // Create FormData for file upload

      const formDataToSend = new FormData();



      // Add text fields

      formDataToSend.append('name', formData.name);

      formDataToSend.append('email', formData.email);

      formDataToSend.append('mobile', formData.mobile);

      if (formData.aadhaarNumber) {

        formDataToSend.append('aadhaarNumber', formData.aadhaarNumber);

      }

      formDataToSend.append('registrationNumber', formData.registrationNumber);

      formDataToSend.append('clinicName', formData.clinicName);



      // Parse clinic address if needed

      if (formData.clinicAddress && typeof formData.clinicAddress === 'string') {

        const parts = formData.clinicAddress.split(',');

        if (parts.length >= 2) {

          const addressObj = {

            street: parts[0].trim(),

            city: parts[1].trim(),

            state: parts[2]?.trim() || '',

            pincode: parts[3]?.trim() || '',

            country: 'India',

          };

          formDataToSend.append('clinicAddress', JSON.stringify(addressObj));

        } else {

          formDataToSend.append('clinicAddress', formData.clinicAddress);

        }

      }

      // Add profile photo if selected

      if (profilePhotoFile) {

        const filename = profilePhotoFile.uri.split('/').pop();

        const match = /\.(\w+)$/.exec(filename);

        const type = match ? `image/${match[1]}` : `image/jpeg`;



        formDataToSend.append('profilePhoto', {

          uri: profilePhotoFile.uri,

          type: type,

          name: filename || 'profile-photo.jpg',

        });

      }

      const response = await vetAPI.createOrUpdateProfile(formDataToSend);

      if (response.data.success) {

        setProfile(response.data.data);

        setIsEditMode(false);

        setProfilePhotoFile(null); // Clear file after successful upload

        Alert.alert('Success', 'Profile updated successfully');

        loadProfile(); // Reload to get updated photo URL

      }

    } catch (error) {

      console.error('Error updating profile:', error);

      Alert.alert('Error', error.response?.data?.message || 'Failed to update profile');

    }

  };

  const handleUploadIDProof = () => {

    Alert.alert('Upload ID Proof', 'This feature will be implemented soon');

  };

  const handleLogout = () => {

    Alert.alert(

      'Logout',

      'Are you sure you want to logout?',

      [

        {

          text: 'Cancel',

          style: 'cancel',

        },

        {

          text: 'Logout',

          style: 'destructive',

          onPress: async () => {

            await logout();

            navigation.reset({

              index: 0,

              routes: [{ name: 'Login' }],

            });

          },

        },

      ],

      { cancelable: true }

    );

  };

  const renderStars = (rating) => {

    const fullStars = Math.floor(rating);

    const hasHalfStar = rating % 1 >= 0.5;

    const stars = [];

    for (let i = 0; i < fullStars; i++) {

      stars.push(

        <Ionicons key={i} name="star" size={rf(20)} color="#28A745" style={{ marginRight: 2 }} />

      );

    }

    if (hasHalfStar) {

      stars.push(

        <Ionicons key="half" name="star-half" size={rf(20)} color="#28A745" style={{ marginRight: 2 }} />

      );

    }

    for (let i = fullStars + (hasHalfStar ? 1 : 0); i < 5; i++) {

      stars.push(

        <Ionicons key={i} name="star-outline" size={rf(20)} color="#28A745" style={{ marginRight: 2 }} />

      );

    }

    return stars;

  };

  const getRatingDistribution = () => {

    // Mock data - replace with actual data from backend

    return [

      { stars: 5, percentage: 50 },

      { stars: 4, percentage: 33 },

      { stars: 3, percentage: 10 },

      { stars: 2, percentage: 5 },

      { stars: 1, percentage: 2 },

    ];

  };

  if (loading) {

    return (

      <View style={[styles.container, styles.loadingContainer]}>

        <ActivityIndicator size="large" color="#28A745" />

      </View>

    );

  }

  const rating = profile?.rating || 4.5;

  const ratingsCount = profile?.ratingsCount || 124;

  const ratingDistribution = getRatingDistribution();

  return (

    <View style={styles.container}>

      {/* Modern Header with Gradient Background */}

      <View style={styles.header}>

        <View style={styles.headerGradient} />

        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerButton}>

          <View style={styles.headerIconContainer}>

            <Ionicons name="arrow-back" size={rf(22)} color="#FFFFFF" />

          </View>

        </TouchableOpacity>

        <Text style={styles.headerTitle}>My Profile</Text>

        <TouchableOpacity

          onPress={() => {

            if (isEditMode) {

              setIsEditMode(false);

              setProfilePhotoFile(null);

              loadProfile();

            } else {

              setIsEditMode(true);

            }

          }}

          style={styles.headerButton}

        >

          <View style={styles.headerIconContainer}>

            <Ionicons name={isEditMode ? 'close' : 'create-outline'} size={rf(22)} color="#FFFFFF" />

          </View>

        </TouchableOpacity>

      </View>

      <ScrollView

        style={styles.scrollView}

        contentContainerStyle={styles.content}

        showsVerticalScrollIndicator={false}

      >

        {/* Modern Profile Header with Gradient */}

        <View style={styles.profileHeaderCard}>

          <View style={styles.profileHeaderGradient} />

          <View style={styles.profileHeaderContent}>

            <TouchableOpacity onPress={isEditMode ? handleImagePick : undefined} disabled={!isEditMode}>

              <View style={styles.profileImageContainer}>

                {profilePhoto ? (

                  <Image source={{ uri: profilePhoto }} style={styles.profileImage} />

                ) : (

                  <View style={styles.profileImagePlaceholder}>

                    <Ionicons name="person" size={rf(40)} color="#28A745" />

                  </View>

                )}

                <View style={styles.profileImageBorder} />

                {isEditMode && (

                  <View style={styles.editPhotoBadge}>

                    <Ionicons name="camera" size={rf(14)} color="#FFFFFF" />

                  </View>

                )}

              </View>

            </TouchableOpacity>

            <View style={styles.profileInfo}>

              {isEditMode ? (

                <TextInput

                  style={styles.editNameInput}

                  value={formData.name}

                  onChangeText={(text) => setFormData({ ...formData, name: text })}

                  placeholder="Name"

                  placeholderTextColor="#9CA3AF"

                />

              ) : (

                <Text style={styles.profileName}>{profile?.name || 'Dr. Ananya Sharma'}</Text>

              )}

              <View style={styles.registrationBadge}>

                <Ionicons name="shield-checkmark" size={rf(12)} color="#28A745" />

                <Text style={styles.registrationNumber}>

                  Reg No: {profile?.registrationNumber || 'VET123456'}

                </Text>

              </View>

            </View>

          </View>

        </View>

        {/* Contact Info Card */}

        <View style={styles.card}>

          <Text style={styles.cardTitle}>Contact Info</Text>

          <View style={styles.cardContent}>

            {/* Email */}

            <View style={styles.listItem}>

              <View style={styles.listItemContent}>

                <View style={styles.iconContainer}>

                  <Ionicons name="mail" size={rf(24)} color="#28A745" />

                </View>

                <View style={styles.listItemText}>

                  <Text style={styles.listItemLabel}>Email</Text>

                  {isEditMode ? (

                    <TextInput

                      style={styles.editInput}

                      value={formData.email}

                      onChangeText={(text) => setFormData({ ...formData, email: text })}

                      keyboardType="email-address"

                      editable={false}

                    />

                  ) : (

                    <Text style={styles.listItemValue}>{profile?.email || 'ananya.sharma@email.com'}</Text>

                  )}

                </View>

              </View>

            </View>

            <View style={styles.divider} />

            {/* Mobile */}

            <View style={styles.listItem}>

              <View style={styles.listItemContent}>

                <View style={styles.iconContainer}>

                  <Ionicons name="phone-portrait" size={rf(24)} color="#28A745" />

                </View>

                <View style={styles.listItemText}>

                  <Text style={styles.listItemLabel}>Mobile</Text>

                  {isEditMode ? (

                    <TextInput

                      style={styles.editInput}

                      value={formData.mobile}

                      onChangeText={(text) => setFormData({ ...formData, mobile: text })}

                      keyboardType="phone-pad"

                    />

                  ) : (

                    <Text style={styles.listItemValue}>{profile?.mobile || '+91 98765 43210'}</Text>

                  )}

                </View>

              </View>

            </View>

            <View style={styles.divider} />

            {/* Aadhaar Card */}

            <View style={styles.listItem}>

              <View style={styles.listItemContent}>

                <View style={styles.iconContainer}>

                  <Ionicons name="card" size={rf(24)} color="#28A745" />

                </View>

                <View style={styles.listItemText}>

                  <Text style={styles.listItemLabel}>Aadhaar Card</Text>

                  {isEditMode ? (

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

                    </View>

                  ) : (

                    <Text style={styles.listItemValue}>{aadhaarDisplay}</Text>

                  )}

                </View>

              </View>

            </View>

          </View>

        </View>

        {/* Clinic Details Card */}

        <View style={styles.card}>

          <Text style={styles.cardTitle}>Clinic Details</Text>

          <View style={styles.cardContent}>

            {/* Clinic Name */}

            <View style={styles.listItem}>

              <View style={styles.listItemContent}>

                <View style={styles.iconContainer}>

                  <Ionicons name="business" size={rf(24)} color="#28A745" />

                </View>

                <View style={styles.listItemText}>

                  <Text style={styles.listItemLabel}>Clinic Name</Text>

                  {isEditMode ? (

                    <TextInput

                      style={styles.editInput}

                      value={formData.clinicName}

                      onChangeText={(text) => setFormData({ ...formData, clinicName: text })}

                    />

                  ) : (

                    <Text style={styles.listItemValue}>{profile?.clinicName || 'Sharma Pet Clinic'}</Text>

                  )}

                </View>

              </View>

            </View>

            <View style={styles.divider} />

            {/* Clinic Address */}

            <View style={styles.listItem}>

              <View style={styles.listItemContent}>

                <View style={styles.iconContainer}>

                  <Ionicons name="location" size={rf(24)} color="#28A745" />

                </View>

                <View style={styles.listItemText}>

                  <Text style={styles.listItemLabel}>Clinic Address</Text>

                  {isEditMode ? (

                    <TextInput

                      style={styles.editInput}

                      value={formData.clinicAddress}

                      onChangeText={(text) => setFormData({ ...formData, clinicAddress: text })}

                      multiline

                    />

                  ) : (

                    <Text style={styles.listItemValue}>

                      {profile?.clinicAddress

                        ? (typeof profile.clinicAddress === 'object'

                          ? `${profile.clinicAddress.street || ''}, ${profile.clinicAddress.city || ''}, ${profile.clinicAddress.state || ''}`

                          : profile.clinicAddress)

                        : '123 Vet Street, Green Park, New Delhi'}

                    </Text>

                  )}

                </View>

              </View>

            </View>

            <View style={styles.divider} />

            {/* Open Days */}

            <View style={styles.listItem}>

              <View style={styles.listItemContent}>

                <View style={styles.iconContainer}>

                  <Ionicons name="calendar" size={rf(24)} color="#28A745" />

                </View>

                <View style={styles.listItemText}>

                  <Text style={styles.listItemLabel}>Open Days</Text>

                  {isEditMode ? (

                    <TextInput

                      style={styles.editInput}

                      value={formData.openDays}

                      onChangeText={(text) => setFormData({ ...formData, openDays: text })}

                      placeholder="e.g., Monday – Saturday"

                    />

                  ) : (

                    <Text style={styles.listItemValue}>{formData.openDays || 'Monday – Saturday'}</Text>

                  )}

                </View>

              </View>

            </View>

          </View>

        </View>

        {/* Modern Upload ID Proof Button */}

        <TouchableOpacity style={styles.uploadButtonCard} onPress={handleUploadIDProof} activeOpacity={0.8}>

          <View style={styles.uploadButtonGradient} />

          <View style={styles.uploadButtonContent}>

            <View style={styles.uploadIconContainer}>

              <Ionicons name="cloud-upload" size={rf(22)} color="#FFFFFF" />

            </View>

            <Text style={styles.uploadButtonText}>Upload ID Proof</Text>

            <Ionicons name="arrow-forward" size={rf(18)} color="#FFFFFF" />

          </View>

        </TouchableOpacity>

        {/* Ratings Card */}

        <View style={styles.card}>

          <Text style={styles.cardTitle}>Ratings</Text>

          <View style={styles.ratingsContent}>

            <View style={styles.ratingSummary}>

              <Text style={styles.ratingValue}>{rating.toFixed(1)}</Text>

              <View style={styles.starsContainer}>

                {renderStars(rating)}

              </View>

              <Text style={styles.ratingsCount}>{ratingsCount} reviews</Text>

            </View>

            <View style={styles.ratingDistribution}>

              {ratingDistribution.map((item, index) => (

                <View key={index} style={styles.ratingBarRow}>

                  <Text style={styles.ratingBarLabel}>{item.stars}</Text>

                  <View style={styles.ratingBarContainer}>

                    <View style={[styles.ratingBar, { width: `${item.percentage}%` }]} />

                  </View>

                  <Text style={styles.ratingBarPercentage}>{item.percentage}%</Text>

                </View>

              ))}

            </View>

          </View>

        </View>

        {isEditMode && (

          <TouchableOpacity style={styles.saveButton} onPress={handleSave} activeOpacity={0.8}>

            <View style={styles.saveButtonGradient} />

            <View style={styles.saveButtonContent}>

              <Ionicons name="checkmark-circle" size={rf(20)} color="#FFFFFF" />

              <Text style={styles.saveButtonText}>Save Changes</Text>

            </View>

          </TouchableOpacity>

        )}

        {/* Settings Card */}

        <View style={styles.card}>

          <Text style={styles.cardTitle}>Settings</Text>

          <View style={styles.cardContent}>

            {/* Change Password */}

            <TouchableOpacity

              style={styles.listItem}

              onPress={() => navigation.navigate('ChangePassword')}

              activeOpacity={0.7}

            >

              <View style={styles.listItemContent}>

                <View style={[styles.iconContainer, { backgroundColor: 'rgba(25, 118, 210, 0.1)' }]}>

                  <Ionicons name="lock-closed" size={rf(24)} color="#1976D2" />

                </View>

                <View style={styles.listItemText}>

                  <Text style={styles.listItemLabel}>Change Password</Text>

                </View>

                <Ionicons name="chevron-forward" size={rf(20)} color="#6C757D" />

              </View>

            </TouchableOpacity>

            <View style={styles.divider} />

            {/* Language Select */}

            <TouchableOpacity

              style={styles.listItem}

              onPress={() => navigation.navigate('LanguageSettings')}

              activeOpacity={0.7}

            >

              <View style={styles.listItemContent}>

                <View style={[styles.iconContainer, { backgroundColor: 'rgba(40, 167, 69, 0.1)' }]}>

                  <Ionicons name="language" size={rf(24)} color="#28A745" />

                </View>

                <View style={styles.listItemText}>

                  <Text style={styles.listItemLabel}>Language</Text>

                </View>

                <Ionicons name="chevron-forward" size={rf(20)} color="#6C757D" />

              </View>

            </TouchableOpacity>

            <View style={styles.divider} />

            {/* Logout */}

            <TouchableOpacity

              style={styles.listItem}

              onPress={handleLogout}

              activeOpacity={0.7}

            >

              <View style={styles.listItemContent}>

                <View style={[styles.iconContainer, { backgroundColor: 'rgba(220, 53, 69, 0.1)' }]}>

                  <Ionicons name="log-out" size={rf(24)} color="#DC3545" />

                </View>

                <View style={styles.listItemText}>

                  <Text style={[styles.listItemLabel, { color: '#DC3545', fontWeight: '600' }]}>Logout</Text>

                </View>

                <Ionicons name="chevron-forward" size={rf(20)} color="#6C757D" />

              </View>

            </TouchableOpacity>

          </View>

        </View>

      </ScrollView>

    </View>

  );

}

const styles = StyleSheet.create({

  container: {

    flex: 1,

    backgroundColor: '#F8FAFC',

  },

  loadingContainer: {

    justifyContent: 'center',

    alignItems: 'center',

  },

  header: {

    flexDirection: 'row',

    justifyContent: 'space-between',

    alignItems: 'center',

    paddingHorizontal: wp(4),

    paddingVertical: hp(2),

    backgroundColor: '#28A745',

    position: 'relative',

    overflow: 'hidden',

  },

  headerGradient: {

    position: 'absolute',

    top: 0,

    left: 0,

    right: 0,

    bottom: 0,

    backgroundColor: '#28A745',

    opacity: 0.95,

  },

  headerButton: {

    width: wp(11),

    height: wp(11),

    justifyContent: 'center',

    alignItems: 'center',

  },

  headerIconContainer: {

    width: wp(10),

    height: wp(10),

    borderRadius: wp(5),

    backgroundColor: 'rgba(255, 255, 255, 0.2)',

    justifyContent: 'center',

    alignItems: 'center',

  },

  headerTitle: {

    fontSize: rf(20),

    fontWeight: '700',

    color: '#FFFFFF',

    letterSpacing: 0.5,

  },

  scrollView: {

    flex: 1,

  },

  content: {

    padding: wp(4),

    paddingBottom: hp(20),

    paddingTop: hp(1),

  },

  profileHeaderCard: {

    backgroundColor: '#FFFFFF',

    borderRadius: rf(20),

    padding: wp(6),

    marginBottom: hp(2.5),

    marginTop: hp(-3),

    position: 'relative',

    overflow: 'hidden',

    ...Theme.shadows.lg,

    borderWidth: 1,

    borderColor: 'rgba(40, 167, 69, 0.1)',

  },

  profileHeaderGradient: {

    position: 'absolute',

    top: 0,

    left: 0,

    right: 0,

    height: hp(8),

    backgroundColor: 'rgba(40, 167, 69, 0.05)',

  },

  profileHeaderContent: {

    alignItems: 'center',

    gap: hp(1.5),

    zIndex: 1,

  },

  profileImageContainer: {

    position: 'relative',

    marginBottom: hp(0.5),

  },

  profileImage: {

    width: wp(28),

    height: wp(28),

    borderRadius: wp(14),

  },

  profileImagePlaceholder: {

    width: wp(28),

    height: wp(28),

    borderRadius: wp(14),

    backgroundColor: 'rgba(40, 167, 69, 0.1)',

    justifyContent: 'center',

    alignItems: 'center',

  },

  profileImageBorder: {

    position: 'absolute',

    top: -3,

    left: -3,

    right: -3,

    bottom: -3,

    borderRadius: wp(14.5),

    borderWidth: 3,

    borderColor: 'rgba(40, 167, 69, 0.2)',

  },

  editPhotoBadge: {

    position: 'absolute',

    bottom: 2,

    right: 2,

    width: wp(7),

    height: wp(7),

    borderRadius: wp(3.5),

    backgroundColor: '#28A745',

    justifyContent: 'center',

    alignItems: 'center',

    borderWidth: 3,

    borderColor: '#FFFFFF',

    ...Theme.shadows.md,

  },

  profileInfo: {

    alignItems: 'center',

    gap: hp(0.75),

  },

  profileName: {

    fontSize: rf(22),

    fontWeight: '700',

    color: '#1F2937',

    letterSpacing: 0.3,

  },

  editNameInput: {

    fontSize: rf(22),

    fontWeight: '700',

    color: '#1F2937',

    textAlign: 'center',

    borderBottomWidth: 2,

    borderBottomColor: '#28A745',

    paddingVertical: hp(0.5),

    minWidth: wp(60),

  },

  registrationBadge: {

    flexDirection: 'row',

    alignItems: 'center',

    gap: wp(1.5),

    backgroundColor: 'rgba(40, 167, 69, 0.1)',

    paddingHorizontal: wp(3),

    paddingVertical: hp(0.4),

    borderRadius: rf(12),

  },

  registrationNumber: {

    fontSize: rf(13),

    color: '#28A745',

    fontWeight: '600',

  },

  card: {

    backgroundColor: '#FFFFFF',

    borderRadius: rf(16),

    padding: wp(5),

    marginBottom: hp(2.5),

    ...Theme.shadows.lg,

    borderWidth: 1,

    borderColor: 'rgba(0, 0, 0, 0.05)',

  },

  cardTitle: {

    fontSize: rf(18),

    fontWeight: '700',

    color: '#1F2937',

    paddingHorizontal: wp(2),

    marginBottom: hp(1),

    letterSpacing: 0.2,

  },

  cardContent: {

    marginTop: hp(0.5),

  },

  listItem: {

    minHeight: hp(10),

    paddingVertical: hp(1.5),

    paddingHorizontal: wp(2),

    borderRadius: rf(12),

    marginVertical: hp(0.25),

  },

  listItemContent: {

    flexDirection: 'row',

    alignItems: 'center',

    gap: wp(4),

  },

  iconContainer: {

    width: wp(13),

    height: wp(13),

    borderRadius: rf(12),

    backgroundColor: 'rgba(40, 167, 69, 0.1)',

    justifyContent: 'center',

    alignItems: 'center',

    flexShrink: 0,

  },

  listItemText: {

    flex: 1,

    justifyContent: 'center',

  },

  listItemLabel: {

    fontSize: rf(13),

    color: '#6B7280',

    marginBottom: hp(0.3),

    fontWeight: '500',

  },

  listItemValue: {

    fontSize: rf(16),

    fontWeight: '600',

    color: '#1F2937',

    lineHeight: rf(22),

  },

  editInput: {

    fontSize: rf(16),

    fontWeight: '600',

    color: '#1F2937',

    borderBottomWidth: 2,

    borderBottomColor: '#28A745',

    paddingVertical: hp(0.3),

  },

  aadhaarInputContainer: {

    flex: 1,

    flexDirection: 'row',

    alignItems: 'center',

    gap: wp(2),

  },

  aadhaarInput: {

    flex: 1,

    fontSize: rf(16),

    color: '#1F2937',

    fontWeight: '500',

    borderWidth: 1,

    borderColor: '#D1D5DB',

    borderRadius: rf(8),

    paddingHorizontal: wp(3),

    paddingVertical: hp(0.8),

    backgroundColor: '#FFFFFF',

  },

  divider: {

    height: 1,

    backgroundColor: '#F3F4F6',

    marginHorizontal: wp(2),

    marginVertical: hp(0.5),

  },

  ratingsContent: {

    padding: wp(2),

    flexDirection: 'row',

    flexWrap: 'wrap',

    gap: wp(8),

  },

  ratingSummary: {

    gap: hp(0.5),

  },

  ratingValue: {

    fontSize: rf(36),

    fontWeight: '900',

    color: '#212529',

    letterSpacing: -0.5,

  },

  starsContainer: {

    flexDirection: 'row',

    gap: wp(0.5),

  },

  ratingsCount: {

    fontSize: rf(16),

    color: '#6C757D',

  },

  ratingDistribution: {

    flex: 1,

    minWidth: wp(50),

    gap: hp(0.75),

  },

  ratingBarRow: {

    flexDirection: 'row',

    alignItems: 'center',

    gap: wp(2),

  },

  ratingBarLabel: {

    fontSize: rf(14),

    color: '#212529',

    width: wp(5),

  },

  ratingBarContainer: {

    flex: 1,

    height: hp(0.5),

    backgroundColor: '#e9ecef',

    borderRadius: rf(2),

    overflow: 'hidden',

  },

  ratingBar: {

    height: '100%',

    backgroundColor: '#28A745',

    borderRadius: rf(2),

  },

  ratingBarPercentage: {

    fontSize: rf(14),

    color: '#6C757D',

    width: wp(10),

    textAlign: 'right',

  },

  saveButton: {

    borderRadius: rf(14),

    paddingVertical: hp(1.8),

    paddingHorizontal: wp(6),

    marginTop: hp(1),

    marginBottom: hp(2),

    position: 'relative',

    overflow: 'hidden',

    ...Theme.shadows.lg,

  },

  saveButtonGradient: {

    position: 'absolute',

    top: 0,

    left: 0,

    right: 0,

    bottom: 0,

    backgroundColor: '#28A745',

  },

  saveButtonContent: {

    flexDirection: 'row',

    alignItems: 'center',

    justifyContent: 'center',

    gap: wp(2),

    zIndex: 1,

  },

  saveButtonText: {

    color: '#FFFFFF',

    fontSize: rf(17),

    fontWeight: '700',

    letterSpacing: 0.5,

  },

  uploadButtonCard: {

    borderRadius: rf(16),

    paddingVertical: hp(2),

    paddingHorizontal: wp(5),

    marginBottom: hp(2.5),

    position: 'relative',

    overflow: 'hidden',

    ...Theme.shadows.lg,

  },

  uploadButtonGradient: {

    position: 'absolute',

    top: 0,

    left: 0,

    right: 0,

    bottom: 0,

    backgroundColor: '#28A745',

  },

  uploadButtonContent: {

    flexDirection: 'row',

    alignItems: 'center',

    justifyContent: 'center',

    gap: wp(3),

    zIndex: 1,

  },

  uploadIconContainer: {

    width: wp(10),

    height: wp(10),

    borderRadius: wp(5),

    backgroundColor: 'rgba(255, 255, 255, 0.2)',

    justifyContent: 'center',

    alignItems: 'center',

  },

  uploadButtonText: {

    color: '#FFFFFF',

    fontSize: rf(17),

    fontWeight: '700',

    letterSpacing: 0.5,

  },

});
