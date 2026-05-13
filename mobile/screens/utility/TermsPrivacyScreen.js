import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Theme } from '../../constants/Theme';

export default function TermsPrivacyScreen() {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Terms & Privacy</Text>
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        <Text style={styles.sectionTitle}>Terms of Service</Text>
        <Text style={styles.text}>
          Welcome to JEEVSARTHI. By using this application, you agree to comply
          with and be bound by the following terms and conditions.
        </Text>

        <Text style={styles.subsectionTitle}>1. Use of Service</Text>
        <Text style={styles.text}>
          JEEVSARTHI is an AI-powered livestock health platform designed to help
          farmers, veterinarians, and other stakeholders monitor antimicrobial usage
          and ensure food safety compliance.
        </Text>

        <Text style={styles.subsectionTitle}>2. User Responsibilities</Text>
        <Text style={styles.text}>
          Users are responsible for maintaining the accuracy of information
          provided and must comply with all applicable laws and regulations
          regarding livestock management and antimicrobial usage.
        </Text>

        <Text style={styles.subsectionTitle}>3. Data Accuracy</Text>
        <Text style={styles.text}>
          While JEEVSARTHI uses AI and blockchain technology to ensure data
          integrity, users are ultimately responsible for the accuracy of
          information they provide.
        </Text>

        <Text style={styles.sectionTitle}>Privacy Policy</Text>
        <Text style={styles.text}>
          Your privacy is important to us. This policy explains how we collect,
          use, and protect your information.
        </Text>

        <Text style={styles.subsectionTitle}>1. Information We Collect</Text>
        <Text style={styles.text}>
          We collect information you provide directly, including personal details,
          livestock data, treatment records, and location information necessary
          for service functionality.
        </Text>

        <Text style={styles.subsectionTitle}>2. How We Use Information</Text>
        <Text style={styles.text}>
          We use collected information to provide services, generate alerts,
          facilitate consultations, and ensure compliance with regulatory
          requirements.
        </Text>

        <Text style={styles.subsectionTitle}>3. Data Security</Text>
        <Text style={styles.text}>
          We implement blockchain technology and encryption to protect your data.
          However, no method of transmission over the internet is 100% secure.
        </Text>

        <Text style={styles.subsectionTitle}>4. Third-Party Services</Text>
        <Text style={styles.text}>
          We may use third-party services for analytics, authentication, and
          other functionalities. These services have their own privacy policies.
        </Text>

        <Text style={styles.sectionTitle}>Contact Us</Text>
        <Text style={styles.text}>
          For questions about these terms or privacy policy, please contact us at:
          support@jeevsarthi.com
        </Text>

        <Text style={styles.lastUpdated}>
          Last Updated: {new Date().toLocaleDateString()}
        </Text>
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
    padding: Theme.spacing.md,
    backgroundColor: Theme.colors.background,
    ...Theme.shadows.sm,
  },
  title: {
    fontSize: Theme.typography.fontSize.xl,
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
    textAlign: 'center',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: Theme.spacing.lg,
  },
  sectionTitle: {
    fontSize: Theme.typography.fontSize.xl,
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
    marginTop: Theme.spacing.lg,
    marginBottom: Theme.spacing.md,
  },
  subsectionTitle: {
    fontSize: Theme.typography.fontSize.lg,
    fontWeight: '600',
    color: Theme.colors.textPrimary,
    marginTop: Theme.spacing.md,
    marginBottom: Theme.spacing.sm,
  },
  text: {
    fontSize: Theme.typography.fontSize.md,
    color: Theme.colors.textSecondary,
    lineHeight: 24,
    marginBottom: Theme.spacing.md,
  },
  lastUpdated: {
    fontSize: Theme.typography.fontSize.sm,
    color: Theme.colors.textLight,
    marginTop: Theme.spacing.xl,
    fontStyle: 'italic',
  },
});

