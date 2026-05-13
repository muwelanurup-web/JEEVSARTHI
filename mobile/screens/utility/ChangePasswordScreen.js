import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { Theme } from '../../constants/Theme';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { useNavigation } from '@react-navigation/native';
import { authAPI } from '../../config/api';
import { useLanguage } from '../../context/LanguageContext';

export default function ChangePasswordScreen() {
  const navigation = useNavigation();
  const { t } = useLanguage();
  const [formData, setFormData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!formData.currentPassword || !formData.newPassword || !formData.confirmPassword) {
      Alert.alert(t('common.error'), t('profile.fillAllFields'));
      return;
    }

    if (formData.newPassword !== formData.confirmPassword) {
      Alert.alert(t('common.error'), t('profile.passwordsNotMatch'));
      return;
    }

    if (formData.newPassword.length < 6) {
      Alert.alert(t('common.error'), t('profile.passwordMinLength'));
      return;
    }

    setLoading(true);
    try {
      const response = await authAPI.changePassword({
        currentPassword: formData.currentPassword,
        newPassword: formData.newPassword,
      });

      if (response.data.success) {
        Alert.alert(t('common.success'), t('profile.passwordChanged'), [
          { text: t('common.ok'), onPress: () => navigation.goBack() },
        ]);
        // Clear form
        setFormData({
          currentPassword: '',
          newPassword: '',
          confirmPassword: '',
        });
      } else {
        Alert.alert(t('common.error'), response.data.message || t('common.error'));
      }
    } catch (error) {
      console.error('Change password error:', error);
      const errorMessage = error.response?.data?.message || 
                          error.response?.data?.error ||
                          error.message || 
                          t('profile.passwordChangeFailed');
      Alert.alert(t('common.error'), errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>← {t('common.back')}</Text>
        </TouchableOpacity>
        <Text style={styles.title}>{t('profile.changePassword')}</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        <Input
          label={t('profile.currentPassword')}
          value={formData.currentPassword}
          onChangeText={(text) => setFormData({ ...formData, currentPassword: text })}
          placeholder={t('profile.currentPassword')}
          secureTextEntry
        />

        <Input
          label={t('profile.newPassword')}
          value={formData.newPassword}
          onChangeText={(text) => setFormData({ ...formData, newPassword: text })}
          placeholder={t('profile.newPassword')}
          secureTextEntry
        />

        <Input
          label={t('profile.confirmNewPassword')}
          value={formData.confirmPassword}
          onChangeText={(text) => setFormData({ ...formData, confirmPassword: text })}
          placeholder={t('profile.confirmNewPassword')}
          secureTextEntry
        />

        <Button
          title={t('profile.changePassword')}
          onPress={handleSubmit}
          loading={loading}
          style={styles.submitButton}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.backgroundLight,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Theme.spacing.md,
    backgroundColor: Theme.colors.background,
    ...Theme.shadows.sm,
  },
  backButton: {
    fontSize: Theme.typography.fontSize.md,
    color: Theme.colors.techBlue,
  },
  title: {
    fontSize: Theme.typography.fontSize.xl,
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: Theme.spacing.md,
  },
  submitButton: {
    marginTop: Theme.spacing.md,
  },
});

