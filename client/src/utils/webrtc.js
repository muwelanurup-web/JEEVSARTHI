/**
 * WebRTC Utility Module
 * Provides improved WebRTC connection management with better error handling,
 * TURN server support, and connection state management.
 */

/**
 * Get ICE server configuration with STUN and optional TURN servers
 * @returns {RTCConfiguration} RTCPeerConnection configuration
 */
export const getIceServers = () => {
  const configuration = {
    iceServers: [
      // Google STUN servers
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun2.l.google.com:19302' },
      { urls: 'stun:stun3.l.google.com:19302' },
      { urls: 'stun:stun4.l.google.com:19302' },
      // Additional STUN servers for better connectivity
      { urls: 'stun:stun.stunprotocol.org:3478' },
      { urls: 'stun:stun.voiparound.com' },
      { urls: 'stun:stun.voipbuster.com' },
      { urls: 'stun:stun.voipstunt.com' },
    ],
    iceCandidatePoolSize: 10,
  };

  // Add TURN servers from environment if available
  // For production, use a TURN service like Twilio, Xirsys, or self-hosted
  const turnServerUrl = import.meta.env.VITE_TURN_SERVER_URL;
  const turnServerUsername = import.meta.env.VITE_TURN_SERVER_USERNAME;
  const turnServerCredential = import.meta.env.VITE_TURN_SERVER_CREDENTIAL;

  if (turnServerUrl && turnServerUsername && turnServerCredential) {
    configuration.iceServers.push({
      urls: turnServerUrl,
      username: turnServerUsername,
      credential: turnServerCredential,
    });
  }

  // Free TURN servers - Enable by setting VITE_USE_FREE_TURN=true
  // Multiple free TURN options for better reliability
  const useFreeTurn = import.meta.env.VITE_USE_FREE_TURN === 'true' || 
                      import.meta.env.VITE_USE_FREE_TURN === undefined; // Default to true for free setup
  
  if (useFreeTurn) {
    // Metered.ca free TURN servers (community maintained)
    configuration.iceServers.push(
      {
        urls: 'turn:openrelay.metered.ca:80',
        username: 'openrelayproject',
        credential: 'openrelayproject',
      },
      {
        urls: 'turn:openrelay.metered.ca:443',
        username: 'openrelayproject',
        credential: 'openrelayproject',
      },
      {
        urls: 'turn:openrelay.metered.ca:443?transport=tcp',
        username: 'openrelayproject',
        credential: 'openrelayproject',
      }
    );
  }

  return configuration;
};

/**
 * Create RTCPeerConnection with enhanced error handling
 * @param {Object} options - Configuration options
 * @param {Function} onIceCandidate - Callback for ICE candidates
 * @param {Function} onTrack - Callback for remote tracks
 * @param {Function} onConnectionStateChange - Callback for connection state changes
 * @returns {RTCPeerConnection} Configured peer connection
 */
export const createPeerConnection = (
  {
    onIceCandidate = null,
    onTrack = null,
    onConnectionStateChange = null,
    onIceConnectionStateChange = null,
  } = {}
) => {
  const configuration = getIceServers();
  const peerConnection = new RTCPeerConnection(configuration);

  // Handle ICE candidates
  if (onIceCandidate) {
    peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        onIceCandidate(event.candidate);
      } else {
        // All ICE candidates have been gathered
        console.log('ICE candidate gathering complete');
      }
    };
  }

  // Handle remote tracks
  if (onTrack) {
    peerConnection.ontrack = (event) => {
      console.log('Received remote track:', event.track.kind);
      onTrack(event);
    };
  }

  // Handle connection state changes
  if (onConnectionStateChange) {
    peerConnection.onconnectionstatechange = () => {
      console.log('Connection state:', peerConnection.connectionState);
      onConnectionStateChange(peerConnection.connectionState);
    };
  }

  // Handle ICE connection state changes
  if (onIceConnectionStateChange) {
    peerConnection.oniceconnectionstatechange = () => {
      console.log('ICE connection state:', peerConnection.iceConnectionState);
      onIceConnectionStateChange(peerConnection.iceConnectionState);
    };
  }

  // Handle ICE gathering state changes
  peerConnection.onicegatheringstatechange = () => {
    console.log('ICE gathering state:', peerConnection.iceGatheringState);
  };

  // Handle negotiation needed
  peerConnection.onnegotiationneeded = () => {
    console.log('Negotiation needed');
  };

  return peerConnection;
};

/**
 * Get user media with error handling
 * @param {Object} constraints - Media constraints
 * @returns {Promise<MediaStream>} User media stream
 */
export const getUserMedia = async (constraints = { video: true, audio: true }) => {
  try {
    // Check if media devices are available
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('getUserMedia is not supported in this browser');
    }

    const stream = await navigator.mediaDevices.getUserMedia(constraints);
    return stream;
  } catch (error) {
    console.error('Error getting user media:', error);
    
    // Provide user-friendly error messages
    if (error.name === 'NotAllowedError') {
      throw new Error('Camera and microphone permissions were denied. Please allow access and try again.');
    } else if (error.name === 'NotFoundError') {
      throw new Error('No camera or microphone found. Please connect a device and try again.');
    } else if (error.name === 'NotReadableError') {
      throw new Error('Camera or microphone is already in use by another application.');
    } else if (error.name === 'OverconstrainedError') {
      throw new Error('Camera or microphone does not support the requested constraints.');
    } else {
      throw new Error(`Failed to access camera and microphone: ${error.message}`);
    }
  }
};

/**
 * Stop all tracks in a media stream
 * @param {MediaStream} stream - Media stream to stop
 */
export const stopStream = (stream) => {
  if (stream) {
    stream.getTracks().forEach((track) => {
      track.stop();
      console.log('Stopped track:', track.kind);
    });
  }
};

/**
 * Add local stream tracks to peer connection
 * @param {RTCPeerConnection} peerConnection - Peer connection
 * @param {MediaStream} stream - Local media stream
 */
export const addLocalTracks = (peerConnection, stream) => {
  if (!peerConnection || !stream) {
    console.error('Invalid peer connection or stream');
    return;
  }

  stream.getTracks().forEach((track) => {
    peerConnection.addTrack(track, stream);
    console.log('Added local track:', track.kind);
  });
};

/**
 * Create and set local description (offer or answer)
 * @param {RTCPeerConnection} peerConnection - Peer connection
 * @param {String} type - 'offer' or 'answer'
 * @returns {Promise<RTCSessionDescriptionInit>} Local description
 */
export const createLocalDescription = async (peerConnection, type = 'offer') => {
  try {
    let description;
    if (type === 'offer') {
      description = await peerConnection.createOffer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: true,
      });
    } else {
      description = await peerConnection.createAnswer();
    }

    await peerConnection.setLocalDescription(description);
    console.log(`Created ${type}:`, description.type);
    return description;
  } catch (error) {
    console.error(`Error creating ${type}:`, error);
    throw error;
  }
};

/**
 * Set remote description
 * @param {RTCPeerConnection} peerConnection - Peer connection
 * @param {RTCSessionDescriptionInit} description - Remote description
 */
export const setRemoteDescription = async (peerConnection, description) => {
  try {
    await peerConnection.setRemoteDescription(new RTCSessionDescription(description));
    console.log('Set remote description:', description.type);
  } catch (error) {
    console.error('Error setting remote description:', error);
    throw error;
  }
};

/**
 * Add ICE candidate to peer connection
 * @param {RTCPeerConnection} peerConnection - Peer connection
 * @param {RTCIceCandidateInit} candidate - ICE candidate
 */
export const addIceCandidate = async (peerConnection, candidate) => {
  try {
    if (candidate && peerConnection.remoteDescription) {
      await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
      console.log('Added ICE candidate');
    } else {
      console.warn('Cannot add ICE candidate: no remote description or invalid candidate');
    }
  } catch (error) {
    console.error('Error adding ICE candidate:', error);
    // Don't throw - ICE candidate errors are often non-fatal
  }
};

/**
 * Get connection statistics
 * @param {RTCPeerConnection} peerConnection - Peer connection
 * @returns {Promise<Object>} Connection statistics
 */
export const getConnectionStats = async (peerConnection) => {
  try {
    const stats = await peerConnection.getStats();
    const statsObj = {};

    stats.forEach((report) => {
      statsObj[report.id] = {
        type: report.type,
        timestamp: report.timestamp,
        ...Object.fromEntries(
          Object.entries(report).filter(([key]) => !['id', 'type', 'timestamp'].includes(key))
        ),
      };
    });

    return statsObj;
  } catch (error) {
    console.error('Error getting connection stats:', error);
    return null;
  }
};

/**
 * Check if WebRTC is supported
 * @returns {Boolean} True if WebRTC is supported
 */
export const isWebRTCSupported = () => {
  return (
    typeof RTCPeerConnection !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    navigator.mediaDevices &&
    typeof navigator.mediaDevices.getUserMedia === 'function'
  );
};

/**
 * Connection state helpers
 */
export const ConnectionState = {
  CONNECTING: 'connecting',
  CONNECTED: 'connected',
  DISCONNECTED: 'disconnected',
  FAILED: 'failed',
  CLOSED: 'closed',
};

export const IceConnectionState = {
  NEW: 'new',
  CHECKING: 'checking',
  CONNECTED: 'connected',
  COMPLETED: 'completed',
  FAILED: 'failed',
  DISCONNECTED: 'disconnected',
  CLOSED: 'closed',
};

