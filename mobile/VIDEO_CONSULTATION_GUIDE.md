# Video Consultation & Chat Implementation Guide

This document explains the video consultation and chat functionality in the JEEVSARTHI mobile app, including how ConsultationChatScreen, VideoCallScreen, and WebRTC integration work together.

## 📋 Overview

The mobile app provides two main communication features for consultations:
1. **Text Chat with Media** - Real-time messaging with voice, images, and documents
2. **Video Calls** - Live video consultations using VideoSDK (WebRTC-based)

## 🗂️ File Structure

```
mobile/
├── screens/
│   ├── vet/
│   │   ├── ConsultationChatScreen.js      # Vet's chat interface
│   │   └── VideoCallScreen.js             # Video call screen
│   └── farmer/
│       └── FarmerConsultationChatScreen.js # Farmer's chat interface
├── config/
│   ├── api.js                             # API endpoints
│   └── socket.js                          # Socket.IO configuration
└── package.json                           # Dependencies
```

## 💬 ConsultationChatScreen

### Location
- **Vet**: `mobile/screens/vet/ConsultationChatScreen.js`
- **Farmer**: `mobile/screens/farmer/FarmerConsultationChatScreen.js`

### Features

#### 1. Real-time Text Messaging
- Real-time message synchronization using Socket.IO
- Optimistic UI updates for instant feedback
- Message history loading on screen focus
- Auto-scroll to latest messages

#### 2. Voice Messages
- Record audio messages (max 5 minutes)
- Visual waveform display
- Playback controls
- Duration tracking
- Base64 encoding for transmission

```javascript
// Voice message recording
const startRecording = async () => {
  const { recording } = await Audio.Recording.createAsync(
    Audio.RecordingOptionsPresets.HIGH_QUALITY
  );
  // Recording logic...
};

// Send voice message
await consultationAPI.sendMessage(
  consultationId,
  '🎤 Voice message',
  null,
  audioBase64,
  duration
);
```

#### 3. Image & Document Sharing
- Image picker integration
- Document picker (PDF support)
- Base64 encoding for transmission
- Image preview in chat
- Document icon display

#### 4. Socket.IO Integration
- Real-time message delivery
- Join consultation room on connect
- Duplicate message prevention
- Error handling with retry logic
- Connection state management

```javascript
// Socket setup
socketRef.current = io(SOCKET_URL, {
  auth: { token },
  transports: ['websocket', 'polling'],
  reconnection: false,
});

socketRef.current.on('connect', () => {
  socketRef.current.emit('join-consultation-chat', consultationId);
});

socketRef.current.on('chat-message', (messageData) => {
  // Handle incoming messages
});
```

### Key Components

1. **Message Bubbles**
   - Different styles for vet (blue) and farmer (green)
   - Timestamp display
   - Read receipts (future enhancement)

2. **Input Bar**
   - Text input with multiline support
   - Attach button (images/documents)
   - Voice record button
   - Send button

3. **Quick Actions Bar** (Vet only)
   - Send Prescription button
   - Video Call button

4. **Header**
   - Back button
   - User name and status
   - Video call button

## 📹 VideoCallScreen

### Location
`mobile/screens/vet/VideoCallScreen.js`

### Technology Stack
- **VideoSDK** (`@videosdk.live/react-native-sdk`)
- **WebRTC** (via VideoSDK's underlying implementation)
- Uses `react-native-webrtc` internally

### Features

#### 1. Video Meeting Setup
```javascript
// Create VideoSDK room via backend
const response = await consultationAPI.createVideoSDKConsultationRoom(consultationId);
const { roomId } = response.data.data;

// Join meeting with MeetingProvider
<MeetingProvider
  config={{
    meetingId: roomId,
    micEnabled: true,
    webcamEnabled: true,
    name: user?.name || 'User',
  }}
  token={VIDEOSDK_API_KEY}
  joinWithoutUserInteraction={true}
>
  <MeetingView />
</MeetingProvider>
```

#### 2. Video Controls
- **Toggle Microphone** - Mute/unmute audio
- **Toggle Camera** - Turn video on/off
- **Switch Camera** - Front/back camera toggle
- **End Call** - Leave meeting with confirmation

#### 3. Video Views
- **Remote Video** - Full-screen view of the other participant
- **Local Video** - Picture-in-picture (PiP) view of self
- **Placeholder** - Shows when remote video is off or unavailable

#### 4. Call Information
- Call duration timer
- Connection status
- Participant count

### Implementation Details

#### Remote Video Component
```javascript
const RemoteVideoView = ({ participantId }) => {
  const { webcamStream, webcamOn } = useParticipant(participantId);
  
  if (!webcamOn || !webcamStream) {
    return <VideoPlaceholder />;
  }
  
  return (
    <RTCView
      streamURL={webcamStream.toURL()}
      style={styles.remoteVideoView}
      objectFit="cover"
    />
  );
};
```

#### Meeting Hooks
```javascript
const {
  join,
  leave,
  toggleMic,
  toggleWebcam,
  changeCam,
  localWebcamOn,
  localMicOn,
  participants,
} = useMeeting({
  onMeetingLeft,
  onError: (error) => {
    Alert.alert('Error', error.message);
  },
});
```

## 🔌 WebRTC Integration

### How It Works

1. **Backend Room Creation**
   - Client requests video room creation via API
   - Backend creates VideoSDK room and returns `roomId`
   - Both participants use the same `roomId` to join

2. **Meeting Provider**
   - Wraps the video call interface
   - Handles WebRTC connection setup
   - Manages peer-to-peer connections

3. **Stream Management**
   - Local stream from device camera/microphone
   - Remote streams from other participants
   - Automatic stream synchronization

4. **Network Handling**
   - STUN/TURN servers (handled by VideoSDK)
   - NAT traversal
   - Connection quality adaptation

### Dependencies

```json
{
  "@videosdk.live/react-native-sdk": "^0.7.2",
  "react-native-webrtc": "^124.0.7"
}
```

**Note**: `react-native-webrtc` is included as a dependency of VideoSDK SDK but can also be used directly if needed.

## 🔗 Integration Flow

### Chat to Video Call

1. User opens ConsultationChatScreen
2. Taps video call button in header or quick actions
3. Navigation: `navigation.navigate('VideoCall', { consultationId })`
4. VideoCallScreen initializes:
   - Creates/retrieves VideoSDK room via backend API
   - Joins meeting with MeetingProvider
   - Sets up video streams
   - Displays video interface

### Backend API Endpoints

```javascript
// API Configuration
export const consultationAPI = {
  // Get consultation details
  getConsultation: (id) => api.get(`/consultations/${id}`),
  
  // Get messages
  getMessages: (id) => api.get(`/consultations/${id}/messages`),
  
  // Send message
  sendMessage: (id, text, image, audio, audioDuration) => 
    api.post(`/consultations/${id}/messages`, {
      text, image, audio, audioDuration
    }),
  
  // Create VideoSDK room
  createVideoSDKConsultationRoom: (consultationId) =>
    api.post(`/videosdk/create-room/consultation/${consultationId}`),
};
```

## 🔧 Configuration

### VideoSDK API Key
Located in `VideoCallScreen.js`:
```javascript
const VIDEOSDK_API_KEY = '41741025-190d-4a8d-9951-584fe0341ddf';
```

**⚠️ Important**: Move this to environment variables in production!

### Socket Configuration
Located in `mobile/config/socket.js`:
```javascript
const YOUR_COMPUTER_IP = '172.16.210.96'; // Update for your network
export const SOCKET_URL = getSocketUrl();
```

## 📱 Platform Requirements

### Android
- Requires native build (not Expo Go)
- Camera and microphone permissions
- Internet permission

### iOS
- Requires native build (not Expo Go)
- Camera and microphone permissions in Info.plist
- Internet permission

### Build Commands
```bash
# Android
npx expo run:android

# iOS
npx expo run:ios
```

## 🐛 Troubleshooting

### VideoSDK Not Available
**Error**: "VideoSDK not available"
**Solution**: 
1. Install dependency: `npm install @videosdk.live/react-native-sdk`
2. Rebuild native app: `npx expo run:android` or `npx expo run:ios`

### Socket Connection Issues
**Error**: Socket connection failures
**Solution**:
1. Check backend server is running
2. Update `YOUR_COMPUTER_IP` in `config/socket.js`
3. Ensure device and server are on same network (for development)
4. Check firewall settings

### Video Not Showing
**Possible Causes**:
1. Camera permissions not granted
2. VideoSDK room not created
3. Network connectivity issues
4. VideoSDK API key invalid

### Audio Issues
**Possible Causes**:
1. Microphone permissions not granted
2. Audio session conflicts
3. Device volume settings
4. WebRTC audio codec issues

## 🔐 Permissions Required

### Android (android/app/src/main/AndroidManifest.xml)
```xml
<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.RECORD_AUDIO" />
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />
```

### iOS (app.json or Info.plist)
```json
{
  "ios": {
    "infoPlist": {
      "NSCameraUsageDescription": "We need access to your camera for video consultations",
      "NSMicrophoneUsageDescription": "We need access to your microphone for video consultations"
    }
  }
}
```

## 📊 State Management

### Chat Screen State
```javascript
const [messages, setMessages] = useState([]);
const [consultation, setConsultation] = useState(null);
const [sending, setSending] = useState(false);
const [isRecording, setIsRecording] = useState(false);
const [recording, setRecording] = useState(null);
```

### Video Call State
```javascript
const [meetingId, setMeetingId] = useState(null);
const [isConnecting, setIsConnecting] = useState(true);
const [muted, setMuted] = useState(false);
const [cameraOn, setCameraOn] = useState(true);
const [callDuration, setCallDuration] = useState(0);
```

## 🚀 Future Enhancements

1. **Screen Sharing** - Share device screen during video call
2. **Recording** - Record video consultations (with consent)
3. **Group Calls** - Support for multiple participants
4. **Call Quality Indicators** - Show network quality
5. **Text During Video** - Chat overlay during video calls
6. **Prescription During Call** - Create prescriptions without leaving call
7. **Call History** - Track video call duration and timestamps
8. **Push Notifications** - Notify users of incoming video calls

## 📚 Related Documentation

- [VideoSDK Documentation](https://docs.videosdk.live/)
- [React Native WebRTC](https://github.com/react-native-webrtc/react-native-webrtc)
- [Socket.IO Client](https://socket.io/docs/v4/client-api/)
- [Expo Audio](https://docs.expo.dev/versions/latest/sdk/audio/)

---

**Last Updated**: Based on current codebase analysis
**Maintained By**: JEEVSARTHI Development Team

