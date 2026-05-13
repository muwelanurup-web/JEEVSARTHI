import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Image,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../../constants/Theme';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import { consultationAPI } from '../../config/api';
import { wp, hp, rf } from '../../utils/responsive';
import { useAuth } from '../../context/AuthContext';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { Audio } from 'expo-av';
import { useCallback } from 'react';
import { SOCKET_URL, getSocketAuthToken } from '../../config/socket';
import { useSocket } from '../../context/SocketContext';

export default function ConsultationChatScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { consultationId } = route.params || {};
  const { user } = useAuth();
  const { emit: socketEmit } = useSocket();
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [consultation, setConsultation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recording, setRecording] = useState(null);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [playingAudioId, setPlayingAudioId] = useState(null);
  const scrollViewRef = useRef(null);
  const recordingDurationInterval = useRef(null);
  const soundRef = useRef(null);
  const socketRef = useRef(null);
  const socketRetryCount = useRef(0);
  const socketRetryTimeout = useRef(null);
  const lastSocketError = useRef(null);

  const loadMessages = async () => {
    try {
      if (!consultationId) return;
      
      const messagesResponse = await consultationAPI.getMessages(consultationId);
      if (messagesResponse.data.success) {
        const loadedMessages = messagesResponse.data.data.map((msg) => ({
          id: msg._id,
          sender: msg.senderRole,
          text: msg.text,
          image: msg.image,
          audio: msg.audio,
          audioDuration: msg.audioDuration,
          timestamp: new Date(msg.createdAt),
        }));
        setMessages(loadedMessages);
      }
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  };

  const loadConsultation = async () => {
    try {
      setLoading(true);
      if (consultationId) {
        // Load consultation details
        const consultationResponse = await consultationAPI.getConsultation(consultationId);
        if (consultationResponse.data.success) {
          setConsultation(consultationResponse.data.data);
        }

        // Load messages
        const messagesResponse = await consultationAPI.getMessages(consultationId);
        if (messagesResponse.data.success && messagesResponse.data.data.length > 0) {
          const loadedMessages = messagesResponse.data.data.map((msg) => ({
            id: msg._id,
            sender: msg.senderRole,
            text: msg.text,
            image: msg.image,
            audio: msg.audio,
            audioDuration: msg.audioDuration,
            timestamp: new Date(msg.createdAt),
          }));
          setMessages(loadedMessages);
        } else {
          // If no messages, initialize with initial symptom
          const consultation = consultationResponse.data.data;
          if (consultation && (consultation.symptoms || consultation.symptom)) {
            setMessages([
              {
                id: 'initial',
                sender: 'farmer',
                text: consultation.symptoms || consultation.symptom,
                timestamp: new Date(consultation.createdAt),
              },
            ]);
          }
        }
      }
    } catch (error) {
      console.error('Error loading consultation:', error);
      Alert.alert('Error', 'Failed to load consultation');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConsultation();
    
    // Request audio permissions
    (async () => {
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== 'granted') {
        console.warn('Audio permission not granted');
      }
    })();

    // Setup socket connection for real-time messages
    const setupSocket = async () => {
      if (!consultationId) return;
      
      // Don't create multiple socket instances
      if (socketRef.current?.connected) {
        return; // Socket already connected
      }
      
      // Clear any existing retry timeout
      if (socketRetryTimeout.current) {
        clearTimeout(socketRetryTimeout.current);
        socketRetryTimeout.current = null;
      }
      
      // Clean up existing socket if any
      if (socketRef.current) {
        socketRef.current.removeAllListeners();
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      
      try {
        const io = require('socket.io-client');
        const token = await getSocketAuthToken();
        
        if (!token) {
          console.warn('No auth token for socket connection');
          return;
        }

        // Disable automatic reconnection to handle it manually and avoid spam
        socketRef.current = io(SOCKET_URL, {
          auth: { token },
          transports: ['websocket', 'polling'],
          reconnection: false, // Disable automatic reconnection
          timeout: 10000,
        });

        socketRef.current.on('connect', () => {
          console.log('Chat socket connected');
          socketRetryCount.current = 0; // Reset retry count on successful connection
          lastSocketError.current = null;
          socketRef.current.emit('join-consultation-chat', consultationId);
        });

        socketRef.current.on('connect_error', (error) => {
          const errorMessage = error.message || String(error) || 'websocket error';
          const now = Date.now();
          
          // Normalize error messages for comparison (group similar errors)
          const normalizedError = errorMessage.toLowerCase().includes('timeout') 
            ? 'timeout' 
            : errorMessage.toLowerCase().includes('websocket') || errorMessage.toLowerCase().includes('error')
            ? 'connection error'
            : errorMessage;
          
          // Suppress repeated errors (only log once per 15 seconds for same error type)
          if (lastSocketError.current) {
            const timeSinceLastError = now - (lastSocketError.current.timestamp || 0);
            const isSameErrorType = lastSocketError.current.normalized === normalizedError;
            
            if (isSameErrorType && timeSinceLastError < 15000) {
              return; // Suppress repeated error
            }
          }
          
          lastSocketError.current = { 
            message: errorMessage, 
            normalized: normalizedError,
            timestamp: now 
          };
          
          socketRetryCount.current += 1;
          
          // Only log first few attempts
          if (socketRetryCount.current <= 2) {
            console.warn(`Socket connection attempt ${socketRetryCount.current} failed: ${normalizedError}`);
          } else if (socketRetryCount.current === 3) {
            console.warn('Socket connection failed. Real-time features may be unavailable. Silencing further errors.');
          }
          
          // Stop after 3 attempts
          if (socketRetryCount.current >= 3) {
            if (socketRef.current) {
              socketRef.current.removeAllListeners();
              socketRef.current.disconnect();
              socketRef.current = null;
            }
          }
        });

        // Listen for new messages (including voice messages)
        socketRef.current.on('chat-message', (messageData) => {
          // Check if message already exists to avoid duplicates
          setMessages((prev) => {
            const exists = prev.some((msg) => msg.id === messageData.id || 
              (msg.id === messageData._id) ||
              (msg.sender === messageData.senderRole && 
               msg.text === messageData.text && 
               Math.abs(new Date(msg.timestamp).getTime() - new Date(messageData.timestamp || messageData.createdAt).getTime()) < 5000)
            );
            
            if (exists) return prev;
            
            return [...prev, {
              id: messageData.id || messageData._id,
              sender: messageData.senderRole,
              text: messageData.text,
              image: messageData.image,
              audio: messageData.audio,
              audioDuration: messageData.audioDuration,
              timestamp: new Date(messageData.timestamp || messageData.createdAt),
            }];
          });
        });

        socketRef.current.on('disconnect', (reason) => {
          if (reason === 'io server disconnect') {
            // Server disconnected, try to reconnect
            console.log('Chat socket disconnected by server');
          } else {
            console.log('Chat socket disconnected');
          }
        });
      } catch (error) {
        // Only log setup errors once
        if (socketRetryCount.current === 0) {
          console.warn('Error setting up socket:', error.message);
        }
        socketRetryCount.current += 1;
      }
    };

    setupSocket();

    return () => {
      // Clear retry timeout
      if (socketRetryTimeout.current) {
        clearTimeout(socketRetryTimeout.current);
        socketRetryTimeout.current = null;
      }
      
      // Cleanup socket
      if (socketRef.current) {
        socketRef.current.removeAllListeners();
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      
      // Reset retry count
      socketRetryCount.current = 0;
      lastSocketError.current = null;
      
      // Cleanup
      if (recordingDurationInterval.current) {
        clearInterval(recordingDurationInterval.current);
        recordingDurationInterval.current = null;
      }
      if (soundRef.current) {
        soundRef.current.unloadAsync().catch(() => {});
        soundRef.current = null;
      }
      // Clean up any active recording
      if (recording) {
        recording.stopAndUnloadAsync().catch(() => {});
        setRecording(null);
      }
      setIsRecording(false);
    };
  }, [consultationId]);

  // Refresh messages when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      if (consultationId) {
        loadMessages();
      }
    }, [consultationId])
  );

  useEffect(() => {
    // Scroll to bottom when messages change
    if (scrollViewRef.current) {
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messages]);

  const handleSendMessage = async () => {
    if (!newMessage.trim() || sending || !consultationId) return;
    
    const messageText = newMessage.trim();
    const tempId = Date.now().toString();
    
    // Optimistically add message
    const tempMessage = {
      id: tempId,
      text: messageText,
      sender: 'vet',
      timestamp: new Date(),
    };
    
    setMessages(prev => [...prev, tempMessage]);
    setNewMessage('');
    setSending(true);

    try {
      const response = await consultationAPI.sendMessage(consultationId, messageText);
      if (response.data.success) {
        // Replace temp message with actual message from server
        setMessages(prev => {
          const filtered = prev.filter(msg => msg.id !== tempId);
          return [...filtered, {
            id: response.data.data._id,
            sender: response.data.data.senderRole,
            text: response.data.data.text,
            image: response.data.data.image,
            audio: response.data.data.audio,
            audioDuration: response.data.data.audioDuration,
            timestamp: new Date(response.data.data.createdAt),
          }];
        });
      } else {
        // Remove optimistic message on error
        setMessages(prev => prev.filter(msg => msg.id !== tempId));
        Alert.alert('Error', response.data.message || 'Failed to send message');
        setNewMessage(messageText); // Restore message text
      }
    } catch (error) {
      console.error('Error sending message:', error);
      // Remove optimistic message on error
      setMessages(prev => prev.filter(msg => msg.id !== tempId));
      Alert.alert('Error', error.response?.data?.message || 'Failed to send message');
      setNewMessage(messageText); // Restore message text
    } finally {
      setSending(false);
    }
  };

  const handleImagePick = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Please grant camera roll permissions');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        const base64Image = `data:image/jpeg;base64,${asset.base64}`;
        
        // Send image message
        await sendImageMessage(base64Image);
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const handleDocumentPick = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'],
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        
        // Read file as base64 using expo-file-system
        try {
          const base64 = await FileSystem.readAsStringAsync(asset.uri, {
            encoding: 'base64',
          });
          
          // Determine MIME type
          const mimeType = asset.mimeType || 'application/pdf';
          const base64Data = `data:${mimeType};base64,${base64}`;
          
          // Send document as message with text indicating it's a document
          await sendImageMessage(base64Data, `📄 ${asset.name}`);
        } catch (readError) {
          console.error('Error reading file:', readError);
          Alert.alert('Error', 'Failed to read document file');
        }
      }
    } catch (error) {
      console.error('Error picking document:', error);
      Alert.alert('Error', 'Failed to pick document');
    }
  };

  const MAX_RECORDING_DURATION = 300; // 5 minutes in seconds

  const startRecording = async () => {
    // Prevent multiple simultaneous recordings
    if (isRecording || recording) {
      console.warn('Recording already in progress');
      return;
    }

    try {
      // Clean up any existing recording first
      if (recording) {
        try {
          await recording.stopAndUnloadAsync();
        } catch (cleanupError) {
          // Ignore cleanup errors
        }
        setRecording(null);
      }

      const { status } = await Audio.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Please grant microphone permissions to send voice messages');
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      // Clear any existing interval
      if (recordingDurationInterval.current) {
        clearInterval(recordingDurationInterval.current);
        recordingDurationInterval.current = null;
      }

      const { recording: newRecording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      
      setRecording(newRecording);
      setIsRecording(true);
      setRecordingDuration(0);

      // Start duration timer
      recordingDurationInterval.current = setInterval(() => {
        setRecordingDuration(prev => {
          const newDuration = prev + 1;
          // Auto-stop at max duration
          if (newDuration >= MAX_RECORDING_DURATION) {
            stopRecording();
            Alert.alert('Recording Limit', 'Maximum recording duration (5 minutes) reached');
          }
          return newDuration;
        });
      }, 1000);
    } catch (error) {
      console.error('Error starting recording:', error);
      
      // Clean up on error
      if (recording) {
        try {
          await recording.stopAndUnloadAsync();
        } catch (cleanupError) {
          // Ignore cleanup errors
        }
        setRecording(null);
      }
      setIsRecording(false);
      setRecordingDuration(0);
      
      if (error.message?.includes('Only one Recording object')) {
        Alert.alert('Recording Error', 'Please wait for the current recording to finish or try again in a moment.');
      } else {
        Alert.alert('Error', 'Failed to start recording. Please try again.');
      }
    }
  };

  const stopRecording = async () => {
    if (!recording) return;

    try {
      setIsRecording(false);
      if (recordingDurationInterval.current) {
        clearInterval(recordingDurationInterval.current);
        recordingDurationInterval.current = null;
      }

      await recording.stopAndUnloadAsync();
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
      });

      const uri = recording.getURI();
      const duration = recordingDuration;

      // Prevent sending very short recordings (likely accidental)
      if (duration < 1) {
        Alert.alert('Recording Too Short', 'Recording must be at least 1 second long');
        setRecording(null);
        setRecordingDuration(0);
        return;
      }

      // Read audio file as base64
      // Note: In expo-file-system v19+, use string 'base64' instead of EncodingType.Base64
      const base64 = await FileSystem.readAsStringAsync(uri, {
        encoding: 'base64',
      });

      const audioBase64 = `data:audio/m4a;base64,${base64}`;

      // Send voice message
      await sendVoiceMessage(audioBase64, duration);

      setRecording(null);
      setRecordingDuration(0);
    } catch (error) {
      console.error('Error stopping recording:', error);
      Alert.alert('Error', 'Failed to stop recording. Please try again.');
      // Cleanup even on error
      try {
        if (recording) {
          await recording.stopAndUnloadAsync();
        }
      } catch (cleanupError) {
        // Ignore cleanup errors
      }
      setRecording(null);
      setIsRecording(false);
      setRecordingDuration(0);
      if (recordingDurationInterval.current) {
        clearInterval(recordingDurationInterval.current);
        recordingDurationInterval.current = null;
      }
    }
  };

  const sendVoiceMessage = async (audioBase64, duration) => {
    if (!consultationId || sending) return;
    
    const tempId = Date.now().toString();
    const tempMessage = {
      id: tempId,
      sender: 'vet',
      text: '🎤 Voice message',
      audio: audioBase64,
      audioDuration: duration,
      timestamp: new Date(),
    };
    
    setMessages(prev => [...prev, tempMessage]);
    setSending(true);

    try {
      const response = await consultationAPI.sendMessage(
        consultationId,
        '🎤 Voice message',
        null,
        audioBase64,
        duration
      );
      if (response.data.success) {
        const messageData = {
          id: response.data.data._id,
          sender: response.data.data.senderRole,
          text: response.data.data.text,
          image: response.data.data.image,
          audio: response.data.data.audio,
          audioDuration: response.data.data.audioDuration,
          timestamp: new Date(response.data.data.createdAt),
        };

        setMessages(prev => {
          const filtered = prev.filter(msg => msg.id !== tempId);
          return [...filtered, messageData];
        });

        // Also emit via socket for real-time delivery
        socketEmit('send-message', {
          consultationId,
          message: response.data.data.text,
          image: response.data.data.image,
          audio: response.data.data.audio,
          audioDuration: response.data.data.audioDuration,
        });
      } else {
        setMessages(prev => prev.filter(msg => msg.id !== tempId));
        Alert.alert('Error', response.data.message || 'Failed to send voice message');
      }
    } catch (error) {
      console.error('Error sending voice message:', error);
      setMessages(prev => prev.filter(msg => msg.id !== tempId));
      Alert.alert('Error', error.response?.data?.message || 'Failed to send voice message');
    } finally {
      setSending(false);
    }
  };

  const playAudio = async (audioBase64, messageId) => {
    try {
      // Stop currently playing audio
      if (soundRef.current) {
        try {
          await soundRef.current.unloadAsync();
        } catch (e) {
          // Ignore cleanup errors
        }
        soundRef.current = null;
      }

      if (playingAudioId === messageId) {
        // If same audio, stop it
        setPlayingAudioId(null);
        return;
      }

      setPlayingAudioId(messageId);

      // Convert base64 to URI
      const base64Data = audioBase64.split(',')[1];
      if (!base64Data) {
        throw new Error('Invalid audio data');
      }

      const uri = `${FileSystem.cacheDirectory}audio_${messageId}.m4a`;
      await FileSystem.writeAsStringAsync(uri, base64Data, {
        encoding: 'base64',
      });

      const { sound } = await Audio.Sound.createAsync(
        { uri },
        { shouldPlay: true }
      );

      soundRef.current = sound;

      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.didJustFinish) {
          setPlayingAudioId(null);
          sound.unloadAsync().catch(() => {});
          soundRef.current = null;
        }
        if (status.error) {
          console.error('Audio playback error:', status.error);
          setPlayingAudioId(null);
          sound.unloadAsync().catch(() => {});
          soundRef.current = null;
          Alert.alert('Playback Error', 'Failed to play audio message');
        }
      });
    } catch (error) {
      console.error('Error playing audio:', error);
      Alert.alert('Error', 'Failed to play audio message. Please try again.');
      setPlayingAudioId(null);
    }
  };

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${String(secs).padStart(2, '0')}`;
  };

  const sendImageMessage = async (imageBase64, caption = '') => {
    if (!consultationId || sending) return;
    
    const tempId = Date.now().toString();
    const tempMessage = {
      id: tempId,
      sender: 'vet',
      image: imageBase64,
      text: caption,
      timestamp: new Date(),
    };
    
    setMessages(prev => [...prev, tempMessage]);
    setSending(true);

    try {
      const response = await consultationAPI.sendMessage(consultationId, caption || '📷 Image', imageBase64);
      if (response.data.success) {
        setMessages(prev => {
          const filtered = prev.filter(msg => msg.id !== tempId);
          return [...filtered, {
            id: response.data.data._id,
            sender: response.data.data.senderRole,
            text: response.data.data.text,
            image: response.data.data.image,
            audio: response.data.data.audio,
            audioDuration: response.data.data.audioDuration,
            timestamp: new Date(response.data.data.createdAt),
          }];
        });
      } else {
        setMessages(prev => prev.filter(msg => msg.id !== tempId));
        Alert.alert('Error', response.data.message || 'Failed to send image');
      }
    } catch (error) {
      console.error('Error sending image:', error);
      setMessages(prev => prev.filter(msg => msg.id !== tempId));
      Alert.alert('Error', error.response?.data?.message || 'Failed to send image');
    } finally {
      setSending(false);
    }
  };

  const formatTime = (date) => {
    return new Date(date).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  };

  const formatDistance = (distance) => {
    if (!distance) return 'Distance unknown';
    if (distance < 1000) {
      return `${Math.round(distance)}m away`;
    }
    return `${(distance / 1000).toFixed(1)} km away`;
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#1976D2" />
        <Text style={styles.loadingText}>Loading consultation...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.headerButton}
        >
          <Ionicons name="arrow-back" size={rf(24)} color="#1F2937" />
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={styles.farmerName}>
            {consultation?.farmerName || consultation?.farmerId?.name || 'Farmer'}
          </Text>
          <View style={styles.distanceContainer}>
            <Ionicons name="location" size={rf(12)} color="#6B7280" />
            <Text style={styles.distance}>
              {formatDistance(consultation?.distance)}
            </Text>
          </View>
        </View>
        <TouchableOpacity
          style={styles.videoButton}
          onPress={() => navigation.navigate('VideoCall', { consultationId })}
        >
          <Ionicons name="videocam" size={rf(20)} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {/* Messages */}
      <ScrollView
        ref={scrollViewRef}
        style={styles.messagesContainer}
        contentContainerStyle={styles.messagesContent}
        showsVerticalScrollIndicator={false}
      >
        {messages.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No messages yet</Text>
            <Text style={styles.emptySubtext}>Start the conversation</Text>
          </View>
        ) : (
          messages.map((message) => (
            <View
              key={message.id}
              style={[
                styles.messageContainer,
                message.sender === 'vet' ? styles.messageRight : styles.messageLeft,
              ]}
            >
              <View
                style={[
                  styles.messageBubble,
                  message.sender === 'vet' ? styles.vetMessage : styles.farmerMessage,
                ]}
              >
                {message.audio ? (
                  <TouchableOpacity
                    style={styles.audioContainer}
                    onPress={() => playAudio(message.audio, message.id)}
                  >
                    <Ionicons
                      name={playingAudioId === message.id ? 'pause' : 'play'}
                      size={rf(20)}
                      color={message.sender === 'vet' ? '#FFFFFF' : '#1976D2'}
                    />
                    <View style={styles.audioInfo}>
                      <View style={styles.audioWaveform}>
                        {[...Array(20)].map((_, i) => (
                          <View
                            key={i}
                            style={[
                              styles.waveformBar,
                              {
                                height: rf(playingAudioId === message.id ? 8 + Math.random() * 12 : 4),
                                backgroundColor: message.sender === 'vet' ? '#FFFFFF' : '#1976D2',
                              },
                            ]}
                          />
                        ))}
                      </View>
                      <Text
                        style={[
                          styles.audioDuration,
                          message.sender === 'vet' ? styles.vetMessageTime : styles.farmerMessageTime,
                        ]}
                      >
                        {formatDuration(message.audioDuration || 0)}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ) : message.image ? (
                  <>
                    {message.image.startsWith('data:application/pdf') || message.text?.includes('📄') ? (
                      <TouchableOpacity
                        style={styles.documentContainer}
                        onPress={() => {
                          // Open document viewer or download
                          Alert.alert('Document', 'Document received. Open with external viewer?');
                        }}
                      >
                        <Ionicons name="document-text" size={rf(40)} color={message.sender === 'vet' ? '#FFFFFF' : '#1976D2'} />
                        <Text
                          style={[
                            styles.documentText,
                            message.sender === 'vet' ? styles.vetMessageText : styles.farmerMessageText,
                          ]}
                        >
                          {message.text || 'Document'}
                        </Text>
                        <Text
                          style={[
                            styles.documentSubtext,
                            message.sender === 'vet' ? styles.vetMessageTime : styles.farmerMessageTime,
                          ]}
                        >
                          Tap to view
                        </Text>
                      </TouchableOpacity>
                    ) : (
                      <Image source={{ uri: message.image }} style={styles.messageImage} />
                    )}
                    {message.text && !message.text.includes('📄') && (
                      <Text
                        style={[
                          styles.messageText,
                          styles.imageCaption,
                          message.sender === 'vet' ? styles.vetMessageText : styles.farmerMessageText,
                        ]}
                      >
                        {message.text}
                      </Text>
                    )}
                  </>
                ) : (
                  <Text
                    style={[
                      styles.messageText,
                      message.sender === 'vet' ? styles.vetMessageText : styles.farmerMessageText,
                    ]}
                  >
                    {message.text}
                  </Text>
                )}
                <Text
                  style={[
                    styles.messageTime,
                    message.sender === 'vet' ? styles.vetMessageTime : styles.farmerMessageTime,
                  ]}
                >
                  {formatTime(message.timestamp)}
                </Text>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {/* Quick Actions Bar */}
      <View style={styles.quickActionsBar}>
        <TouchableOpacity
          style={styles.quickActionButton}
          onPress={() => navigation.navigate('AddPrescription', { consultationId })}
        >
          <Ionicons name="document-text" size={rf(16)} color="#1976D2" />
          <Text style={styles.quickActionText}>Send Prescription</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.quickActionButton}
          onPress={() => navigation.navigate('VideoCall', { consultationId })}
        >
          <Ionicons name="videocam" size={rf(16)} color="#1976D2" />
          <Text style={styles.quickActionText}>Video Call</Text>
        </TouchableOpacity>
      </View>

      {/* Input Bar */}
      <View style={styles.inputContainer}>
        <TouchableOpacity
          style={styles.attachButton}
          onPress={() => {
            Alert.alert(
              'Attach File',
              'Choose an option',
              [
                { text: 'Image', onPress: handleImagePick },
                { text: 'Document', onPress: handleDocumentPick },
                { text: 'Cancel', style: 'cancel' },
              ]
            );
          }}
        >
          <Ionicons name="attach" size={rf(20)} color="#6B7280" />
        </TouchableOpacity>
        <View style={styles.inputWrapper}>
          <TextInput
            style={styles.input}
            value={newMessage}
            onChangeText={setNewMessage}
            placeholder="Type a message..."
            placeholderTextColor="#9CA3AF"
            multiline
            maxLength={500}
          />
          {!isRecording ? (
            <TouchableOpacity
              style={styles.micButton}
              onPress={startRecording}
              disabled={sending}
            >
              <Ionicons
                name="mic-outline"
                size={rf(18)}
                color="#6B7280"
              />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.stopButton}
              onPress={stopRecording}
            >
              <Ionicons
                name="stop"
                size={rf(18)}
                color="#FFFFFF"
              />
            </TouchableOpacity>
          )}
          {isRecording && (
            <View style={styles.recordingIndicator}>
              <View style={styles.recordingDot} />
              <Text style={styles.recordingText}>{formatDuration(recordingDuration)}</Text>
              <TouchableOpacity
                style={styles.stopButtonInIndicator}
                onPress={stopRecording}
              >
                <Ionicons name="stop" size={rf(16)} color="#FFFFFF" />
                <Text style={styles.stopButtonText}>Stop</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
        <TouchableOpacity
          style={styles.sendButton}
          onPress={handleSendMessage}
          disabled={!newMessage.trim() || sending}
        >
          {sending ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Ionicons name="send" size={rf(20)} color="#FFFFFF" />
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: hp(2),
  },
  loadingText: {
    fontSize: rf(14),
    color: '#6B7280',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: wp(4),
    paddingVertical: hp(2),
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    gap: wp(3),
  },
  headerButton: {
    width: wp(10),
    height: wp(10),
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerInfo: {
    flex: 1,
  },
  farmerName: {
    fontSize: rf(16),
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: hp(0.3),
  },
  distanceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(1),
  },
  distance: {
    fontSize: rf(12),
    color: '#6B7280',
  },
  videoButton: {
    width: wp(10),
    height: wp(10),
    borderRadius: wp(5),
    backgroundColor: '#1976D2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  messagesContainer: {
    flex: 1,
  },
  messagesContent: {
    padding: wp(4),
    paddingBottom: hp(2),
  },
  messageContainer: {
    marginBottom: hp(1.5),
  },
  messageLeft: {
    alignItems: 'flex-start',
  },
  messageRight: {
    alignItems: 'flex-end',
  },
  messageBubble: {
    maxWidth: '75%',
    borderRadius: rf(18),
    padding: wp(3.5),
    paddingBottom: wp(2.5),
    ...Theme.shadows.sm,
  },
  vetMessage: {
    backgroundColor: '#1976D2', // Blue for vet (your messages)
    borderBottomRightRadius: rf(4),
    borderWidth: 0,
  },
  farmerMessage: {
    backgroundColor: '#F3F4F6', // Light gray for farmer (received messages)
    borderBottomLeftRadius: rf(4),
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  messageText: {
    fontSize: rf(14.5),
    color: '#1F2937',
    lineHeight: rf(21),
    fontWeight: '400',
  },
  vetMessageText: {
    color: '#FFFFFF',
    fontWeight: '500',
  },
  farmerMessageText: {
    color: '#1F2937',
    fontWeight: '400',
  },
  messageImage: {
    width: wp(60),
    height: wp(45),
    borderRadius: rf(12),
    marginBottom: hp(0.5),
  },
  documentContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: wp(4),
    minWidth: wp(50),
    gap: hp(1),
  },
  documentText: {
    fontSize: rf(14),
    fontWeight: '500',
    textAlign: 'center',
  },
  documentSubtext: {
    fontSize: rf(11),
    marginTop: hp(0.5),
  },
  imageCaption: {
    marginTop: hp(0.5),
    fontSize: rf(12),
  },
  messageTime: {
    fontSize: rf(10.5),
    color: '#9CA3AF',
    marginTop: hp(0.5),
    alignSelf: 'flex-end',
    fontWeight: '400',
  },
  vetMessageTime: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontWeight: '400',
  },
  farmerMessageTime: {
    color: '#6B7280',
    fontWeight: '400',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: hp(10),
    gap: hp(1),
  },
  emptyText: {
    fontSize: rf(16),
    color: '#6B7280',
  },
  emptySubtext: {
    fontSize: rf(14),
    color: '#9CA3AF',
  },
  quickActionsBar: {
    flexDirection: 'row',
    gap: wp(2),
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.5),
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  quickActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(1.5),
    paddingHorizontal: wp(3),
    paddingVertical: hp(1),
    borderRadius: rf(999),
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  quickActionText: {
    fontSize: rf(12),
    color: '#1976D2',
    fontWeight: '500',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.5),
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    gap: wp(2),
  },
  attachButton: {
    width: wp(10),
    height: wp(10),
    justifyContent: 'center',
    alignItems: 'center',
  },
  inputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: rf(999),
    paddingHorizontal: wp(3),
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  input: {
    flex: 1,
    fontSize: rf(14),
    color: '#1F2937',
    paddingVertical: hp(1),
    maxHeight: hp(10),
  },
  micButton: {
    width: wp(8),
    height: wp(8),
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButton: {
    width: wp(10),
    height: wp(10),
    borderRadius: wp(5),
    backgroundColor: '#2E7D32',
    justifyContent: 'center',
    alignItems: 'center',
  },
  stopButton: {
    width: wp(8),
    height: wp(8),
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#EF4444',
    borderRadius: wp(4),
  },
  recordingIndicator: {
    position: 'absolute',
    bottom: hp(12),
    left: wp(4),
    right: wp(4),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#EF4444',
    paddingVertical: hp(1.5),
    paddingHorizontal: wp(4),
    borderRadius: rf(20),
    gap: wp(2),
  },
  stopButtonInIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(1),
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingVertical: hp(0.5),
    paddingHorizontal: wp(2),
    borderRadius: rf(12),
  },
  stopButtonText: {
    color: '#FFFFFF',
    fontSize: rf(12),
    fontWeight: '600',
  },
  recordingDot: {
    width: rf(8),
    height: rf(8),
    borderRadius: rf(4),
    backgroundColor: '#FFFFFF',
  },
  recordingText: {
    color: '#FFFFFF',
    fontSize: rf(14),
    fontWeight: '600',
  },
  audioContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
    paddingVertical: hp(1),
    paddingHorizontal: wp(2),
    minWidth: wp(50),
  },
  audioInfo: {
    flex: 1,
    gap: hp(0.5),
  },
  audioWaveform: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(0.5),
    height: rf(20),
  },
  waveformBar: {
    width: rf(2),
    borderRadius: rf(1),
  },
  audioDuration: {
    fontSize: rf(11),
    marginTop: hp(0.3),
  },
});
