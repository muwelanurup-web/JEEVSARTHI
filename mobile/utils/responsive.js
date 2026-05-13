import { Dimensions, PixelRatio } from 'react-native';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Base dimensions (iPhone 12/13/14 - 390x844)
const BASE_WIDTH = 390;
const BASE_HEIGHT = 844;

// Scale factor
const scale = SCREEN_WIDTH / BASE_WIDTH;
const verticalScale = SCREEN_HEIGHT / BASE_HEIGHT;

// Moderate scale - for font sizes
const moderateScale = (size, factor = 0.5) => {
  return size + (scale - 1) * size * factor;
};

/**
 * Responsive width - scales based on screen width
 */
export const wp = (percentage) => {
  return (percentage * SCREEN_WIDTH) / 100;
};

/**
 * Responsive height - scales based on screen height
 */
export const hp = (percentage) => {
  return (percentage * SCREEN_HEIGHT) / 100;
};

/**
 * Scale font size responsively
 */
export const rf = (size) => {
  return moderateScale(size);
};

/**
 * Scale dimensions horizontally
 */
export const rs = (size) => {
  return size * scale;
};

/**
 * Scale dimensions vertically
 */
export const rv = (size) => {
  return size * verticalScale;
};

/**
 * Get screen dimensions
 */
export const getScreenDimensions = () => ({
  width: SCREEN_WIDTH,
  height: SCREEN_HEIGHT,
  scale,
  verticalScale,
});

/**
 * Check if device is tablet
 */
export const isTablet = () => {
  return SCREEN_WIDTH >= 768;
};

/**
 * Check if device is small screen
 */
export const isSmallScreen = () => {
  return SCREEN_WIDTH < 375;
};

/**
 * Check if device is large screen
 */
export const isLargeScreen = () => {
  return SCREEN_WIDTH >= 414;
};

/**
 * Get responsive spacing
 */
export const getResponsiveSpacing = (baseSpacing) => {
  if (isTablet()) {
    return baseSpacing * 1.5;
  }
  if (isSmallScreen()) {
    return baseSpacing * 0.9;
  }
  return baseSpacing;
};

/**
 * Get responsive font size
 */
export const getResponsiveFontSize = (baseSize) => {
  if (isTablet()) {
    return baseSize * 1.2;
  }
  if (isSmallScreen()) {
    return baseSize * 0.9;
  }
  return baseSize;
};

export default {
  wp,
  hp,
  rf,
  rs,
  rv,
  getScreenDimensions,
  isTablet,
  isSmallScreen,
  isLargeScreen,
  getResponsiveSpacing,
  getResponsiveFontSize,
};

