import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { consultationAPI } from '../services/api';
import { toast } from 'react-hot-toast';
import { io } from 'socket.io-client';
import {
  Video,
  VideoOff,
  Mic,
  MicOff,
  Phone,
  ArrowLeft,
  Loader2,
  User,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import {
  createPeerConnection,
  getUserMedia,
  stopStream,
  addLocalTracks,
  createLocalDescription,
  setRemoteDescription,
  addIceCandidate,
  isWebRTCSupported,
  ConnectionState,
  IceConnectionState,
} from '../utils/webrtc';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const SOCKET_URL = API_URL.replace('/api', '');

const ConsultationVideoPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const socketRef = useRef(null);
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const peerConnectionRef = useRef(null);

  const [consultation, setConsultation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [isCallActive, setIsCallActive] = useState(false);
  const [localStream, setLocalStream] = useState(null);
  const [connectionState, setConnectionState] = useState(ConnectionState.DISCONNECTED);
  const [iceConnectionState, setIceConnectionState] = useState(IceConnectionState.NEW);
  const [isConnecting, setIsConnecting] = useState(false);

  useEffect(() => {
    // Check WebRTC support
    if (!isWebRTCSupported()) {
      toast.error('WebRTC is not supported in this browser. Please use a modern browser like Chrome, Firefox, or Safari.');
      navigate(-1);
      return;
    }

    // Initialize socket first
    setupSocket();
    loadConsultation();

    return () => {
      cleanup();
    };
  }, [id]);

  const cleanup = () => {
    if (localStream) {
      stopStream(localStream);
      setLocalStream(null);
    }
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }
    setConnectionState(ConnectionState.CLOSED);
  };

  const loadConsultation = async () => {
    try {
      setLoading(true);
      const response = await consultationAPI.getConsultation(id);
      if (response.data.success) {
        setConsultation(response.data.data);
        if (response.data.data.status === 'active') {
          startCall();
        }
      } else {
        toast.error('Consultation not found');
        navigate('/dashboard/consultation/request');
      }
    } catch (error) {
      console.error('Error loading consultation:', error);
      toast.error('Failed to load consultation');
      navigate('/dashboard/consultation/request');
    } finally {
      setLoading(false);
    }
  };

  const setupSocket = () => {
    const token = localStorage.getItem('token');
    socketRef.current = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
    });

    socketRef.current.on('connect', () => {
      console.log('Video socket connected');
      socketRef.current.emit('join-consultation-video', id);
    });

    socketRef.current.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
      toast.error('Failed to connect to server. Please check your connection.');
    });

    socketRef.current.on('user-joined-video', (data) => {
      console.log('User joined video:', data);
      // If peer connection exists and we have local stream, create offer
      if (peerConnectionRef.current && localStream) {
        createAndSendOffer();
      }
    });

    socketRef.current.on('video-offer', async (offer) => {
      try {
        console.log('Received video offer');
        
        // Initialize peer connection if it doesn't exist
        if (!peerConnectionRef.current) {
          await initializePeerConnection();
        }

        if (!peerConnectionRef.current) {
          console.error('Failed to initialize peer connection');
          toast.error('Failed to initialize connection. Please try again.');
          return;
        }

        await setRemoteDescription(peerConnectionRef.current, offer);
        const answer = await createLocalDescription(peerConnectionRef.current, 'answer');
        
        if (socketRef.current && socketRef.current.connected) {
          socketRef.current.emit('video-answer', {
            consultationId: id,
            answer,
          });
          console.log('Sent video answer');
        }
        setIsConnecting(true);
      } catch (error) {
        console.error('Error handling video offer:', error);
        toast.error('Failed to accept call. Please try again.');
      }
    });

    socketRef.current.on('video-answer', async (answer) => {
      try {
        if (!peerConnectionRef.current) {
          console.error('Peer connection not initialized');
          return;
        }

        await setRemoteDescription(peerConnectionRef.current, answer);
        setIsConnecting(true);
      } catch (error) {
        console.error('Error handling video answer:', error);
        toast.error('Failed to establish connection. Please try again.');
      }
    });

    socketRef.current.on('ice-candidate', async (candidate) => {
      try {
        if (peerConnectionRef.current) {
          await addIceCandidate(peerConnectionRef.current, candidate);
        }
      } catch (error) {
        console.error('Error adding ICE candidate:', error);
      }
    });

    socketRef.current.on('call-ended', () => {
      toast.info('Call ended by other participant');
      endCall();
    });

    socketRef.current.on('error', (error) => {
      console.error('Socket error:', error);
      toast.error('Connection error. Please try again.');
    });
  };

  const initializePeerConnection = async () => {
    try {
      // Get user media if not already obtained
      let stream = localStream;
      if (!stream) {
        stream = await getUserMedia({
          video: {
            width: { ideal: 1280 },
            height: { ideal: 720 },
            facingMode: 'user',
          },
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });

        setLocalStream(stream);
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }
      }

      // Create peer connection with enhanced configuration
      peerConnectionRef.current = createPeerConnection({
        onIceCandidate: (candidate) => {
          if (socketRef.current && socketRef.current.connected) {
            socketRef.current.emit('ice-candidate', {
              consultationId: id,
              candidate: candidate.toJSON(),
            });
          }
        },
        onTrack: (event) => {
          if (remoteVideoRef.current) {
            remoteVideoRef.current.srcObject = event.streams[0];
          }
          setIsCallActive(true);
          setConnectionState(ConnectionState.CONNECTED);
          setIsConnecting(false);
          toast.success('Call connected');
        },
        onConnectionStateChange: (state) => {
          setConnectionState(state);
          if (state === ConnectionState.CONNECTED) {
            setIsCallActive(true);
            setIsConnecting(false);
          } else if (state === ConnectionState.FAILED || state === ConnectionState.DISCONNECTED) {
            toast.error('Connection lost. Attempting to reconnect...');
            // Could implement reconnection logic here
          }
        },
        onIceConnectionStateChange: (state) => {
          setIceConnectionState(state);
          if (state === IceConnectionState.FAILED) {
            toast.error('Connection failed. Please check your network and try again.');
            setIsConnecting(false);
          } else if (state === IceConnectionState.CONNECTED || state === IceConnectionState.COMPLETED) {
            setIsCallActive(true);
            setIsConnecting(false);
          }
        },
      });

      // Add local tracks
      addLocalTracks(peerConnectionRef.current, stream);

      return true;
    } catch (error) {
      console.error('Error initializing peer connection:', error);
      toast.error(error.message || 'Failed to initialize connection. Please check your camera and microphone permissions.');
      setIsConnecting(false);
      setConnectionState(ConnectionState.FAILED);
      return false;
    }
  };

  const createAndSendOffer = async () => {
    try {
      if (!peerConnectionRef.current) {
        console.error('Peer connection not initialized');
        return;
      }

      console.log('Creating and sending offer');
      const offer = await createLocalDescription(peerConnectionRef.current, 'offer');
      if (socketRef.current && socketRef.current.connected) {
        socketRef.current.emit('video-offer', {
          consultationId: id,
          offer,
        });
        console.log('Sent video offer');
      } else {
        console.error('Socket not connected');
        toast.error('Socket not connected. Please wait and try again.');
      }
    } catch (error) {
      console.error('Error creating offer:', error);
      toast.error('Failed to start call. Please try again.');
    }
  };

  const startCall = async () => {
    try {
      setIsConnecting(true);
      setConnectionState(ConnectionState.CONNECTING);

      // Initialize peer connection
      const initialized = await initializePeerConnection();
      if (!initialized) {
        return;
      }

      // Wait a bit for socket to be ready
      if (!socketRef.current || !socketRef.current.connected) {
        toast.error('Not connected to server. Please wait a moment and try again.');
        return;
      }

      // Wait for other user to join, or send offer immediately
      setTimeout(() => {
        createAndSendOffer();
      }, 1000);
    } catch (error) {
      console.error('Error starting call:', error);
      toast.error(error.message || 'Failed to start video call. Please check your camera and microphone permissions.');
      setIsConnecting(false);
      setConnectionState(ConnectionState.FAILED);
      cleanup();
    }
  };

  const toggleVideo = () => {
    if (localStream) {
      const videoTrack = localStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !isVideoEnabled;
        setIsVideoEnabled(!isVideoEnabled);
      }
    }
  };

  const toggleAudio = () => {
    if (localStream) {
      const audioTrack = localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !isAudioEnabled;
        setIsAudioEnabled(!isAudioEnabled);
      }
    }
  };

  const endCall = () => {
    if (socketRef.current && socketRef.current.connected) {
      socketRef.current.emit('end-call', { consultationId: id });
    }
    cleanup();
    setIsCallActive(false);
    setIsConnecting(false);
    navigate(-1);
  };

  const getOtherUser = () => {
    if (!consultation) return null;
    if (user.role === 'farmer') {
      return consultation.vetId;
    } else {
      return consultation.farmerId;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#2E7D32] mx-auto mb-4" />
          <p className="text-gray-600">Loading video call...</p>
        </div>
      </div>
    );
  }

  const otherUser = getOtherUser();

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      {/* Header */}
      <div className="bg-gray-800 p-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              onClick={() => navigate(-1)}
              className="text-white hover:bg-gray-700 rounded-[12px]"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="flex items-center gap-3">
              {otherUser?.avatar ? (
                <img
                  src={otherUser.avatar}
                  alt={otherUser.name}
                  className="w-10 h-10 rounded-full object-cover"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-[#2E7D32] flex items-center justify-center text-white font-bold">
                  {otherUser?.name?.charAt(0) || 'U'}
                </div>
              )}
              <div>
                <h2 className="font-semibold text-white">
                  {user.role === 'farmer'
                    ? `Dr. ${otherUser?.name || 'Veterinarian'}`
                    : otherUser?.name || 'Farmer'}
                </h2>
                <p className="text-sm text-gray-400 flex items-center gap-2">
                  {isCallActive ? (
                    <>
                      <Wifi className="w-4 h-4 text-green-500" />
                      Call in progress
                    </>
                  ) : isConnecting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Connecting...
                    </>
                  ) : (
                    <>
                      <WifiOff className="w-4 h-4" />
                      Not connected
                    </>
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Video Container */}
      <div className="flex-1 relative">
        {/* Remote Video (Main) */}
        <div className="absolute inset-0 bg-black">
          {isCallActive ? (
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <div className="text-center">
                {otherUser?.avatar ? (
                  <img
                    src={otherUser.avatar}
                    alt={otherUser.name}
                    className="w-32 h-32 rounded-full object-cover mx-auto mb-4"
                  />
                ) : (
                  <div className="w-32 h-32 rounded-full bg-[#2E7D32] flex items-center justify-center text-white text-4xl font-bold mx-auto mb-4">
                    {otherUser?.name?.charAt(0) || 'U'}
                  </div>
                )}
                <p className="text-white text-xl">
                  {otherUser?.name || 'Connecting...'}
                </p>
                <p className="text-gray-400 mt-2">Waiting for connection...</p>
              </div>
            </div>
          )}
        </div>

        {/* Local Video (Small) */}
        {isCallActive && localStream && (
          <div className="absolute bottom-4 right-4 w-48 h-36 bg-black rounded-lg overflow-hidden border-2 border-white shadow-lg">
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
            />
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="bg-gray-800 p-6">
        <div className="max-w-6xl mx-auto flex items-center justify-center gap-4">
          <Button
            onClick={toggleVideo}
            className={`rounded-full w-14 h-14 ${
              isVideoEnabled
                ? 'bg-gray-700 hover:bg-gray-600 text-white'
                : 'bg-red-600 hover:bg-red-700 text-white'
            }`}
          >
            {isVideoEnabled ? (
              <Video className="w-6 h-6" />
            ) : (
              <VideoOff className="w-6 h-6" />
            )}
          </Button>

          <Button
            onClick={toggleAudio}
            className={`rounded-full w-14 h-14 ${
              isAudioEnabled
                ? 'bg-gray-700 hover:bg-gray-600 text-white'
                : 'bg-red-600 hover:bg-red-700 text-white'
            }`}
          >
            {isAudioEnabled ? (
              <Mic className="w-6 h-6" />
            ) : (
              <MicOff className="w-6 h-6" />
            )}
          </Button>

          <Button
            onClick={endCall}
            className="rounded-full w-14 h-14 bg-red-600 hover:bg-red-700 text-white"
          >
            <Phone className="w-6 h-6 rotate-[135deg]" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ConsultationVideoPage;

