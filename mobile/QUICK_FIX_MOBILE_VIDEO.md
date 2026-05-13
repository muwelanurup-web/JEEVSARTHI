# ⚡ Quick Fix: Mobile Video Call Not Working

## 🚨 Fast Fixes (Try These First!)

### 1. Rebuild App After VideoSDK Installation
```bash
cd mobile
npm install @videosdk.live/react-native-sdk
npx expo run:android  # or npx expo run:ios
```
**⚠️ Important**: You MUST rebuild - Expo Go won't work!

### 2. Check Server is Running
```bash
cd server
npm start
```
Should see: "Server running on port 5000"

### 3. Check VideoSDK API Key
**File**: `server/.env`
```env
VIDEOSDK_API_KEY=41741025-190d-4a8d-9951-584fe0341ddf
VIDEOSDK_SECRET_KEY=cd75680a9b31295898b317bca484d8f3ce8eb1f8c7874800aa138d2a0de96280
```

### 4. Check API URL for Physical Device
**File**: `mobile/config/api.js`
```javascript
// For physical device, use your computer's IP, not localhost
const API_URL = 'http://192.168.1.XXX:5000/api';
```

### 5. Grant Permissions
- Android: Settings → Apps → JEEVSARTHI → Permissions
- iOS: Settings → JEEVSARTHI → Camera/Microphone
- Grant Camera and Microphone permissions

## 🔍 Common Error Messages

### "VideoSDK Not Available"
**Fix**: Rebuild app after installing VideoSDK
```bash
npm install @videosdk.live/react-native-sdk
npx expo run:android
```

### "Failed to create video room"
**Fix**: 
1. Check server is running
2. Check VideoSDK credentials in server `.env`
3. Check network connection

### "Permission denied"
**Fix**: Grant camera/microphone permissions in device settings

### "Cannot connect to server"
**Fix**: 
1. Update API URL in `mobile/config/api.js` with your computer's IP
2. Check firewall allows port 5000
3. Ensure device and server on same network

## ✅ Quick Test

1. **Check VideoSDK Installed**
   ```bash
   cd mobile
   npm list @videosdk.live/react-native-sdk
   ```

2. **Check Server Running**
   ```bash
   curl http://localhost:5000/api/health
   ```

3. **Test Room Creation**
   ```bash
   curl -X POST http://localhost:5000/api/videosdk/create-room \
     -H "Authorization: Bearer YOUR_TOKEN"
   ```

## 📱 Step-by-Step Fix

### Step 1: Install VideoSDK
```bash
cd mobile
npm install @videosdk.live/react-native-sdk
```

### Step 2: Rebuild App
```bash
# Android
npx expo run:android

# iOS  
npx expo run:ios
```

### Step 3: Configure Server
```bash
# server/.env
VIDEOSDK_API_KEY=your_api_key
VIDEOSDK_SECRET_KEY=your_secret_key
```

### Step 4: Start Server
```bash
cd server
npm start
```

### Step 5: Test Video Call
1. Open app on device
2. Login as Farmer
3. Start consultation
4. Click video call button
5. Check console for errors

## 🐛 Still Not Working?

**Check console logs:**
- Server terminal: Look for VideoSDK errors
- Mobile device: Check React Native logs

**Most Common Issue**: App not rebuilt after VideoSDK installation!

---

**Full Guide**: See `MOBILE_VIDEO_CALL_FIX.md` for detailed troubleshooting

