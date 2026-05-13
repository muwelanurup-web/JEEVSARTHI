import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Dimensions, TouchableOpacity, Animated, Image, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Circle, Rect, Polygon, G, Line, Ellipse } from 'react-native-svg';
import { Theme } from '../../constants/Theme';
import { useNavigation } from '@react-navigation/native';

const { width, height } = Dimensions.get('window');

export default function OnboardingScreen() {
  const navigation = useNavigation();
  
  // Animation values
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.8)).current;
  const taglineOpacity = useRef(new Animated.Value(0)).current;
  const taglineTranslateY = useRef(new Animated.Value(20)).current;
  const landscapeOpacity = useRef(new Animated.Value(0)).current;
  const buttonOpacity = useRef(new Animated.Value(0)).current;
  const buttonTranslateY = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    // Start animations
    Animated.parallel([
      // Logo animation
      Animated.parallel([
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.spring(logoScale, {
          toValue: 1,
          tension: 50,
          friction: 7,
          useNativeDriver: true,
        }),
      ]),
      // Tagline animation (delayed)
      Animated.parallel([
        Animated.timing(taglineOpacity, {
          toValue: 1,
          duration: 800,
          delay: 300,
          useNativeDriver: true,
        }),
        Animated.timing(taglineTranslateY, {
          toValue: 0,
          duration: 800,
          delay: 300,
          useNativeDriver: true,
        }),
      ]),
      // Landscape animation (delayed more)
      Animated.timing(landscapeOpacity, {
        toValue: 1,
        duration: 1000,
        delay: 500,
        useNativeDriver: true,
      }),
      // Button animation (delayed most)
      Animated.parallel([
        Animated.timing(buttonOpacity, {
          toValue: 1,
          duration: 600,
          delay: 800,
          useNativeDriver: true,
        }),
        Animated.timing(buttonTranslateY, {
          toValue: 0,
          duration: 600,
          delay: 800,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, []);

  const handleGetStarted = () => {
    navigation.navigate('DIDSignup');
  };

  const handleLogin = () => {
    navigation.navigate('DIDLogin');
  };

  return (
    <LinearGradient
      colors={[Theme.colors.primaryGreen, Theme.colors.techBlue]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      <View style={styles.content}>
        {/* Logo Container */}
        <Animated.View 
          style={[
            styles.logoContainer,
            {
              opacity: logoOpacity,
              transform: [{ scale: logoScale }],
            },
          ]}
        >
          {/* Shield Icon with glow effect */}
          <View style={styles.logoIconWrapper}>
            <Svg width={110} height={110} style={styles.logoIcon} viewBox="0 0 24 24">
              <Path
                d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-1.12 16.5c-2.4-1.11-4.13-3.48-4.6-6.23.23-.05.47-.07.71-.07 1.03 0 1.9.36 2.62 1.05.67.63 1 1.48 1 2.44v2.81zm1.12.5c-.34 0-.67-.03-1-.08v-3.73c0-1.3-.53-2.42-1.38-3.27C8.93 9.98 7.9 9.5 6.78 9.5c-.53 0-1.01.1-1.46.28.1-.51.24-.99.43-1.45l.23-.55.33-.76.2-.46c.33-.76.73-1.44 1.2-2.03l.08-.09.12-.13C8.69 3.2 9.89 2.5 11.25 2.5c.34 0 .68.04 1 .11v17.39zm1-.08V2.61c.32-.07.66-.11 1-.11 1.36 0 2.56.7 3.53 1.79l.12.13.08.09c.47.59.87 1.27 1.2 2.03l.2.46.33.76.23.55c.19.46.33.94.43 1.45-.45-.18-.93-.28-1.46-.28-1.12 0-2.15.48-2.83 1.21-.85.85-1.38 1.97-1.38 3.27v3.73c-.33.05-.66.08-1 .08z"
                fill="#FFFFFF"
              />
            </Svg>
          </View>
          
          {/* JEEVSARTHI Text */}
          <Text style={styles.logoText}>JEEVSARTHI</Text>
        </Animated.View>
        
        {/* Tagline */}
        <Animated.View
          style={[
            styles.taglineContainer,
            {
              opacity: taglineOpacity,
              transform: [{ translateY: taglineTranslateY }],
              marginTop: -Theme.spacing['2xl'], // Move up more
            },
          ]}
        >
          <Text style={styles.tagline}>𝓨𝓸𝓾𝓻 𝓛𝓲𝓿𝓮𝓼𝓽𝓸𝓬𝓴'𝓼 𝓵𝓲𝓯𝓮𝓵𝓲𝓷𝓮</Text>
        </Animated.View>
      </View>

      {/* Landscape Illustration Section */}
      <Animated.View 
        style={[
          styles.landscapeContainer,
          { opacity: landscapeOpacity }
        ]}
      >
        <Svg 
          width={width} 
          height={height * 0.35} 
          style={styles.landscape} 
          viewBox="0 0 390 350"
          preserveAspectRatio="xMidYMin slice"
        >
          {/* Slate colored hills - opacity 60 */}
          <Path
            d="M0 150 C40 120, 80 160, 120 140 S200 100, 250 130 S350 150, 390 120 L390 350 L0 350 Z"
            fill="#CBD5E1"
            opacity={0.6}
          />
          
          {/* Lime colored hills - opacity 70 */}
          <Path
            d="M0 200 C60 160, 120 220, 180 180 S280 150, 390 190 L390 350 L0 350 Z"
            fill="#D9F99D"
            opacity={0.7}
          />
          
          {/* Green foreground - opacity 80 */}
          <Path
            d="M0 350 V220 C50 240, 150 200, 250 250 C350 280, 390 260, 390 260 V350 H0Z"
            fill="#22C55E"
            opacity={0.8}
          />
          
          {/* Red Barn (Right side) - at translate(220, 160) */}
          <G transform="translate(220, 160)">
            <Rect height={80} width={120} x={0} y={40} fill="#DC2626" />
            <Path d="M-10 40 L60 0 L130 40 Z" fill="#991B1B" />
            <Rect height={10} width={60} x={0} y={90} fill="#B91C1C" />
            <Rect height={20} width={5} x={5} y={100} fill="#EF4444" />
            <Rect height={20} width={5} x={25} y={100} fill="#EF4444" />
            <Rect height={20} width={5} x={45} y={100} fill="#EF4444" />
            <Rect height={25} width={25} x={80} y={55} fill="#BAE6FD" />
            <Line stroke="#FFFFFF" strokeWidth={2} x1={92.5} x2={92.5} y1={55} y2={80} />
            <Line stroke="#FFFFFF" strokeWidth={2} x1={80} x2={105} y1={67.5} y2={67.5} />
          </G>
          
          {/* Red Tractor (Middle) - at translate(140, 240) */}
          <G transform="translate(140, 240)">
            <Rect height={25} width={40} x={0} y={0} fill="#B91C1C" />
            <Rect height={15} width={10} x={15} y={-15} fill="#B91C1C" />
            <Circle cx={5} cy={25} r={8} fill="#1F2937" />
            <Circle cx={35} cy={25} r={12} fill="#1F2937" />
          </G>
          
          {/* Tree 1 (Left) - at translate(180, 210) */}
          <G transform="translate(180, 210)">
            <Rect height={30} width={7} x={4} y={20} fill="#92400E" />
            <Circle cx={7.5} cy={10} r={15} fill="#65A30D" />
          </G>
          
          {/* Tree 2 (Left) - at translate(100, 200) */}
          <G transform="translate(100, 200)">
            <Rect height={40} width={7} x={4} y={20} fill="#92400E" />
            <Circle cx={7.5} cy={10} r={20} fill="#65A30D" />
          </G>
        </Svg>
      </Animated.View>

      {/* Get Started Button */}
      <Animated.View 
        style={[
          styles.buttonContainer,
          {
            opacity: buttonOpacity,
            transform: [{ translateY: buttonTranslateY }],
          },
        ]}
      >
        <TouchableOpacity 
          style={styles.getStartedButton} 
          onPress={handleGetStarted}
          activeOpacity={0.8}
        >
          <Text style={styles.getStartedText}>&lt;&lt; GET STARTED &gt;&gt;</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.loginButton} 
          onPress={handleLogin}
          activeOpacity={0.8}
        >
          <Text style={styles.loginButtonText}>Already have an account? Login</Text>
        </TouchableOpacity>
      </Animated.View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Theme.spacing.xl,
    paddingTop: Theme.spacing['1xl'],
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: Theme.spacing.xl,
  },
  logoIconWrapper: {
    marginBottom: Theme.spacing.md,
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 10,
  },
  logoIcon: {
    marginBottom: Theme.spacing.md,
  },
  logoText: {
    fontSize: Theme.typography.fontSize['2xl'],
    fontWeight: 'bold',
    color: '#FFFFFF',
    letterSpacing: 3,
    marginTop: Theme.spacing.md,
    textShadowColor: 'rgba(0, 0, 0, 0.2)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  taglineContainer: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tagline: {
    fontSize: Theme.typography.fontSize['4xl'],
    color: '#FFFFFF',
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 10, // Removed margin to move up
    fontWeight: '600',
    textShadowColor: 'rgba(0, 0, 0, 0.2)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
    paddingHorizontal: Theme.spacing.lg,
    alignSelf: 'center',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', // Cursive/fancy font
  },
  landscapeContainer: {
    position: 'absolute',
    bottom: 100,
    left: 0,
    right: 0,
    height: height * 0.35,
    overflow: 'hidden',
  },
  landscape: {
    width: '100%',
    height: '100%',
  },
  buttonContainer: {
    position: 'absolute',
    bottom: Theme.spacing.xl,
    left: Theme.spacing.lg,
    right: Theme.spacing.lg,
    alignItems: 'center',
    zIndex: 10,
  },
  getStartedButton: {
    backgroundColor: Theme.colors.primaryGreen,
    paddingVertical: Theme.spacing.lg + 4,
    paddingHorizontal: Theme.spacing.xl,
    borderRadius: Theme.borderRadius.xl,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  getStartedText: {
    color: '#FFFFFF',
    fontSize: Theme.typography.fontSize.lg + 2,
    fontWeight: 'bold',
    letterSpacing: 2,
    textShadowColor: 'rgba(0, 0, 0, 0.2)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  loginButton: {
    marginTop: Theme.spacing.md,
    backgroundColor: 'transparent',
    paddingVertical: Theme.spacing.md,
    paddingHorizontal: Theme.spacing.xl,
    borderRadius: Theme.borderRadius.xl,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.5)',
  },
  loginButtonText: {
    color: '#FFFFFF',
    fontSize: Theme.typography.fontSize.md,
    fontWeight: '600',
    letterSpacing: 1,
  },
});

