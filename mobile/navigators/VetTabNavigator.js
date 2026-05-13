import React from 'react';
import { TouchableOpacity, View } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { wp, hp, rf } from '../utils/responsive';
import { Theme } from '../constants/Theme';

// Vet Screens
import VetDashboard from '../screens/vet/VetDashboard';
import ConsultationRequestsScreen from '../screens/vet/ConsultationRequestsScreen';
import AddPrescriptionScreen from '../screens/vet/AddPrescriptionScreen';
import VetProfileScreen from '../screens/vet/VetProfileScreen';
import QRScannerScreen from '../screens/farmer/QRScannerScreen';

const Tab = createBottomTabNavigator();

export default function VetTabNavigator() {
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
        name="VetDashboard"
        component={VetDashboard}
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
        name="ConsultationRequests"
        component={ConsultationRequestsScreen}
        options={{
          tabBarLabel: 'Chat',
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons 
              name={focused ? "chatbubbles" : "chatbubbles-outline"} 
              size={focused ? 26 : 24} 
              color={color} 
            />
          ),
        }}
      />
      {/* Center QR Scan Button */}
      <Tab.Screen
        name="VetScanQR"
        component={QRScannerScreen}
        options={{
          tabBarLabel: '',
          tabBarIcon: () => null,
          tabBarButton: (props) => (
            <TouchableOpacity
              {...props}
              activeOpacity={0.9}
              style={{
                top: -hp(2.5), // raise the FAB a bit more
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <View
                style={{
                  width: wp(14),
                  height: wp(14),
                  borderRadius: wp(8),
                  backgroundColor: '#257a7c',
                  justifyContent: 'center',
                  alignItems: 'center',
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.2,
                  shadowRadius: 8,
                  elevation: 6,
                }}
              >
                <Ionicons name="qr-code" size={26} color="#FFFFFF" />
              </View>
            </TouchableOpacity>
          ),
        }}
      />
      <Tab.Screen
        name="AddPrescription"
        component={AddPrescriptionScreen}
        options={{
          tabBarLabel: 'Add Prescription',
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons
              name={focused ? 'add-circle' : 'add-circle-outline'}
              size={focused ? 26 : 24}
              color={color}
            />
          ),
        }}
      />
      <Tab.Screen
        name="VetProfile"
        component={VetProfileScreen}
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

