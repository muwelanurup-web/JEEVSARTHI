import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  Modal,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../../constants/Theme';
import { useNavigation } from '@react-navigation/native';
import { wp, hp, rf } from '../../utils/responsive';
import { useAuth } from '../../context/AuthContext';

export default function ChemistProfileScreen() {
  const navigation = useNavigation();
  const { user, logout } = useAuth();
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#2E7D32', '#1976D2']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <Text style={styles.headerTitle}>Profile</Text>
      </LinearGradient>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        <View style={styles.profileSection}>
          {user?.avatar || user?.profilePhoto ? (
            <Image
              source={{ uri: user.avatar || user.profilePhoto }}
              style={styles.profileImage}
            />
          ) : (
            <View style={styles.profilePlaceholder}>
              <Ionicons name="person" size={rf(40)} color={Theme.colors.primaryGreen} />
            </View>
          )}
          <Text style={styles.profileName}>{user?.name || 'Chemist'}</Text>
          <Text style={styles.profileRole}>Medical Store Officer</Text>
        </View>

        <View style={styles.infoSection}>
          {user?.email && (
            <View style={styles.infoItem}>
              <Ionicons name="mail-outline" size={rf(20)} color={Theme.colors.textSecondary} />
              <Text style={styles.infoText}>{user.email}</Text>
            </View>
          )}
          {user?.phone && (
            <View style={styles.infoItem}>
              <Ionicons name="call-outline" size={rf(20)} color={Theme.colors.textSecondary} />
              <Text style={styles.infoText}>{user.phone}</Text>
            </View>
          )}
          <View style={styles.infoItem}>
            <Ionicons name="medical-outline" size={rf(20)} color={Theme.colors.textSecondary} />
            <Text style={styles.infoText}>Chemist</Text>
          </View>
          {user?.id && (
            <View style={styles.infoItem}>
              <Ionicons name="id-card-outline" size={rf(20)} color={Theme.colors.textSecondary} />
              <Text style={styles.infoText}>ID: {user.id}</Text>
            </View>
          )}
        </View>

        <TouchableOpacity
          style={styles.logoutButton}
          onPress={() => setShowLogoutModal(true)}
        >
          <Ionicons name="log-out-outline" size={rf(20)} color="#DC3545" />
          <Text style={styles.logoutButtonText}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Logout Confirmation Modal */}
      <Modal
        visible={showLogoutModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowLogoutModal(false)}
      >
        <View style={styles.logoutModalOverlay}>
          <View style={styles.logoutModalContent}>
            <View style={styles.logoutIconContainer}>
              <Ionicons name="log-out-outline" size={rf(48)} color="#DC3545" />
            </View>
            <Text style={styles.logoutModalTitle}>Logout</Text>
            <Text style={styles.logoutModalText}>
              Are you sure you want to logout?
            </Text>
            <View style={styles.logoutModalButtons}>
              <TouchableOpacity
                style={[styles.logoutModalButton, styles.logoutModalButtonCancel]}
                onPress={() => setShowLogoutModal(false)}
              >
                <Text style={styles.logoutModalButtonCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.logoutModalButton, styles.logoutModalButtonConfirm]}
                onPress={async () => {
                  await logout();
                  setShowLogoutModal(false);
                  navigation.replace('Onboarding');
                }}
              >
                <Text style={styles.logoutModalButtonConfirmText}>Logout</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  headerTitle: {
    fontSize: rf(20),
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: wp(4),
  },
  profileSection: {
    alignItems: 'center',
    paddingVertical: hp(4),
  },
  profileImage: {
    width: wp(25),
    height: wp(25),
    borderRadius: wp(12.5),
    marginBottom: hp(2),
  },
  profilePlaceholder: {
    width: wp(25),
    height: wp(25),
    borderRadius: wp(12.5),
    backgroundColor: Theme.colors.primaryGreen + '20',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: hp(2),
  },
  profileName: {
    fontSize: rf(22),
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
    marginBottom: hp(0.5),
  },
  profileRole: {
    fontSize: rf(14),
    color: Theme.colors.textSecondary,
  },
  infoSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: rf(12),
    padding: wp(4),
    marginBottom: hp(3),
    gap: hp(2),
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(3),
    paddingVertical: hp(1),
  },
  infoText: {
    fontSize: rf(15),
    color: Theme.colors.textPrimary,
    flex: 1,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: wp(2),
    paddingVertical: hp(1.5),
    borderRadius: rf(12),
    backgroundColor: '#FFF5F5',
    borderWidth: 1,
    borderColor: '#FEE2E2',
  },
  logoutButtonText: {
    fontSize: rf(16),
    fontWeight: '600',
    color: '#DC3545',
  },
  logoutModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: wp(8),
  },
  logoutModalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: rf(20),
    padding: wp(6),
    width: '100%',
    maxWidth: wp(85),
    alignItems: 'center',
  },
  logoutIconContainer: {
    width: wp(20),
    height: wp(20),
    borderRadius: wp(10),
    backgroundColor: '#FFF5F5',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: hp(2),
  },
  logoutModalTitle: {
    fontSize: rf(22),
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
    marginBottom: hp(1),
  },
  logoutModalText: {
    fontSize: rf(15),
    color: Theme.colors.textSecondary,
    textAlign: 'center',
    marginBottom: hp(3),
    lineHeight: rf(22),
  },
  logoutModalButtons: {
    flexDirection: 'row',
    gap: wp(3),
    width: '100%',
  },
  logoutModalButton: {
    flex: 1,
    paddingVertical: hp(1.5),
    borderRadius: rf(12),
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutModalButtonCancel: {
    backgroundColor: '#F3F4F6',
  },
  logoutModalButtonCancelText: {
    fontSize: rf(16),
    fontWeight: '600',
    color: Theme.colors.textPrimary,
  },
  logoutModalButtonConfirm: {
    backgroundColor: '#DC3545',
  },
  logoutModalButtonConfirmText: {
    fontSize: rf(16),
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

