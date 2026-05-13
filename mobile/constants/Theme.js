import { Colors } from './Colors';
import { 
  getResponsiveSpacing, 
  getResponsiveFontSize, 
  isTablet,
  wp,
  hp 
} from '../utils/responsive';

// Base spacing values
const baseSpacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  '2xl': 48,
};

// Base font sizes
const baseFontSizes = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 20,
  '2xl': 24,
  '3xl': 30,
  '4xl': 36,
};

// Generate responsive spacing
const spacing = Object.keys(baseSpacing).reduce((acc, key) => {
  acc[key] = getResponsiveSpacing(baseSpacing[key]);
  return acc;
}, {});

// Generate responsive font sizes
const fontSize = Object.keys(baseFontSizes).reduce((acc, key) => {
  acc[key] = getResponsiveFontSize(baseFontSizes[key]);
  return acc;
}, {});

export const Theme = {
  colors: Colors,
  
  // Responsive Spacing
  spacing,
  
  // Responsive Border Radius
  borderRadius: {
    sm: isTablet() ? 10 : 8,
    md: isTablet() ? 20 : 16,
    lg: isTablet() ? 28 : 24,
    xl: isTablet() ? 36 : 32,
    full: 9999,
  },
  
  // Typography
  typography: {
    fontFamily: {
      regular: 'System',
      medium: 'System',
      bold: 'System',
    },
    fontSize,
  },
  
  // Responsive Shadows
  shadows: {
    sm: {
      shadowColor: Colors.shadow,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.1,
      shadowRadius: isTablet() ? 3 : 2,
      elevation: 2,
    },
    md: {
      shadowColor: Colors.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.15,
      shadowRadius: isTablet() ? 5 : 4,
      elevation: 4,
    },
    lg: {
      shadowColor: Colors.shadow,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.2,
      shadowRadius: isTablet() ? 10 : 8,
      elevation: 8,
    },
  },
  
  // Responsive utilities
  responsive: {
    wp,
    hp,
    isTablet: isTablet(),
  },
};

