# JEEVSARTHI Mobile - React Native App

Cross-platform mobile application for JEEVSARTHI livestock health management system built with React Native and Expo.

## 📋 Overview

A native mobile application for Android and iOS that provides all core features of the JEEVSARTHI platform, optimized for mobile use with offline support and native device capabilities.

## 🛠️ Technology Stack

- **Framework**: React Native
- **Platform**: Expo SDK 54
- **Navigation**: React Navigation (Stack, Tabs)
- **State Management**: React Context API
- **HTTP Client**: Axios
- **Real-time**: Socket.io Client
- **Authentication**: Firebase, Google OAuth, DID Auth
- **Camera**: Expo Camera
- **Location**: Expo Location
- **Video**: VideoSDK, React Native Agora, WebRTC
- **Storage**: AsyncStorage, SecureStore
- **Charts**: React Native Chart Kit
- **Maps**: React Native Maps
- **Internationalization**: i18next

## 📁 Directory Structure

```
mobile/
├── App.js                 # Main App component
├── index.js               # Entry point
├── app.json               # Expo configuration
├── assets/                # Images and assets
├── components/            # Reusable components
│   └── common/            # Common UI components
├── screens/               # Screen components
│   ├── auth/              # Authentication screens
│   ├── farmer/            # Farmer screens
│   ├── vet/               # Veterinarian screens
│   ├── chemist/           # Chemist screens
│   ├── admin/             # Admin screens
│   └── utility/           # Utility screens
├── navigators/            # Navigation configuration
├── context/               # React contexts
│   ├── AuthContext.js
│   ├── LanguageContext.js
│   └── SocketContext.js
├── services/              # API services
├── config/                # Configuration files
├── constants/             # Constants and themes
├── hooks/                 # Custom React hooks
├── utils/                 # Utility functions
└── locales/               # Translation files
    ├── en.json
    ├── hi.json
    ├── mr.json
    └── gu.json
```

## 🚀 Getting Started

### Prerequisites

- Node.js (v18+)
- npm or yarn
- Expo CLI (`npm install -g expo-cli`)
- Android Studio (for Android development)
- Xcode (for iOS development, macOS only)
- Java 17 (for Android builds)

### Installation

```bash
npm install
```

Or using yarn:
```bash
yarn install
```

### Environment Setup

Create a `.env` file in the mobile directory (or configure in `config/api.js`):

```env
API_URL=http://localhost:5000/api
SOCKET_URL=http://localhost:5000
GOOGLE_CLIENT_ID=your_google_client_id
FIREBASE_API_KEY=your_firebase_api_key
```

### Running the App

**Start Expo Development Server:**
```bash
npm start
# or
expo start
```

**Run on Android:**
```bash
npm run android
# or
expo run:android
```

**Run on iOS:**
```bash
npm run ios
# or
expo run:ios
```

**Run on Web:**
```bash
npm run web
```

### Building the App

**Android APK:**
```bash
eas build --platform android
```

**iOS IPA:**
```bash
eas build --platform ios
```

## 📱 Features

### Authentication
- Phone number authentication (Firebase)
- Google OAuth
- DID (Decentralized Identity) authentication
- Secure token storage
- Auto-login support

### Farmer Features
- Animal registration with QR code scanning
- Animal health card management
- Treatment history and tracking
- Alert notifications for withdrawal periods
- Video consultations with veterinarians
- Lab test requests
- Prescription viewing
- Dashboard with health overview
- Offline data sync

### Veterinarian Features
- Patient animal management
- Treatment prescriptions
- Lab test ordering
- Video consultations
- Prescription management
- Treatment recommendations
- Location-based services

### Chemist Features
- Drug inventory management
- Prescription fulfillment
- Sales tracking
- Stock management

### Admin Features
- System monitoring
- Analytics dashboards
- User management
- Content management

## 🎨 UI Components

### Common Components
- Button - Customizable button component
- Card - Card container component
- Input - Form input component

### Custom Features
- QR Code Scanner - Camera-based QR scanning
- Video Call Interface - Real-time video consultations
- Charts - Health and analytics visualizations
- Maps - Location services and mapping

## 🌍 Internationalization

Supports multiple languages:
- English (en)
- Hindi (hi)
- Marathi (mr)
- Gujarati (gu)

Language switching available in-app via LanguageContext.

## 📸 Native Features

### Camera
- QR code scanning
- Document capture
- Profile photo upload

### Location
- GPS-based location services
- Nearby veterinarian finder
- Location-based alerts

### Storage
- Secure credential storage (SecureStore)
- Offline data storage (AsyncStorage)
- File system access

### Notifications
- Push notifications
- Local notifications
- Alert management

## 🔐 Security

- Secure token storage
- Encrypted local data
- Biometric authentication support
- Secure API communication

## 🎯 Navigation

Uses React Navigation with:
- Stack Navigator - For screen navigation
- Tab Navigator - For main app tabs (Vet, Chemist)
- Drawer Navigator - For side menus

## 🔄 State Management

React Context API for:
- Authentication state (AuthContext)
- Language preferences (LanguageContext)
- Socket connection (SocketContext)

## 📡 API Integration

- Centralized API configuration in `config/api.js`
- Axios for HTTP requests
- Socket.io for real-time updates
- Error handling and retry logic

## 🎬 Video Features

Supports multiple video solutions:
- VideoSDK for video calls
- React Native Agora for real-time video
- WebRTC for peer-to-peer connections

## 📦 Build Configuration

### Expo Configuration (`app.json`)
- App name and version
- Icon and splash screen
- Permissions (camera, location, etc.)
- Build settings

### EAS Build (`eas.json`)
- Build profiles for development, preview, and production
- Android and iOS specific configurations

## 🚀 Deployment

### Development Build
```bash
eas build --profile development --platform android
```

### Production Build
```bash
eas build --profile production --platform android
eas build --profile production --platform ios
```

### OTA Updates
```bash
eas update --branch production
```

## 🧪 Testing

The app includes test configurations for:
- Unit tests
- Component tests
- Integration tests

## 📝 Notes

- Ensure proper permissions are granted for camera and location
- Firebase configuration required for phone authentication
- Google services file required for Android builds
- VideoSDK and Agora credentials needed for video features

## 🔧 Troubleshooting

### Android Build Issues
- Ensure Java 17 is installed and JAVA_HOME is set
- Clear gradle cache: `cd android && ./gradlew clean`
- Check Android SDK installation

### iOS Build Issues
- Ensure Xcode and CocoaPods are installed
- Run `cd ios && pod install`
- Check signing certificates

---

**Note**: This app requires backend API to be running for full functionality. Ensure network connectivity or configure offline mode.
