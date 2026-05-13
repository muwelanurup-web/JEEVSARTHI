import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { SocketProvider } from './context/SocketContext';
import { Theme } from './constants/Theme';

// Initialize Firebase early to ensure it's ready
import './services/firebase';

// Screens - Import all screens
import SplashScreen from './screens/auth/SplashScreen';
import OnboardingScreen from './screens/auth/OnboardingScreen';
import LoginScreen from './screens/auth/LoginScreen';
import SendOTPScreen from './screens/auth/SendOTPScreen';
import VerifyOTPScreen from './screens/auth/VerifyOTPScreen';
import RoleSelectionScreen from './screens/auth/RoleSelectionScreen';
import LocationPermissionScreen from './screens/auth/LocationPermissionScreen';
import DIDSignupScreen from './screens/auth/DIDSignupScreen';
import DIDLoginScreen from './screens/auth/DIDLoginScreen';
import RecoverAccountScreen from './screens/auth/RecoverAccountScreen';
import AESRecoveryScreen from './screens/auth/AESRecoveryScreen';
import FaceRegisterScreen from './screens/auth/FaceRegisterScreen';
import FaceLoginScreen from './screens/auth/FaceLoginScreen';

// Farmer Screens
import FarmerDashboard from './screens/farmer/FarmerDashboard';
import TotalAnimalsScreen from './screens/farmer/TotalAnimalsScreen';
import AddAnimalScreen from './screens/farmer/AddAnimalScreen';
import QRScannerScreen from './screens/farmer/QRScannerScreen';
import AnimalDetailsScreen from './screens/farmer/AnimalDetailsScreen';
import FarmerProfileScreen from './screens/farmer/FarmerProfileScreen';
import ActiveTreatmentsScreen from './screens/farmer/ActiveTreatmentsScreen';
import PendingWithdrawalsScreen from './screens/farmer/PendingWithdrawalsScreen';
import FarmerAlertsScreen from './screens/farmer/FarmerAlertsScreen';
import FarmerAlertDetailsScreen from './screens/farmer/FarmerAlertDetailsScreen';
import AddTreatmentScreen from './screens/farmer/AddTreatmentScreen';
import TreatmentDetailsScreen from './screens/farmer/TreatmentDetailsScreen';
import FindVeterinarianScreen from './screens/farmer/FindVeterinarianScreen';
import NearbyVetsScreen from './screens/farmer/NearbyVetsScreen';
import RequestConsultationScreen from './screens/farmer/RequestConsultationScreen';
import MyConsultationRequestsScreen from './screens/farmer/MyConsultationRequestsScreen';
import FarmerConsultationChatScreen from './screens/farmer/FarmerConsultationChatScreen';
import AISymptomCheckerScreen from './screens/farmer/AISymptomCheckerScreen';
import AIMedicineGuidanceScreen from './screens/farmer/AIMedicineGuidanceScreen';
import AIPrescriptionHelperScreen from './screens/vet/AIPrescriptionHelperScreen';
import AIQRScanHelperScreen from './screens/farmer/AIQRScanHelperScreen';
import AIMRLHelperScreen from './screens/vet/AIMRLHelperScreen';
import AIAMUPatternDetectionScreen from './screens/admin/AIAMUPatternDetectionScreen';
import AIDashboardInsightsScreen from './screens/utility/AIDashboardInsightsScreen';
import FarmerHealthCardScreen from './screens/farmer/FarmerHealthCardScreen';
import FarmerTasksScreen from './screens/farmer/FarmerTasksScreen';
import AnimalTasksDetailScreen from './screens/farmer/AnimalTasksDetailScreen';
import NewsListScreen from './screens/farmer/NewsListScreen';
import NewsDetailScreen from './screens/farmer/NewsDetailScreen';
import PrescriptionDetailScreen from './screens/farmer/PrescriptionDetailScreen';
import RewardPointsScreen from './screens/farmer/RewardPointsScreen';

// Chemist Screens
import ChemistTabNavigator from './navigators/ChemistTabNavigator';
import ChemistQRScannerScreen from './screens/chemist/ChemistQRScannerScreen';
import ChemistPrescriptionListScreen from './screens/chemist/ChemistPrescriptionListScreen';
import ChemistPrescriptionHistoryScreen from './screens/chemist/ChemistPrescriptionHistoryScreen';
import ChemistProfileScreen from './screens/chemist/ChemistProfileScreen';
import ChemistFarmerHealthCardScreen from './screens/chemist/ChemistFarmerHealthCardScreen';

// Vet Screens
import VetTabNavigator from './navigators/VetTabNavigator';
import ConsultationChatScreen from './screens/vet/ConsultationChatScreen';
import VideoCallScreen from './screens/vet/VideoCallScreen';
import PrescriptionHistoryScreen from './screens/vet/PrescriptionHistoryScreen';
import CompletedCasesScreen from './screens/vet/CompletedCasesScreen';
import MyFarmersScreen from './screens/vet/MyFarmersScreen';
import OrderLabTestScreen from './screens/vet/OrderLabTestScreen';

// Utility Screens
import ChangePasswordScreen from './screens/utility/ChangePasswordScreen';
import AlertsListScreen from './screens/utility/AlertsListScreen';
import VetAlertsScreen from './screens/vet/VetAlertsScreen';
import MapViewScreen from './screens/utility/MapViewScreen';
import LanguageSettingsScreen from './screens/utility/LanguageSettingsScreen';
import TermsPrivacyScreen from './screens/utility/TermsPrivacyScreen';
import ChatbotScreen from './screens/utility/ChatbotScreen';

const Stack = createStackNavigator();

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <SocketProvider>
          <NavigationContainer>
          <StatusBar style="light" />
          <Stack.Navigator
            initialRouteName="Splash"
            screenOptions={{
              headerShown: false,
              cardStyle: { backgroundColor: Theme.colors.background },
            }}
          >
            {/* Auth Screens */}
            <Stack.Screen name="Splash" component={SplashScreen} />
            <Stack.Screen name="Onboarding" component={OnboardingScreen} />
            {/* DID Authentication Screens - Primary Auth Method */}
            <Stack.Screen name="DIDSignup" component={DIDSignupScreen} />
            <Stack.Screen name="DIDLogin" component={DIDLoginScreen} />
            <Stack.Screen name="RecoverAccount" component={RecoverAccountScreen} />
            <Stack.Screen name="AESRecovery" component={AESRecoveryScreen} />
            {/* Face Recognition Screens */}
            <Stack.Screen name="FaceRegister" component={FaceRegisterScreen} />
            <Stack.Screen name="FaceLogin" component={FaceLoginScreen} />
            {/* Legacy Auth Screens - Kept for backward compatibility (can be removed later) */}
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="SendOTP" component={SendOTPScreen} />
            <Stack.Screen name="VerifyOTP" component={VerifyOTPScreen} />
            <Stack.Screen name="RoleSelection" component={RoleSelectionScreen} />
            <Stack.Screen name="LocationPermission" component={LocationPermissionScreen} />
            
            {/* Farmer Screens */}
            <Stack.Screen name="FarmerDashboard" component={FarmerDashboard} />
            <Stack.Screen name="TotalAnimals" component={TotalAnimalsScreen} />
            <Stack.Screen name="AddAnimal" component={AddAnimalScreen} />
            <Stack.Screen name="QRScanner" component={QRScannerScreen} />
            <Stack.Screen name="AnimalDetails" component={AnimalDetailsScreen} />
            <Stack.Screen name="FarmerProfile" component={FarmerProfileScreen} />
            <Stack.Screen name="ActiveTreatments" component={ActiveTreatmentsScreen} />
            <Stack.Screen name="PendingWithdrawals" component={PendingWithdrawalsScreen} />
            <Stack.Screen name="FarmerTasks" component={FarmerTasksScreen} />
            <Stack.Screen name="AnimalTasksDetail" component={AnimalTasksDetailScreen} />
            <Stack.Screen name="FarmerAlerts" component={FarmerAlertsScreen} />
        <Stack.Screen
          name="FarmerAlertDetails"
          component={FarmerAlertDetailsScreen}
          options={{ headerShown: false }}
        />
            <Stack.Screen name="AddTreatment" component={AddTreatmentScreen} />
            <Stack.Screen name="TreatmentDetails" component={TreatmentDetailsScreen} />
            <Stack.Screen name="FindVeterinarian" component={FindVeterinarianScreen} />
            <Stack.Screen name="NearbyVets" component={NearbyVetsScreen} />
            <Stack.Screen name="RequestConsultation" component={RequestConsultationScreen} />
            <Stack.Screen name="MyConsultationRequests" component={MyConsultationRequestsScreen} />
            <Stack.Screen name="FarmerConsultationChat" component={FarmerConsultationChatScreen} />
            <Stack.Screen name="AISymptomChecker" component={AISymptomCheckerScreen} />
            <Stack.Screen name="AIMedicineGuidance" component={AIMedicineGuidanceScreen} />
            <Stack.Screen name="AIPrescriptionHelper" component={AIPrescriptionHelperScreen} />
            <Stack.Screen name="AIQRScanHelper" component={AIQRScanHelperScreen} />
            <Stack.Screen name="AIMRLHelper" component={AIMRLHelperScreen} />
            <Stack.Screen name="AIAMUPatternDetection" component={AIAMUPatternDetectionScreen} />
            <Stack.Screen name="AIDashboardInsights" component={AIDashboardInsightsScreen} />
            <Stack.Screen name="FarmerHealthCard" component={FarmerHealthCardScreen} />
            <Stack.Screen name="NewsList" component={NewsListScreen} />
            <Stack.Screen name="NewsDetail" component={NewsDetailScreen} />
            <Stack.Screen name="PrescriptionDetail" component={PrescriptionDetailScreen} />
            <Stack.Screen name="RewardPoints" component={RewardPointsScreen} />
            
            {/* Chemist Screens - Main Tab Navigator */}
            <Stack.Screen name="ChemistMain" component={ChemistTabNavigator} />
            {/* Chemist Screens - Stack Screens (accessible from tabs) */}
            <Stack.Screen name="ChemistQRScanner" component={ChemistQRScannerScreen} />
            <Stack.Screen name="ChemistPrescriptionList" component={ChemistPrescriptionListScreen} />
            <Stack.Screen name="ChemistFarmerHealthCard" component={ChemistFarmerHealthCardScreen} />
            
            {/* Vet Screens - Main Tab Navigator */}
            <Stack.Screen name="VetMain" component={VetTabNavigator} />
            {/* Vet Screens - Stack Screens (accessible from tabs) */}
            <Stack.Screen name="ConsultationChat" component={ConsultationChatScreen} />
            <Stack.Screen name="VideoCall" component={VideoCallScreen} />
            <Stack.Screen name="PrescriptionHistory" component={PrescriptionHistoryScreen} />
            <Stack.Screen name="CompletedCases" component={CompletedCasesScreen} />
            <Stack.Screen name="MyFarmers" component={MyFarmersScreen} />
            <Stack.Screen name="OrderLabTest" component={OrderLabTestScreen} />
            
            {/* Utility Screens */}
            <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
            <Stack.Screen name="AlertsList" component={AlertsListScreen} />
            <Stack.Screen name="VetAlerts" component={VetAlertsScreen} />
            <Stack.Screen name="MapView" component={MapViewScreen} />
            <Stack.Screen name="LanguageSettings" component={LanguageSettingsScreen} />
            <Stack.Screen name="TermsPrivacy" component={TermsPrivacyScreen} />
            <Stack.Screen name="Chatbot" component={ChatbotScreen} />
          </Stack.Navigator>
        </NavigationContainer>
        </SocketProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}
