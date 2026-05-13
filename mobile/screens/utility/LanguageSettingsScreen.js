import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Theme } from '../../constants/Theme';
import { Card } from '../../components/common/Card';
import { useNavigation } from '@react-navigation/native';
import { useLanguage } from '../../context/LanguageContext';

const languages = [
  { code: 'hi', nameKey: 'language.hindi', native: 'हिंदी' },
  { code: 'en', nameKey: 'language.english', native: 'English' },
  { code: 'mr', nameKey: 'language.marathi', native: 'मराठी' },
  { code: 'gu', nameKey: 'language.gujarati', native: 'ગુજરાતી' },
];

export default function LanguageSettingsScreen() {
  const navigation = useNavigation();
  const { language, changeLanguage, t } = useLanguage();
  const [selectedLanguage, setSelectedLanguage] = useState(language);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setSelectedLanguage(language);
  }, [language]);

  const handleLanguageSelect = async (code) => {
    if (code === selectedLanguage) return; // Already selected
    
    setLoading(true);
    try {
      await changeLanguage(code);
      setSelectedLanguage(code);
      
      // Show success message in selected language
      Alert.alert(
        t('language.languageChanged'),
        t('language.languageChangedMessage'),
        [{ text: t('common.ok') }]
      );
    } catch (error) {
      console.error('Error changing language:', error);
      Alert.alert(t('common.error'), t('common.error'));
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
        <Text style={styles.title}>{t('language.languageSettings')}</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        <Text style={styles.subtitle}>{t('language.selectLanguage')}</Text>

        {languages.map((lang) => (
          <TouchableOpacity
            key={lang.code}
            style={[
              styles.languageCard,
              selectedLanguage === lang.code && styles.languageCardActive,
              loading && styles.languageCardDisabled,
            ]}
            onPress={() => handleLanguageSelect(lang.code)}
            disabled={loading}
          >
            <View style={styles.languageInfo}>
              <Text style={styles.languageName}>{t(lang.nameKey)}</Text>
              <Text style={styles.languageNative}>{lang.native}</Text>
            </View>
            {selectedLanguage === lang.code && (
              <Text style={styles.checkmark}>✓</Text>
            )}
          </TouchableOpacity>
        ))}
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
  subtitle: {
    fontSize: Theme.typography.fontSize.md,
    color: Theme.colors.textSecondary,
    marginBottom: Theme.spacing.lg,
  },
  languageCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Theme.colors.background,
    padding: Theme.spacing.md,
    borderRadius: Theme.borderRadius.md,
    marginBottom: Theme.spacing.sm,
    ...Theme.shadows.sm,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  languageCardActive: {
    borderColor: Theme.colors.primaryGreen,
    backgroundColor: Theme.colors.backgroundLight,
  },
  languageInfo: {
    flex: 1,
  },
  languageName: {
    fontSize: Theme.typography.fontSize.md,
    fontWeight: '600',
    color: Theme.colors.textPrimary,
    marginBottom: Theme.spacing.xs,
  },
  languageNative: {
    fontSize: Theme.typography.fontSize.sm,
    color: Theme.colors.textSecondary,
  },
  checkmark: {
    fontSize: Theme.typography.fontSize.lg,
    color: Theme.colors.primaryGreen,
    fontWeight: 'bold',
  },
  languageCardDisabled: {
    opacity: 0.6,
  },
});

