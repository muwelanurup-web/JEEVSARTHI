import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { Theme } from '../../constants/Theme';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { wp, hp, rf } from '../../utils/responsive';
import { consultationAPI } from '../../config/api';
import { useAuth } from '../../context/AuthContext';

// VideoSDK imports
let MeetingProvider, useMeeting, useParticipant, RTCView;

try {
  const VideoSDK = require('@videosdk.live/react-native-sdk');
  MeetingProvider = VideoSDK.MeetingProvider;
  useMeeting = VideoSDK.useMeeting;
  useParticipant = VideoSDK.useParticipant;
  RTCView = VideoSDK.RTCView;
} catch (e) {
  console.error('VideoSDK not available:', e.message);
}

const { width, height } = Dimensions.get('window');

// VideoSDK API Key
const VIDEOSDK_API_KEY = '41741025-190d-4a8d-9951-584fe0341ddf';

// Remote Video Component
const RemoteVideoView = ({ participantId }) => {
  if (!useParticipant) return null;

  const { webcamStream, webcamOn } = useParticipant(participantId);

  if (!webcamOn || !webcamStream) {
    return (
      <View style={styles.videoPlaceholder}>
        <View style={styles.avatarContainer}>
          <Ionicons name="person" size={rf(60)} color="#FFFFFF" />
        </View>
        <Text style={styles.videoLabel}>Waiting for user...</Text>
        <Text style={styles.statusText}>Connected</Text>
      </View>
    );
  }

  return (
    <RTCView
      streamURL={webcamStream.toURL()}
      style={styles.remoteVideoView}
      objectFit="cover"
    />
  );
};

// Main Meeting Component
const MeetingView = ({ meetingId, onMeetingLeft, consultationId }) => {
  if (!useMeeting) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <Ionicons name="alert-circle" size={rf(48)} color="#EF4444" />
          <Text style={styles.loadingText}>VideoSDK Not Available</Text>
          <Text style={styles.errorText}>
            Please install @videosdk.live/react-native-sdk
          </Text>
        </View>
      </View>
    );
  }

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
      console.error('Meeting error:', error);
      Alert.alert('Error', error.message || 'An error occurred in the meeting');
    },
  });

  const [muted, setMuted] = useState(false);
  const [cameraOn, setCameraOn] = useState(true);
  const [callDuration, setCallDuration] = useState(0);
  const [isJoined, setIsJoined] = useState(false);
  const [remoteParticipantId, setRemoteParticipantId] = useState(null);

  const durationIntervalRef = useRef(null);

  useEffect(() => {
    // Join meeting when component mounts
    join();
    setIsJoined(true);
    startCallTimer();

    return () => {
      if (durationIntervalRef.current) {
        clearInterval(durationIntervalRef.current);
      }
    };
  }, []);

  useEffect(() => {
    // Get first remote participant
    const participantIds = Array.from(participants.keys());
    if (participantIds.length > 0) {
      setRemoteParticipantId(participantIds[0]);
    } else {
      setRemoteParticipantId(null);
    }
  }, [participants]);

  const startCallTimer = () => {
    if (durationIntervalRef.current) {
      clearInterval(durationIntervalRef.current);
    }
    durationIntervalRef.current = setInterval(() => {
      setCallDuration(prev => prev + 1);
    }, 1000);
  };

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleEndCall = () => {
    Alert.alert(
      'End Call',
      'Are you sure you want to end this call?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'End Call',
          style: 'destructive',
          onPress: () => {
            leave();
            onMeetingLeft();
          },
        },
      ]
    );
  };

  const toggleMute = () => {
    toggleMic();
    setMuted(!muted);
  };

  const toggleCamera = () => {
    toggleWebcam();
    setCameraOn(!cameraOn);
  };

  const switchCamera = () => {
    changeCam();
  };

  return (
    <View style={styles.container}>
      {/* Remote Video (Full Screen) */}
      <View style={styles.remoteVideo}>
        {remoteParticipantId ? (
          <RemoteVideoView participantId={remoteParticipantId} />
        ) : (
          <View style={styles.videoPlaceholder}>
            <View style={styles.avatarContainer}>
              <Ionicons name="person" size={rf(60)} color="#FFFFFF" />
            </View>
            <Text style={styles.videoLabel}>Waiting for user...</Text>
            <Text style={styles.statusText}>Connected</Text>
          </View>
        )}
      </View>

      {/* Local Video (Picture in Picture) */}
      {isJoined && localWebcamOn && (
        <View style={styles.localVideo}>
          <RTCView
            streamURL="local"
            style={styles.localVideoView}
            objectFit="cover"
            mirror={true}
          />
        </View>
      )}

      {/* Controls */}
      <View style={styles.controls}>
        <TouchableOpacity
          style={[styles.controlButton, muted && styles.controlButtonActive]}
          onPress={toggleMute}
        >
          <Ionicons
            name={muted ? 'mic-off' : 'mic'}
            size={rf(24)}
            color="#FFFFFF"
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.controlButton, !cameraOn && styles.controlButtonActive]}
          onPress={toggleCamera}
        >
          <Ionicons
            name={cameraOn ? 'videocam' : 'videocam-off'}
            size={rf(24)}
            color="#FFFFFF"
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.controlButton}
          onPress={switchCamera}
        >
          <Ionicons
            name="camera-reverse"
            size={rf(24)}
            color="#FFFFFF"
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.controlButton, styles.endCallButton]}
          onPress={handleEndCall}
        >
          <Ionicons name="call" size={rf(24)} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {/* Call Info */}
      <View style={styles.callInfo}>
        <Text style={styles.callDuration}>{formatDuration(callDuration)}</Text>
        <Text style={styles.callStatus}>
          {isJoined ? (remoteParticipantId ? 'Connected' : 'Waiting...') : 'Connecting...'}
        </Text>
      </View>
    </View>
  );
};

// Main Screen Component
export default function VideoCallScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { consultationId } = route.params || {};
  const { user } = useAuth();
  
  const [meetingId, setMeetingId] = useState(null);
  const [isConnecting, setIsConnecting] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!consultationId) {
      Alert.alert('Error', 'Consultation ID is required for video call', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
      return;
    }

    // Check if VideoSDK is available
    if (!MeetingProvider) {
      Alert.alert(
        'VideoSDK Not Available',
        'Please install @videosdk.live/react-native-sdk and rebuild the app.\n\nRun: npm install @videosdk.live/react-native-sdk',
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
      return;
    }

    initializeCall();
  }, [consultationId]);

  const initializeCall = async () => {
    try {
      setIsConnecting(true);
      setError(null);

      // Create VideoSDK room from backend
      const response = await consultationAPI.createVideoSDKConsultationRoom(consultationId);
      
      if (!response.data.success) {
        throw new Error(response.data.message || 'Failed to create video room');
      }

      const { roomId } = response.data.data;
      setMeetingId(roomId);
      setIsConnecting(false);

    } catch (err) {
      console.error('Error initializing call:', err);
      setError(err.response?.data?.message || err.message || 'Failed to initialize video call');
      setIsConnecting(false);
      Alert.alert('Error', 'Failed to start video call. Please try again.', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    }
  };

  const handleMeetingLeft = () => {
    navigation.goBack();
  };

  if (isConnecting) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#FFFFFF" />
          <Text style={styles.loadingText}>Connecting...</Text>
          <Text style={styles.connectingStatus}>
            {meetingId ? 'Joining meeting...' : 'Creating room...'}
          </Text>
        </View>
      </View>
    );
  }

  if (!meetingId) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <Ionicons name="alert-circle" size={rf(48)} color="#EF4444" />
          <Text style={styles.loadingText}>Failed to Create Room</Text>
          <Text style={styles.errorText}>
            {error || 'Unable to create video meeting room'}
          </Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={initializeCall}
          >
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (!MeetingProvider) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <Ionicons name="videocam-off" size={rf(64)} color="#EF4444" />
          <Text style={styles.loadingText}>Video Call Not Available</Text>
          <Text style={styles.errorText}>
            Video calling requires native modules.
          </Text>
          <Text style={styles.errorText}>
            To enable video calls, please rebuild the app:
          </Text>
          <View style={styles.commandBox}>
            <Text style={styles.commandText}>npx expo run:android</Text>
          </View>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={rf(20)} color="#FFFFFF" />
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <MeetingProvider
      config={{
        meetingId: meetingId,
        micEnabled: true,
        webcamEnabled: true,
        name: user?.name || 'User',
      }}
      token={VIDEOSDK_API_KEY}
      joinWithoutUserInteraction={true}
    >
      <MeetingView
        meetingId={meetingId}
        onMeetingLeft={handleMeetingLeft}
        consultationId={consultationId}
      />
    </MeetingProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: hp(2),
  },
  loadingText: {
    color: '#FFFFFF',
    fontSize: rf(18),
    fontWeight: '600',
  },
  connectingStatus: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: rf(14),
  },
  errorText: {
    color: '#FFFFFF',
    fontSize: rf(14),
    textAlign: 'center',
    paddingHorizontal: wp(5),
  },
  retryButton: {
    marginTop: hp(2),
    paddingHorizontal: wp(6),
    paddingVertical: hp(1.5),
    backgroundColor: '#2E7D32',
    borderRadius: rf(8),
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: rf(16),
    fontWeight: '600',
  },
  remoteVideo: {
    flex: 1,
    backgroundColor: '#1A1A1A',
  },
  remoteVideoView: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  videoPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: hp(2),
  },
  avatarContainer: {
    width: wp(25),
    height: wp(25),
    borderRadius: wp(12.5),
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  videoLabel: {
    color: '#FFFFFF',
    fontSize: rf(20),
    fontWeight: '600',
  },
  statusText: {
    color: '#10B981',
    fontSize: rf(14),
    fontWeight: '500',
  },
  localVideo: {
    position: 'absolute',
    top: hp(6),
    right: wp(4),
    width: wp(30),
    height: hp(22),
    borderRadius: rf(16),
    overflow: 'hidden',
    backgroundColor: '#000000',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    ...Theme.shadows.lg,
  },
  localVideoView: {
    width: '100%',
    height: '100%',
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: hp(6),
    gap: wp(4),
  },
  controlButton: {
    width: wp(14),
    height: wp(14),
    borderRadius: wp(7),
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  controlButtonActive: {
    backgroundColor: 'rgba(239, 68, 68, 0.8)',
    borderColor: '#EF4444',
  },
  endCallButton: {
    backgroundColor: '#EF4444',
    width: wp(16),
    height: wp(16),
    borderRadius: wp(8),
    borderColor: '#DC2626',
  },
  callInfo: {
    position: 'absolute',
    top: hp(4),
    left: wp(4),
    alignItems: 'flex-start',
    gap: hp(0.5),
  },
  callDuration: {
    color: '#FFFFFF',
    fontSize: rf(18),
    fontWeight: '600',
  },
  callStatus: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: rf(12),
    fontWeight: '400',
  },
  commandBox: {
    marginTop: hp(2),
    padding: wp(4),
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: rf(8),
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  commandText: {
    color: '#FFFFFF',
    fontSize: rf(14),
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    textAlign: 'center',
  },
  backButton: {
    marginTop: hp(3),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: wp(2),
    paddingHorizontal: wp(6),
    paddingVertical: hp(1.5),
    backgroundColor: '#2E7D32',
    borderRadius: rf(8),
  },
  backButtonText: {
    color: '#FFFFFF',
    fontSize: rf(16),
    fontWeight: '600',
  },
});
