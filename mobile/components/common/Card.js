import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Theme } from '../../constants/Theme';
import { wp, rf } from '../../utils/responsive';

export const Card = ({ children, style }) => {
  return (
    <View style={[styles.card, style]}>
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: Theme.colors.background,
    borderRadius: Theme.borderRadius.md,
    padding: Theme.spacing.md,
    ...Theme.shadows.md,
    width: '100%',
    maxWidth: wp(95),
  },
});

