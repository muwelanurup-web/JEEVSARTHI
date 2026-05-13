import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Animated, Dimensions, Platform, TextInput, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../../constants/Theme';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { wp, hp, rf } from '../../utils/responsive';
import { signInWithGoogle } from '../../utils/googleAuth';
import * as SecureStore from 'expo-secure-store';

const { width, height } = Dimensions.get('window');

export default function LoginScreen() {
  const navigation = useNavigation();
  const { login, register, user, googleAuth } = useAuth();
  const { t } = useLanguage();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [loading, setLoading] = useState(false);

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const handleAuth = async () => {
    if (!email || !password) {
      Alert.alert(t('common.error'), t('profile.fillAllFields'));
      return;
    }

    setLoading(true);
    try {
      if (isLogin) {
        const result = await login(email, password);
        if (result.success) {
          // Check user role from login response
          const loggedInUser = result.user;
          const userRole = loggedInUser?.role?.toLowerCase()?.trim();
          
          // Debug: Log user role
          console.log('User role after login:', userRole, 'Full user:', loggedInUser);
          
          // Navigate based on role - Use reset to clear navigation stack
          console.log('🔵 Login - User role:', userRole, 'Full user object:', loggedInUser);
          
          if (userRole === 'farmer') {
            console.log('🟢 Navigating to FarmerDashboard');
            navigation.reset({
              index: 0,
              routes: [{ name: 'FarmerDashboard' }],
            });
          } else if (userRole === 'vet') {
            console.log('🟢 Navigating to VetMain');
            navigation.reset({
              index: 0,
              routes: [{ name: 'VetMain' }],
            });
          } else if (userRole === 'chemist') {
            console.log('🟢 Navigating to ChemistMain after login');
            try {
              // Set flag to skip splash screen check
              await SecureStore.setItemAsync('skipSplash', 'true');
              // Small delay to ensure state is saved
              setTimeout(() => {
                navigation.reset({
                  index: 0,
                  routes: [{ name: 'ChemistMain' }],
                });
                console.log('✅ Navigation reset successful to ChemistMain');
              }, 100);
            } catch (navError) {
              console.error('❌ Navigation error:', navError);
              Alert.alert('Navigation Error', `Failed to navigate: ${navError.message}`);
            }
          } else if (userRole) {
            // User has a role but not farmer/vet/chemist - go to role selection
            console.log('User role not supported for mobile app:', userRole);
            Alert.alert(
              t('common.error'),
              `Role '${userRole}' is not supported in mobile app. Please contact administrator.`
            );
          } else {
            // User doesn't have role, go to role selection
            console.log('No valid role found, navigating to RoleSelection');
            navigation.replace('RoleSelection');
          }
        } else {
          Alert.alert(t('common.error'), result.error || 'Login failed. Please try again.');
        }
      } else {
        // Registration
        if (!name || !mobile) {
          Alert.alert(t('common.error'), t('profile.fillAllFields'));
          return;
        }
        
        const result = await register({
          name,
          email,
          password,
          phone: mobile, // Backend expects 'phone' not 'mobile'
          role: 'farmer', // Temporary default, will be updated in RoleSelection
        });
        
        if (result.success) {
          // After signup, always go to role selection
          navigation.replace('RoleSelection');
        } else {
          Alert.alert(t('common.error'), result.error);
        }
      }
    } catch (error) {
      Alert.alert(t('common.error'), t('auth.errorOccurred'));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      // Step 1: Get Google user data
      const googleResult = await signInWithGoogle();
      
      if (!googleResult.success) {
        Alert.alert(t('common.error'), googleResult.error || t('auth.googleSignInFailed'));
        setLoading(false);
        return;
      }

      // Step 2: Determine if it's login or signup
      if (isLogin) {
        // LOGIN: Try to authenticate without role
        const googleAuthResult = await googleAuth(googleResult.data, null);
        
        if (googleAuthResult.success) {
          const loggedInUser = googleAuthResult.user;
          
          // Check if user has a role
          if (loggedInUser?.role && (loggedInUser.role === 'farmer' || loggedInUser.role === 'vet')) {
            // User has role, navigate to their dashboard
            if (loggedInUser.role === 'farmer') {
              navigation.replace('FarmerDashboard');
            } else if (loggedInUser.role === 'vet') {
              navigation.replace('VetMain');
            }
          } else {
            // User doesn't have role, go to role selection
            navigation.replace('RoleSelection');
          }
        } else {
          Alert.alert(t('common.error'), googleAuthResult.error || t('auth.googleLoginFailed'));
        }
      } else {
        // SIGNUP: For signup, navigate to RoleSelection first
        // Store Google data temporarily and get role, then authenticate
        // We'll handle this in RoleSelectionScreen
        navigation.navigate('RoleSelection', { 
          googleAuthData: googleResult.data 
        });
      }
    } catch (error) {
      console.error('Google auth error:', error);
      Alert.alert(t('common.error'), t('auth.googleAuthError'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient
      colors={[Theme.colors.primaryGreen, Theme.colors.techBlue, '#1E40AF']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      {/* Decorative circles */}
      <View style={styles.decorativeCircle1} />
      <View style={styles.decorativeCircle2} />
      <View style={styles.decorativeCircle3} />

      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          style={[
            styles.animatedContainer,
            {
              opacity: fadeAnim,
              transform: [
                { translateY: slideAnim },
                { scale: scaleAnim }
              ],
            },
          ]}
        >
          {/* Header Section */}
          <View style={styles.header}>
            <View style={styles.logoContainer}>
              <LinearGradient
                colors={['rgba(255, 255, 255, 0.3)', 'rgba(255, 255, 255, 0.1)']}
                style={styles.logoGradient}
              >
                <Ionicons name="shield-checkmark" size={rf(48)} color="#FFFFFF" />
              </LinearGradient>
            </View>
            <Text style={styles.logoText}>JEEVSARTHI</Text>
            <Text style={styles.subtitle}>
              {isLogin ? t('auth.welcomeBack') : t('auth.createAccount')}
            </Text>
          </View>

          {/* Form Card */}
          <View style={styles.formCard}>
            <View style={styles.form}>
              {!isLogin && (
                <View style={styles.inputContainer}>
                  <Text style={styles.inputLabel}>{t('auth.fullName')}</Text>
                  <View style={styles.inputWrapper}>
                    <Ionicons name="person-outline" size={rf(20)} color={Theme.colors.primaryGreen} style={styles.inputIcon} />
                    <TextInput
                      style={styles.textInput}
                      value={name}
                      onChangeText={setName}
                      placeholder={t('auth.enterYourName')}
                      placeholderTextColor={Theme.colors.textLight}
                    />
                  </View>
                </View>
              )}
              
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>{t('auth.email')}</Text>
                <View style={styles.inputWrapper}>
                  <Ionicons name="mail-outline" size={rf(20)} color={Theme.colors.primaryGreen} style={styles.inputIcon} />
                  <TextInput
                    style={styles.textInput}
                    value={email}
                    onChangeText={setEmail}
                    placeholder={t('auth.enterYourEmail')}
                    placeholderTextColor={Theme.colors.textLight}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>{t('auth.password')}</Text>
                <View style={styles.inputWrapper}>
                  <Ionicons name="lock-closed-outline" size={rf(20)} color={Theme.colors.primaryGreen} style={styles.inputIcon} />
                  <TextInput
                    style={styles.textInput}
                    value={password}
                    onChangeText={setPassword}
                    placeholder={t('auth.enterYourPassword')}
                    placeholderTextColor={Theme.colors.textLight}
                    secureTextEntry
                  />
                </View>
              </View>

              {!isLogin && (
                <View style={styles.inputContainer}>
                  <Text style={styles.inputLabel}>{t('auth.mobileNumber')}</Text>
                  <View style={styles.inputWrapper}>
                    <Ionicons name="call-outline" size={rf(20)} color={Theme.colors.primaryGreen} style={styles.inputIcon} />
                    <TextInput
                      style={styles.textInput}
                      value={mobile}
                      onChangeText={setMobile}
                      placeholder={t('auth.enterYourMobile')}
                      placeholderTextColor={Theme.colors.textLight}
                      keyboardType="phone-pad"
                    />
                  </View>
                </View>
              )}

              <TouchableOpacity
                onPress={handleAuth}
                disabled={loading}
                style={styles.authButton}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={[Theme.colors.primaryGreen, '#1B5E20']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.buttonGradient}
                >
                  {loading ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <Text style={styles.buttonText}>
                      {isLogin ? t('auth.login') : t('auth.signup')}
                    </Text>
                  )}
                </LinearGradient>
              </TouchableOpacity>

              <View style={styles.divider}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>{t('auth.orContinueWith')}</Text>
                <View style={styles.dividerLine} />
              </View>

              <TouchableOpacity
                onPress={handleGoogleLogin}
                disabled={loading}
                style={styles.googleButton}
                activeOpacity={0.8}
              >
                <View style={styles.googleButtonContent}>
                  <Ionicons name="logo-google" size={rf(20)} color="#DB4437" />
                  <Text style={styles.googleButtonText}>Continue with Google</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => navigation.navigate('SendOTP')}
                disabled={loading}
                style={styles.phoneButton}
                activeOpacity={0.8}
              >
                <View style={styles.phoneButtonContent}>
                  <Ionicons name="call-outline" size={rf(20)} color={Theme.colors.techBlue} />
                  <Text style={styles.phoneButtonText}>
                    {isLogin ? 'Login with Phone' : 'Sign up with Phone'}
                  </Text>
                </View>
              </TouchableOpacity>

              {isLogin && (
                <>
                  <TouchableOpacity
                    onPress={() => navigation.navigate('DIDLogin')}
                    disabled={loading}
                    style={styles.didButton}
                    activeOpacity={0.8}
                  >
                    <View style={styles.didButtonContent}>
                      <Ionicons name="shield-checkmark" size={rf(20)} color={Theme.colors.primaryGreen} />
                      <Text style={styles.didButtonText}>Login with DID (Secure)</Text>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => navigation.navigate('FaceLogin')}
                    disabled={loading}
                    style={styles.faceButton}
                    activeOpacity={0.8}
                  >
                    <View style={styles.faceButtonContent}>
                      <Ionicons name="scan-circle-outline" size={rf(20)} color="#9C27B0" />
                      <Text style={styles.faceButtonText}>Login with Face</Text>
                    </View>
                  </TouchableOpacity>
                </>
              )}

              <TouchableOpacity
                onPress={() => setIsLogin(!isLogin)}
                style={styles.switchContainer}
                activeOpacity={0.7}
              >
                <Text style={styles.switchText}>
                  {isLogin
                    ? `${t('auth.dontHaveAccount')} ` : `${t('auth.alreadyHaveAccount')} `}
                  <Text style={styles.switchTextBold}>
                    {isLogin ? t('auth.signup') : t('auth.login')}
                  </Text>
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </Animated.View>
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Theme.spacing.lg,
    paddingTop: hp(6),
    paddingBottom: hp(4),
    minHeight: height,
  },
  animatedContainer: {
    width: '100%',
  },
  decorativeCircle1: {
    position: 'absolute',
    width: width * 0.8,
    height: width * 0.8,
    borderRadius: width * 0.4,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    top: -width * 0.3,
    right: -width * 0.2,
  },
  decorativeCircle2: {
    position: 'absolute',
    width: width * 0.6,
    height: width * 0.6,
    borderRadius: width * 0.3,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    top: hp(15),
    left: -width * 0.15,
  },
  decorativeCircle3: {
    position: 'absolute',
    width: width * 0.5,
    height: width * 0.5,
    borderRadius: width * 0.25,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    bottom: hp(20),
    right: -width * 0.1,
  },
  header: {
    alignItems: 'center',
    marginBottom: Theme.spacing,
    width: '100%',
  },
  logoContainer: {
    marginBottom: Theme.spacing.md,
  },
  logoGradient: {
    width: rf(100),
    height: rf(100),
    borderRadius: rf(50),
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  logoText: {
    fontSize: rf(Theme.typography.fontSize['3xl']),
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: Theme.spacing.xs,
    textAlign: 'center',
    letterSpacing: 2,
    textShadowColor: 'rgba(0, 0, 0, 0.2)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  subtitle: {
    fontSize: rf(Theme.typography.fontSize.md),
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
    fontWeight: '500',
  },
  formCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: Theme.borderRadius.xl,
    padding: Theme.spacing.xl,
    marginTop: Theme.spacing.lg,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.15,
        shadowRadius: 16,
      },
      android: {
        elevation: 12,
      },
    }),
  },
  form: {
    width: '100%',
  },
  inputContainer: {
    marginBottom: Theme.spacing.md,
    width: '100%',
  },
  inputLabel: {
    fontSize: rf(Theme.typography.fontSize.sm),
    fontWeight: '600',
    color: Theme.colors.textPrimary,
    marginBottom: Theme.spacing.xs,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: Theme.borderRadius.md,
    backgroundColor: Theme.colors.background,
    paddingHorizontal: Theme.spacing.md,
    minHeight: rf(48),
  },
  inputIcon: {
    marginRight: Theme.spacing.sm,
  },
  textInput: {
    flex: 1,
    fontSize: rf(Theme.typography.fontSize.md),
    color: Theme.colors.textPrimary,
    paddingVertical: Theme.spacing.sm,
  },
  authButton: {
    marginTop: Theme.spacing.lg,
    borderRadius: Theme.borderRadius.lg,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: Theme.colors.primaryGreen,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  buttonGradient: {
    paddingVertical: Theme.spacing.md + 4,
    paddingHorizontal: Theme.spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Theme.borderRadius.lg,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: rf(Theme.typography.fontSize.lg),
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: Theme.spacing.lg,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Theme.colors.border,
  },
  dividerText: {
    marginHorizontal: Theme.spacing.md,
    color: Theme.colors.textSecondary,
    fontSize: rf(Theme.typography.fontSize.sm),
    fontWeight: '500',
  },
  googleButton: {
    marginTop: Theme.spacing.md,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: Theme.colors.border,
    borderRadius: Theme.borderRadius.lg,
    paddingVertical: Theme.spacing.md + 4,
    paddingHorizontal: Theme.spacing.lg,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  googleButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Theme.spacing.sm,
  },
  googleButtonText: {
    color: Theme.colors.textPrimary,
    fontSize: rf(Theme.typography.fontSize.md),
    fontWeight: '600',
  },
  phoneButton: {
    marginTop: Theme.spacing.md,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: Theme.colors.techBlue,
    borderRadius: Theme.borderRadius.lg,
    paddingVertical: Theme.spacing.md + 4,
    paddingHorizontal: Theme.spacing.lg,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  phoneButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Theme.spacing.sm,
  },
  phoneButtonText: {
    color: Theme.colors.techBlue,
    fontSize: rf(Theme.typography.fontSize.md),
    fontWeight: '600',
  },
  didButton: {
    marginTop: Theme.spacing.md,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: Theme.colors.primaryGreen,
    borderRadius: Theme.borderRadius.lg,
    paddingVertical: Theme.spacing.md + 4,
    paddingHorizontal: Theme.spacing.lg,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  didButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Theme.spacing.sm,
  },
  didButtonText: {
    color: Theme.colors.primaryGreen,
    fontSize: rf(Theme.typography.fontSize.md),
    fontWeight: '600',
  },
  faceButton: {
    marginTop: Theme.spacing.md,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#9C27B0',
    borderRadius: Theme.borderRadius.lg,
    paddingVertical: Theme.spacing.md + 4,
    paddingHorizontal: Theme.spacing.lg,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  faceButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Theme.spacing.sm,
  },
  faceButtonText: {
    color: '#9C27B0',
    fontSize: rf(Theme.typography.fontSize.md),
    fontWeight: '600',
  },
  switchContainer: {
    marginTop: Theme.spacing.lg,
    alignItems: 'center',
    paddingVertical: Theme.spacing.sm,
  },
  switchText: {
    color: Theme.colors.textSecondary,
    fontSize: rf(Theme.typography.fontSize.md),
    textAlign: 'center',
  },
  switchTextBold: {
    color: Theme.colors.primaryGreen,
    fontWeight: 'bold',
  },
});

