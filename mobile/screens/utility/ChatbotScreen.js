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
  Alert,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../../constants/Theme';
import { useNavigation } from '@react-navigation/native';
import { chatAPI } from '../../config/api';
import { wp, hp, rf } from '../../utils/responsive';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import Svg, { Path } from 'react-native-svg';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';

const LANGUAGES = [
  { code: 'en', name: 'English', native: 'English' },
  { code: 'hi', name: 'Hindi', native: 'हिन्दी' },
  { code: 'mr', name: 'Marathi', native: 'मराठी' },
  { code: 'gu', name: 'Gujarati', native: 'ગુજરાતી' },
];

const STARTER_SUGGESTIONS = {
  en: {
    farmer: [
      'What is the withdrawal period for Oxytetracycline?',
      'How to treat mastitis?',
      'Give symptoms of FMD',
      'Safe antibiotics for cows?',
      'AMU guidelines for goats?',
    ],
    vet: [
      'Differential diagnosis for fever in cattle',
      'Oxytetracycline mechanism of action',
      'Treatment protocol for mastitis',
      'MRL compliance guidelines',
      'AMR prevention strategies',
    ],
  },
  hi: {
    farmer: [
      'ऑक्सीटेट्रासाइक्लिन की वापसी अवधि क्या है?',
      'मास्टिटिस का इलाज कैसे करें?',
      'FMD के लक्षण बताएं',
      'गायों के लिए सुरक्षित एंटीबायोटिक्स',
      'बकरियों के लिए AMU दिशानिर्देश',
    ],
    vet: [
      'गायों में बुखार का डिफरेंशियल डायग्नोसिस',
      'ऑक्सीटेट्रासाइक्लिन की कार्रवाई की मेकेनिज्म',
      'मास्टिटिस के लिए उपचार प्रोटोकॉल',
      'MRL अनुपालन दिशानिर्देश',
      'AMR रोकथाम रणनीतियां',
    ],
  },
  mr: {
    farmer: [
      'ऑक्सीटेट्रासाइक्लिनची परतावा कालावधी काय आहे?',
      'मास्टिटिसचे उपचार कसे करावे?',
      'FMD ची लक्षणे द्या',
      'गायींसाठी सुरक्षित अँटीबायोटिक्स',
      'शेळ्यांसाठी AMU मार्गदर्शक तत्त्वे',
    ],
    vet: [
      'गायींमध्ये तापाचे डिफरेंशियल डायग्नोसिस',
      'ऑक्सीटेट्रासाइक्लिनची क्रियेची मेकॅनिझम',
      'मास्टिटिससाठी उपचार प्रोटोकॉल',
      'MRL अनुपालन मार्गदर्शक तत्त्वे',
      'AMR प्रतिबंध रणनीती',
    ],
  },
  gu: {
    farmer: [
      'ઓક્સિટેટ્રાસાઇક્લિનની પાછી લેવાની અવધિ શું છે?',
      'માસ્ટિટિસનો ઉપચાર કેવી રીતે કરવો?',
      'FMD ના લક્ષણો આપો',
      'ગાયો માટે સુરક્ષિત એન્ટિબાયોટિક્સ',
      'બકરીઓ માટે AMU માર્ગદર્શિકા',
    ],
    vet: [
      'ગાયોમાં તાવ માટે ડિફરેન્શિયલ ડાયગ્નોસિસ',
      'ઓક્સિટેટ્રાસાઇક્લિનની ક્રિયાની મેકેનિઝમ',
      'માસ્ટિટિસ માટે ઉપચાર પ્રોટોકોલ',
      'MRL પાલન માર્ગદર્શિકા',
      'AMR રોકથામ વ્યૂહરચના',
    ],
  },
};

// JEEVSARTHI Logo SVG Component
const JeevSarthiLogo = ({ size = 24, color = '#28A745' }) => (
  <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
    <Path
      d="M42.4379 44C42.4379 44 36.0744 33.9038 41.1692 24C46.8624 12.9336 42.2078 4 42.2078 4L7.01134 4C7.01134 4 11.6577 12.932 5.96912 23.9969C0.876273 33.9029 7.27094 44 7.27094 44L42.4379 44Z"
      fill={color}
    />
  </Svg>
);

export default function ChatbotScreen() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const { language: appLanguage } = useLanguage();
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState(appLanguage || 'en');
  const [showLanguagePicker, setShowLanguagePicker] = useState(false);
  const [typing, setTyping] = useState(false);
  const [recording, setRecording] = useState(null);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const scrollViewRef = useRef(null);
  const dot1Animation = useRef(new Animated.Value(0.3)).current;
  const dot2Animation = useRef(new Animated.Value(0.3)).current;
  const dot3Animation = useRef(new Animated.Value(0.3)).current;
  const recordingTimerRef = useRef(null);
  const waveAnimations = useRef([
    new Animated.Value(20),
    new Animated.Value(30),
    new Animated.Value(25),
    new Animated.Value(35),
    new Animated.Value(20),
  ]).current;

  const userRole = user?.role || 'farmer';

  // Request audio permissions on mount
  useEffect(() => {
    (async () => {
      try {
        await Audio.requestPermissionsAsync();
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: true,
          playsInSilentModeIOS: true,
        });
      } catch (error) {
        // Silently handle permission errors
      }
    })();
  }, []);

  // Typing animation for dots
  useEffect(() => {
    if (typing) {
      const animateDot = (animValue, delay) => {
        return Animated.loop(
          Animated.sequence([
            Animated.delay(delay),
            Animated.timing(animValue, {
              toValue: 1,
              duration: 500,
              useNativeDriver: true,
            }),
            Animated.timing(animValue, {
              toValue: 0.3,
              duration: 500,
              useNativeDriver: true,
            }),
          ])
        );
      };

      Animated.parallel([
        animateDot(dot1Animation, 0),
        animateDot(dot2Animation, 200),
        animateDot(dot3Animation, 400),
      ]).start();
    } else {
      dot1Animation.setValue(0.3);
      dot2Animation.setValue(0.3);
      dot3Animation.setValue(0.3);
    }
  }, [typing]);

  // Wave animation for recording
  useEffect(() => {
    if (isRecording) {
      const animateWave = (animValue, minHeight, maxHeight, delay) => {
        return Animated.loop(
          Animated.sequence([
            Animated.delay(delay),
            Animated.timing(animValue, {
              toValue: maxHeight,
              duration: 400,
              useNativeDriver: false,
            }),
            Animated.timing(animValue, {
              toValue: minHeight,
              duration: 400,
              useNativeDriver: false,
            }),
          ])
        );
      };

      Animated.parallel([
        animateWave(waveAnimations[0], 20, 35, 0),
        animateWave(waveAnimations[1], 25, 40, 100),
        animateWave(waveAnimations[2], 20, 30, 200),
        animateWave(waveAnimations[3], 30, 45, 150),
        animateWave(waveAnimations[4], 20, 35, 50),
      ]).start();
    } else {
      waveAnimations.forEach((anim) => anim.setValue(20));
    }
  }, [isRecording]);

  // Scroll to bottom when messages change
  useEffect(() => {
    if (scrollViewRef.current) {
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messages, typing]);

  const handleSendMessage = async (text = null) => {
    const messageText = text || inputText.trim();
    if (!messageText || loading) return;

    // Add user message
    const userMessage = {
      id: Date.now().toString(),
      text: messageText,
      sender: 'user',
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMessage]);
    setInputText('');
    setLoading(true);
    setTyping(true);

    try {
      const response = await chatAPI.sendMessage({
        message: messageText,
        language: selectedLanguage,
        role: userRole,
      });

      if (response.data.success) {
        // Add bot response
        const botMessage = {
          id: (Date.now() + 1).toString(),
          text: response.data.reply,
          sender: 'bot',
          timestamp: new Date(),
          suggestions: response.data.suggestions || [],
        };
        setMessages((prev) => [...prev, botMessage]);
      } else {
        Alert.alert('Error', response.data.message || 'Failed to get response');
      }
    } catch (error) {
      Alert.alert(
        'Error',
        error.response?.data?.message || 'Sorry, I couldn\'t process that. Please try again.'
      );
    } finally {
      setLoading(false);
      setTyping(false);
    }
  };

  const handleSuggestionClick = (suggestion) => {
    handleSendMessage(suggestion);
  };

  const handleClearChat = () => {
    Alert.alert(
      'Clear Chat',
      'Are you sure you want to clear all messages?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            try {
              await chatAPI.clearChat();
              setMessages([]);
            } catch (error) {
              // Silently handle error
            }
          },
        },
      ]
    );
  };

  const getStarterSuggestions = () => {
    return STARTER_SUGGESTIONS[selectedLanguage]?.[userRole] || STARTER_SUGGESTIONS.en.farmer;
  };

  const startRecording = async () => {
    try {
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Microphone permission is required for voice messages');
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording: newRecording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );

      setRecording(newRecording);
      setIsRecording(true);
      setRecordingDuration(0);

      // Start timer
      recordingTimerRef.current = setInterval(() => {
        setRecordingDuration((prev) => prev + 1);
      }, 1000);
    } catch (error) {
      Alert.alert('Error', 'Failed to start recording');
    }
  };

  const stopRecording = async () => {
    if (!recording) return;

    try {
      setIsRecording(false);
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
      }

      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();

      // For now, we'll show a message that voice recording was captured
      // In production, you'd send this to backend for transcription
      const userMessage = {
        id: Date.now().toString(),
        text: `🎤 Voice message (${formatDuration(recordingDuration)})`,
        sender: 'user',
        timestamp: new Date(),
        isVoiceMessage: true,
        voiceUri: uri,
      };

      setMessages((prev) => [...prev, userMessage]);

      // Note: Voice transcription would happen here
      // For now, show alert that user should type
      Alert.alert(
        'Voice Message',
        'Voice message recorded! Transcription feature coming soon. Please type your message for now.',
        [{ text: 'OK' }]
      );

      setRecording(null);
      setRecordingDuration(0);
    } catch (error) {
      Alert.alert('Error', 'Failed to stop recording');
      setRecording(null);
      setRecordingDuration(0);
    }
  };

  const cancelRecording = async () => {
    if (!recording) return;

    try {
      setIsRecording(false);
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
      }
      await recording.stopAndUnloadAsync();
      setRecording(null);
      setRecordingDuration(0);
    } catch (error) {
      // Silently handle error
    }
  };

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleMicPress = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  const renderMessage = (message, index) => {
    const isUser = message.sender === 'user';
    const showSuggestions = !isUser && message.suggestions && message.suggestions.length > 0;
    const isFirstMessage = index === 0 && !isUser;

    return (
      <View key={message.id}>
        <View
          style={[
            styles.messageRow,
            isUser ? styles.userMessageRow : styles.botMessageRow,
          ]}
        >
          {!isUser && (
            <View style={styles.botAvatarContainer}>
              <View style={styles.botAvatar}>
                <JeevSarthiLogo size={rf(24)} color="#28A745" />
              </View>
            </View>
          )}

          <View style={[styles.messageContent, isUser ? styles.userMessageContent : styles.botMessageContent]}>
            {!isUser && (
              <Text style={styles.botLabel}>JEEVSARTHI Assistant</Text>
            )}
            {isUser && (
              <Text style={styles.userLabel}>You</Text>
            )}
            <View style={[styles.messageBubble, isUser ? styles.userBubble : styles.botBubble]}>
              <Text style={[styles.messageText, isUser ? styles.userMessageText : styles.botMessageText]}>
                {message.text}
              </Text>
            </View>
          </View>
        </View>

        {/* Suggestions below bot message */}
        {showSuggestions && (
          <View style={styles.suggestionsWrapper}>
            {message.suggestions.map((suggestion, idx) => (
              <TouchableOpacity
                key={idx}
                style={styles.suggestionChip}
                onPress={() => handleSuggestionClick(suggestion)}
              >
                <Text style={styles.suggestionText}>{suggestion}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Starter suggestions for first bot message */}
        {isFirstMessage && messages.length === 1 && (
          <View style={styles.suggestionsWrapper}>
            {getStarterSuggestions().map((suggestion, idx) => (
              <TouchableOpacity
                key={idx}
                style={styles.suggestionChip}
                onPress={() => handleSuggestionClick(suggestion)}
              >
                <Text style={styles.suggestionText}>{suggestion}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>
    );
  };

  const renderTypingIndicator = () => {
    if (!typing) return null;

    return (
      <View style={styles.messageRow}>
        <View style={styles.botAvatarContainer}>
          <View style={styles.botAvatar}>
            <JeevSarthiLogo size={rf(24)} color="#28A745" />
          </View>
        </View>
        <View style={styles.botMessageContent}>
          <Text style={styles.botLabel}>JEEVSARTHI Assistant</Text>
          <View style={styles.typingBubble}>
            <Animated.View style={[styles.typingDot, { opacity: dot1Animation }]} />
            <Animated.View style={[styles.typingDot, { opacity: dot2Animation }]} />
            <Animated.View style={[styles.typingDot, { opacity: dot3Animation }]} />
          </View>
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerButton}>
          <Ionicons name="arrow-back" size={rf(24)} color="#212529" />
        </TouchableOpacity>
        
        <View style={styles.headerTitleContainer}>
          <JeevSarthiLogo size={rf(24)} color="#28A745" />
          <Text style={styles.headerTitle}>JEEVSARTHI Assistant</Text>
        </View>

        <TouchableOpacity
          onPress={() => setShowLanguagePicker(!showLanguagePicker)}
          style={styles.headerButton}
        >
          <Ionicons name="ellipsis-vertical" size={rf(24)} color="#212529" />
        </TouchableOpacity>
      </View>

      {/* Language Picker */}
      {showLanguagePicker && (
        <View style={styles.languagePicker}>
          <TouchableOpacity
            onPress={handleClearChat}
            style={styles.languageOption}
          >
            <Ionicons name="trash-outline" size={rf(18)} color="#D32F2F" />
            <Text style={[styles.languageOptionText, { color: '#D32F2F' }]}>Clear Chat</Text>
          </TouchableOpacity>
          {LANGUAGES.map((lang) => (
            <TouchableOpacity
              key={lang.code}
              style={[
                styles.languageOption,
                selectedLanguage === lang.code && styles.languageOptionActive,
              ]}
              onPress={() => {
                setSelectedLanguage(lang.code);
                setShowLanguagePicker(false);
              }}
            >
              <Text
                style={[
                  styles.languageOptionText,
                  selectedLanguage === lang.code && styles.languageOptionTextActive,
                ]}
              >
                {lang.native}
              </Text>
              {selectedLanguage === lang.code && (
                <Ionicons name="checkmark" size={rf(16)} color="#28A745" />
              )}
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Messages */}
      <ScrollView
        ref={scrollViewRef}
        style={styles.messagesContainer}
        contentContainerStyle={styles.messagesContent}
        showsVerticalScrollIndicator={false}
      >
        {messages.length === 0 && (
          <View style={styles.welcomeMessage}>
            <View style={styles.messageRow}>
              <View style={styles.botAvatarContainer}>
                <View style={styles.botAvatar}>
                  <JeevSarthiLogo size={rf(24)} color="#28A745" />
                </View>
              </View>
              <View style={styles.botMessageContent}>
                <Text style={styles.botLabel}>JEEVSARTHI Assistant</Text>
                <View style={styles.botBubble}>
                  <Text style={styles.botMessageText}>
                    Hello! I am your JEEVSARTHI Assistant. How can I help you today?
                  </Text>
                </View>
              </View>
            </View>

            {/* Quick AI Actions */}
            <View style={styles.quickActionsContainer}>
              <Text style={styles.quickActionsTitle}>Quick AI Tools</Text>
              <View style={styles.quickActionsGrid}>
                {userRole === 'farmer' ? (
                  <>
                    <TouchableOpacity
                      style={styles.quickActionButton}
                      onPress={() => navigation.navigate('AISymptomChecker')}
                    >
                      <Ionicons name="search" size={rf(20)} color="#9C27B0" />
                      <Text style={styles.quickActionText}>Symptom Check</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.quickActionButton}
                      onPress={() => navigation.navigate('AIMedicineGuidance')}
                    >
                      <Ionicons name="book" size={rf(20)} color="#E91E63" />
                      <Text style={styles.quickActionText}>Medicine Guide</Text>
                    </TouchableOpacity>
                  </>
                ) : (
                  <>
                    <TouchableOpacity
                      style={styles.quickActionButton}
                      onPress={() => navigation.navigate('AIPrescriptionHelper')}
                    >
                      <Ionicons name="sparkles" size={rf(20)} color="#9C27B0" />
                      <Text style={styles.quickActionText}>Prescription Helper</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.quickActionButton}
                      onPress={() => navigation.navigate('AIMRLHelper')}
                    >
                      <Ionicons name="shield" size={rf(20)} color="#E91E63" />
                      <Text style={styles.quickActionText}>MRL Helper</Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            </View>

            <View style={styles.suggestionsWrapper}>
              {getStarterSuggestions().map((suggestion, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={styles.suggestionChip}
                  onPress={() => handleSuggestionClick(suggestion)}
                >
                  <Text style={styles.suggestionText}>{suggestion}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {messages.map((message, index) => renderMessage(message, index))}
        {renderTypingIndicator()}
      </ScrollView>

      {/* Recording Indicator */}
      {isRecording && (
        <View style={styles.recordingContainer}>
          <View style={styles.recordingIndicator}>
            <View style={styles.recordingDot} />
            <Text style={styles.recordingText}>Recording... {formatDuration(recordingDuration)}</Text>
          </View>
          <TouchableOpacity
            style={styles.cancelRecordingButton}
            onPress={cancelRecording}
          >
            <Text style={styles.cancelRecordingText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Input */}
      <View style={styles.inputContainer}>
        <View style={styles.inputWrapper}>
          {!isRecording ? (
            <>
              <TextInput
                style={styles.input}
                placeholder="Ask me anything..."
                placeholderTextColor="#6C757D"
                value={inputText}
                onChangeText={setInputText}
                multiline
                maxLength={500}
                editable={!loading}
              />
              <View style={styles.inputActions}>
                <TouchableOpacity
                  style={styles.inputActionButton}
                  onPress={handleMicPress}
                  onLongPress={startRecording}
                >
                  <Ionicons name="mic" size={rf(22)} color="#6C757D" />
                </TouchableOpacity>
                {inputText.trim() && (
                  <TouchableOpacity
                    style={styles.sendButton}
                    onPress={() => handleSendMessage()}
                    disabled={loading}
                  >
                    <Ionicons name="send" size={rf(18)} color="#FFFFFF" />
                  </TouchableOpacity>
                )}
              </View>
            </>
          ) : (
            <View style={styles.recordingInputWrapper}>
              <View style={styles.recordingWave}>
                {waveAnimations.map((anim, index) => (
                  <Animated.View
                    key={index}
                    style={[
                      styles.waveBar,
                      {
                        height: anim,
                      },
                    ]}
                  />
                ))}
              </View>
              <TouchableOpacity
                style={styles.stopRecordingButton}
                onPress={stopRecording}
              >
                <Ionicons name="stop" size={rf(20)} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F6F8F6',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: wp(4),
    paddingVertical: hp(2),
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.08)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 3,
  },
  headerButton: {
    width: wp(10),
    height: wp(10),
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(3),
  },
  headerTitle: {
    fontSize: rf(18),
    fontWeight: 'bold',
    color: '#212529',
  },
  languagePicker: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
    paddingHorizontal: wp(4),
    paddingVertical: hp(1),
  },
  languageOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: hp(1.2),
    paddingHorizontal: wp(3),
    borderRadius: rf(8),
    marginBottom: hp(0.5),
  },
  languageOptionActive: {
    backgroundColor: '#F6F8F6',
  },
  languageOptionText: {
    fontSize: rf(14),
    color: '#212529',
  },
  languageOptionTextActive: {
    fontWeight: '600',
    color: '#28A745',
  },
  messagesContainer: {
    flex: 1,
  },
  messagesContent: {
    padding: wp(4),
    paddingTop: hp(2),
    paddingBottom: hp(3),
    gap: hp(2),
  },
  welcomeMessage: {
    gap: hp(1),
  },
  quickActionsContainer: {
    marginTop: hp(2),
    marginBottom: hp(2),
    marginLeft: wp(13.5),
    marginRight: wp(4),
  },
  quickActionsTitle: {
    fontSize: rf(13),
    fontWeight: '600',
    color: '#6C757D',
    marginBottom: hp(1),
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: wp(2.5),
  },
  quickActionButton: {
    flex: 1,
    minWidth: wp(40),
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
    paddingHorizontal: wp(3.5),
    paddingVertical: hp(1.5),
    borderRadius: rf(12),
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E0E0E0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  quickActionText: {
    fontSize: rf(13),
    fontWeight: '600',
    color: '#212529',
    flex: 1,
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: wp(2.5),
    marginBottom: hp(0.5),
  },
  botMessageRow: {
    justifyContent: 'flex-start',
  },
  userMessageRow: {
    justifyContent: 'flex-end',
  },
  botAvatarContainer: {
    width: wp(11),
    height: wp(11),
    marginBottom: hp(0.2),
  },
  botAvatar: {
    width: wp(11),
    height: wp(11),
    borderRadius: wp(5.5),
    backgroundColor: 'rgba(40, 167, 69, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(40, 167, 69, 0.2)',
  },
  messageContent: {
    flex: 1,
    maxWidth: wp(78),
  },
  botMessageContent: {
    alignItems: 'flex-start',
  },
  userMessageContent: {
    alignItems: 'flex-end',
  },
  botLabel: {
    fontSize: rf(14),
    fontWeight: '500',
    color: '#28A745',
    marginBottom: hp(0.3),
  },
  userLabel: {
    fontSize: rf(14),
    fontWeight: '400',
    color: '#6C757D',
    marginBottom: hp(0.3),
    textAlign: 'right',
  },
  messageBubble: {
    paddingHorizontal: wp(4.5),
    paddingVertical: hp(1.8),
    borderRadius: rf(16),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  botBubble: {
    backgroundColor: '#E7F3E7',
    borderBottomLeftRadius: rf(4),
  },
  userBubble: {
    backgroundColor: '#007BFF',
    borderBottomRightRadius: rf(4),
  },
  messageText: {
    fontSize: rf(15.5),
    lineHeight: rf(23),
    letterSpacing: 0.2,
  },
  botMessageText: {
    color: '#212529',
  },
  userMessageText: {
    color: '#FFFFFF',
  },
  suggestionsWrapper: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: wp(2.5),
    marginLeft: wp(13.5),
    marginTop: hp(-0.8),
    marginBottom: hp(1.5),
    paddingRight: wp(4),
  },
  suggestionChip: {
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.2),
    borderRadius: rf(20),
    backgroundColor: '#E7F3E7',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
    marginBottom: hp(0.3),
    borderWidth: 1,
    borderColor: 'rgba(40, 167, 69, 0.15)',
  },
  suggestionText: {
    fontSize: rf(13.5),
    fontWeight: '500',
    color: '#212529',
    lineHeight: rf(19),
  },
  typingBubble: {
    flexDirection: 'row',
    gap: wp(2),
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.5),
    borderRadius: rf(12),
    borderBottomLeftRadius: 0,
    backgroundColor: '#E7F3E7',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  typingDot: {
    width: rf(12),
    height: rf(12),
    borderRadius: rf(6),
    backgroundColor: '#28A745',
  },
  inputContainer: {
    paddingHorizontal: wp(4),
    paddingTop: hp(1.5),
    paddingBottom: hp(2),
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.08)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 10,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: '#E7F3E7',
    borderRadius: rf(24),
    paddingLeft: wp(3),
    paddingRight: wp(2),
    paddingVertical: hp(0.8),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
    minHeight: hp(5.5),
  },
  input: {
    flex: 1,
    paddingHorizontal: wp(3),
    paddingVertical: hp(1),
    fontSize: rf(15.5),
    color: '#212529',
    maxHeight: hp(10),
    minHeight: hp(4),
    lineHeight: rf(22),
  },
  inputActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(1.5),
    paddingLeft: wp(1),
  },
  inputActionButton: {
    width: wp(11),
    height: wp(11),
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: rf(22),
  },
  sendButton: {
    width: wp(11),
    height: wp(11),
    borderRadius: rf(22),
    backgroundColor: '#28A745',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#28A745',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  sendButtonDisabled: {
    backgroundColor: '#6C757D',
    opacity: 0.5,
  },
  recordingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.5),
    backgroundColor: '#FFF3CD',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 193, 7, 0.3)',
  },
  recordingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
    flex: 1,
  },
  recordingDot: {
    width: rf(12),
    height: rf(12),
    borderRadius: rf(6),
    backgroundColor: '#D32F2F',
  },
  recordingText: {
    fontSize: rf(14),
    fontWeight: '600',
    color: '#856404',
  },
  cancelRecordingButton: {
    paddingHorizontal: wp(4),
    paddingVertical: hp(0.8),
    borderRadius: rf(8),
    backgroundColor: '#D32F2F',
  },
  cancelRecordingText: {
    fontSize: rf(13),
    fontWeight: '600',
    color: '#FFFFFF',
  },
  recordingInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flex: 1,
    paddingVertical: hp(0.5),
  },
  recordingWave: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(1.5),
    flex: 1,
    justifyContent: 'center',
  },
  waveBar: {
    width: rf(4),
    backgroundColor: '#28A745',
    borderRadius: rf(2),
    marginHorizontal: rf(1),
  },
  stopRecordingButton: {
    width: wp(12),
    height: wp(12),
    borderRadius: rf(24),
    backgroundColor: '#D32F2F',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: wp(2),
  },
});
