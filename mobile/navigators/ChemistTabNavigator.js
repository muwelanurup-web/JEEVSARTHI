import React from 'react';
import { TouchableOpacity, View } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { wp, hp, rf } from '../utils/responsive';
import { Theme } from '../constants/Theme';

// Chemist Screens
import ChemistDashboardScreen from '../screens/chemist/ChemistDashboardScreen';
import ChemistQRScannerScreen from '../screens/chemist/ChemistQRScannerScreen';
import ChemistPrescriptionHistoryScreen from '../screens/chemist/ChemistPrescriptionHistoryScreen';
import ChemistProfileScreen from '../screens/chemist/ChemistProfileScreen';

const Tab = createBottomTabNavigator();

export default function ChemistTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Theme.colors.primaryGreen,
        tabBarInactiveTintColor: '#9ca3af',
        tabBarStyle: {
          height: hp(9),
          paddingBottom: hp(1.5),
          paddingTop: hp(1.5),
          backgroundColor: Theme.colors.background,
          borderTopWidth: 0,
          elevation: 12,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -3 },
          shadowOpacity: 0.12,
          shadowRadius: 8,
          borderTopLeftRadius: 20,
          borderTopRightRadius: 20,
        },
        tabBarLabelStyle: {
          fontSize: rf(10.5),
          fontWeight: '700',
          marginTop: hp(0.3),
          letterSpacing: 0.2,
        },
        tabBarIconStyle: {
          marginTop: hp(0.5),
        },
        tabBarItemStyle: {
          paddingVertical: hp(0.5),
        },
      }}
    >
      <Tab.Screen
        name="ChemistDashboard"
        component={ChemistDashboardScreen}
        options={{
          tabBarLabel: 'Home',
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons 
              name={focused ? "home" : "home-outline"} 
              size={focused ? 26 : 24} 
              color={color} 
            />
          ),
        }}
      />
      <Tab.Screen
        name="ChemistScan"
        component={ChemistQRScannerScreen}
        options={{
          tabBarLabel: 'Scan',
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons 
              name={focused ? "qr-code" : "qr-code-outline"} 
              size={focused ? 26 : 24} 
              color={color} 
            />
          ),
        }}
      />
      <Tab.Screen
        name="ChemistHistory"
        component={ChemistPrescriptionHistoryScreen}
        options={{
          tabBarLabel: 'History',
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons 
              name={focused ? "time" : "time-outline"} 
              size={focused ? 26 : 24} 
              color={color} 
            />
          ),
        }}
      />
      <Tab.Screen
        name="ChemistProfile"
        component={ChemistProfileScreen}
        options={{
          tabBarLabel: 'Profile',
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons 
              name={focused ? "person" : "person-outline"} 
              size={focused ? 26 : 24} 
              color={color} 
            />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

