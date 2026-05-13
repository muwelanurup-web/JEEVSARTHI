# Mobile Video Call Troubleshooting & Fixes

## 🚨 Common Issues and Solutions

### Issue 1: "VideoSDK Not Available"

**Symptoms:**
- Error message: "VideoSDK Not Available"
- App shows installation instructions

**Solutions:**

1. **Install VideoSDK Package**
   ```bash
   cd mobile
   npm install @videosdk.live/react-native-sdk
   ```

2. **Rebuild Native App** (Required!)
   ```bash
   # Android
   npx expo run:android
   
   # iOS
   npx expo run:ios
   ```

   **Important**: VideoSDK requires native modules, so you **must rebuild** the app after installation. Expo Go won't work!

3. **Verify Installation**
   Check `mobile/package.json`:
   ```json
   {
     "dependencies": {
       "@videosdk.live/react-native-sdk": "^0.7.2"
     }
   }
   ```

### Issue 2: "Failed to Create Room"

**Symptoms:**
- "Failed to create video room" error
- Stuck on "Creating room..." screen

**Solutions:**

1. **Check Backend Server**
   ```bash
   cd server
   npm start
   ```
   Server must be running on port 5000 (or configured port)

2. **Check API Endpoint**
   Verify endpoint is accessible:
   ```
   POST /api/videosdk/create-room/consultation/:id
   ```

3. **Check VideoSDK API Key**
   In `server/src/controllers/videosdkController.js`:
   ```javascript
   const VIDEOSDK_SECRET_KEY = process.env.VIDEOSDK_SECRET_KEY || 'your_key';
   ```
   
   **Set in server/.env:**
   ```env
   VIDEOSDK_API_KEY=41741025-190d-4a8d-9951-584fe0341ddf
   VIDEOSDK_SECRET_KEY=cd75680a9b31295898b317bca484d8f3ce8eb1f8c7874800aa138d2a0de96280
   ```

4. **Check Network Connection**
   - Ensure device has internet connection
   - Check if device can reach backend server
   - Try on different network (WiFi/mobile data)

### Issue 3: "Permission Denied"

**Symptoms:**
- Camera/microphone not working
- Black screen in video call

**Solutions:**

1. **Grant Permissions**
   - Android: Settings → Apps → JEEVSARTHI → Permissions → Camera/Microphone
   - iOS: Settings → JEEVSARTHI → Camera/Microphone

2. **Check app.json Permissions**
   Verify in `mobile/app.json`:
   ```json
   {
     "android": {
       "permissions": [
         "CAMERA",
         "RECORD_AUDIO",
         "MODIFY_AUDIO_SETTINGS"
       ]
     },
     "ios": {
       "infoPlist": {
         "NSCameraUsageDescription": "App needs camera for video calls",
         "NSMicrophoneUsageDescription": "App needs microphone for video calls"
       }
     }
   }
   ```

3. **Request Permissions Programmatically**
   The app should request permissions automatically, but you can verify in code.

### Issue 4: "No Remote Video"

**Symptoms:**
- Local video works
- Remote video is black
- "Waiting for user..." message

**Solutions:**

1. **Check Both Users Joined**
   - Both users must join the same room
   - Verify both have same `roomId`

2. **Check VideoSDK Meeting**
   - Both users should see "Connected" status
   - Check network connectivity

3. **Wait for Connection**
   - Video connection can take 5-10 seconds
   - Check call status indicator

### Issue 5: "Cannot Connect to Server"

**Symptoms:**
- Network error
- Connection timeout
- "Failed to initialize video call"

**Solutions:**

1. **Check Server URL**
   In `mobile/config/api.js`:
   ```javascript
   const API_URL = 'http://YOUR_SERVER_IP:5000/api';
   ```
   
   For physical device, use your computer's IP, not `localhost`:
   ```javascript
   const API_URL = 'http://192.168.1.XXX:5000/api';
   ```

2. **Check Firewall**
   - Ensure port 5000 is open
   - Allow connections from mobile device

3. **Test API Endpoint**
   ```bash
   # From mobile device or using curl
   curl -X POST http://YOUR_SERVER_IP:5000/api/videosdk/create-room/consultation/TEST_ID \
     -H "Authorization: Bearer YOUR_TOKEN"
   ```

## 🔧 Quick Fixes

### Fix 1: Rebuild App After Installing VideoSDK

```bash
cd mobile

# Install VideoSDK
npm install @videosdk.live/react-native-sdk

# Rebuild (REQUIRED!)
npx expo run:android
# or
npx expo run:ios
```

### Fix 2: Configure Environment Variables

**Server `.env`:**
```env
VIDEOSDK_API_KEY=41741025-190d-4a8d-9951-584fe0341ddf
VIDEOSDK_SECRET_KEY=cd75680a9b31295898b317bca484d8f3ce8eb1f8c7874800aa138d2a0de96280
```

### Fix 3: Update API URL for Physical Device

**mobile/config/api.js:**
```javascript
// For physical device, replace localhost with your computer's IP
const API_URL = __DEV__
  ? Platform.OS === 'android'
    ? 'http://10.0.2.2:5000/api' // Android Emulator
    : 'http://YOUR_COMPUTER_IP:5000/api' // iOS Simulator or Physical Device
  : 'https://your-production-url.com/api';
```

### Fix 4: Enable Free VideoSDK Trial

1. Sign up at https://www.videosdk.live/
2. Get free API key and Secret
3. Update server `.env` with new credentials

## 📱 Debugging Steps

### Step 1: Check Console Logs

Enable debug logging:

```javascript
// In VideoCallScreen.js, check console for:
console.log('Initializing video call for consultation:', consultationId);
console.log('VideoSDK room creation response:', response.data);
console.log('VideoSDK room created successfully:', finalRoomId);
```

### Step 2: Test Backend API

```bash
# Test room creation endpoint
curl -X POST http://localhost:5000/api/videosdk/create-room/consultation/TEST_ID \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json"
```

### Step 3: Verify VideoSDK Package

```bash
cd mobile
npm list @videosdk.live/react-native-sdk
```

Should show version installed.

### Step 4: Check Native Build

```bash
# Android - Check if native modules compiled
cd mobile/android
./gradlew clean
cd ..
npx expo run:android

# iOS
cd mobile/ios
pod install
cd ..
npx expo run:ios
```

## ✅ Verification Checklist

- [ ] VideoSDK package installed (`npm list @videosdk.live/react-native-sdk`)
- [ ] App rebuilt after VideoSDK installation
- [ ] Server running on configured port
- [ ] VideoSDK credentials configured in server `.env`
- [ ] API URL correct in `mobile/config/api.js`
- [ ] Camera/microphone permissions granted
- [ ] Network connectivity working
- [ ] Both users using same room ID
- [ ] Consultation ID valid

## 🔄 Alternative: Use Direct WebRTC (Free)

If VideoSDK continues to have issues, you can use direct WebRTC:

1. **Install react-native-webrtc**
   ```bash
   cd mobile
   npm install react-native-webrtc
   ```

2. **Use WebRTC Utilities**
   The project already has `mobile/utils/webrtc.js` ready!

3. **Update VideoCallScreen**
   Replace VideoSDK with direct WebRTC implementation (similar to web client)

See `mobile/utils/webrtc.js` for ready-to-use WebRTC utilities.

## 📞 Still Not Working?

1. **Check Server Logs**
   ```bash
   cd server
   npm start
   # Look for VideoSDK errors
   ```

2. **Check Mobile Logs**
   ```bash
   # Android
   npx react-native log-android
   
   # iOS
   npx react-native log-ios
   ```

3. **Verify VideoSDK Credentials**
   - Test API key at https://app.videosdk.live/
   - Ensure account is active
   - Check usage limits

---

**Most Common Fix**: Rebuild app after installing VideoSDK! (`npx expo run:android`)

