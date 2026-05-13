import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

// Minimal test app
export default function App() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>JEEVSARTHI App</Text>
      <Text style={styles.subtext}>App is loading...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#2E7D32',
  },
  text: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  subtext: {
    color: '#FFFFFF',
    fontSize: 16,
    opacity: 0.8,
  },
});

