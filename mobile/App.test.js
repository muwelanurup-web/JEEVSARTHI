import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { AppRegistry } from 'react-native';

// Minimal test app
function TestApp() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>JEEVSARTHI App Loading...</Text>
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
    fontSize: 20,
  },
});

export default TestApp;

