import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { SOCKET_URL, getSocketAuthToken } from '../config/socket';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { isAuthenticated, user } = useAuth();
  const socketRef = useRef(null);
  const [isConnected, setIsConnected] = useState(false);
  const socketRetryCount = useRef(0);
  const lastSocketError = useRef(null);
  const listenersRef = useRef(new Map()); // Track registered listeners

  useEffect(() => {
    if (!isAuthenticated || !user) {
      // Clean up socket if user logs out
      if (socketRef.current) {
        socketRef.current.removeAllListeners();
        socketRef.current.disconnect();
        socketRef.current = null;
        setIsConnected(false);
      }
      return;
    }

    const setupSocket = async () => {
      // Don't create multiple socket instances
      if (socketRef.current?.connected) {
        return;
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

        socketRef.current = io(SOCKET_URL, {
          auth: { token },
          transports: ['websocket', 'polling'],
          reconnection: false, // Disable automatic reconnection
          timeout: 10000,
        });

        socketRef.current.on('connect', () => {
          console.log('Global socket connected');
          setIsConnected(true);
          socketRetryCount.current = 0;
          lastSocketError.current = null;

          // Join user's consultation room
          if (user?._id || user?.id) {
            socketRef.current.emit('join-consultation-room');
          }
        });

        socketRef.current.on('connect_error', (error) => {
          const errorMessage = error.message || String(error) || 'websocket error';
          const now = Date.now();

          // Normalize error messages
          const normalizedError = errorMessage.toLowerCase().includes('timeout')
            ? 'timeout'
            : errorMessage.toLowerCase().includes('websocket') || errorMessage.toLowerCase().includes('error')
            ? 'connection error'
            : errorMessage;

          // Suppress repeated errors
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
            timestamp: now,
          };

          socketRetryCount.current += 1;
          setIsConnected(false);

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

        socketRef.current.on('disconnect', (reason) => {
          setIsConnected(false);
          if (reason === 'io server disconnect') {
            console.log('Socket disconnected by server');
          }
        });
      } catch (error) {
        if (socketRetryCount.current === 0) {
          console.warn('Error setting up socket:', error.message);
        }
        socketRetryCount.current += 1;
        setIsConnected(false);
      }
    };

    setupSocket();

    return () => {
      // Cleanup on unmount
      if (socketRef.current) {
        socketRef.current.removeAllListeners();
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setIsConnected(false);
      listenersRef.current.clear();
    };
  }, [isAuthenticated, user]);

  // Function to register a listener
  const on = (event, callback) => {
    if (!socketRef.current) return () => {};

    socketRef.current.on(event, callback);
    const listenerId = `${event}-${Date.now()}-${Math.random()}`;
    listenersRef.current.set(listenerId, { event, callback });

    // Return cleanup function
    return () => {
      if (socketRef.current) {
        socketRef.current.off(event, callback);
      }
      listenersRef.current.delete(listenerId);
    };
  };

  // Function to emit an event
  const emit = (event, data) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit(event, data);
      return true;
    }
    return false;
  };

  const value = {
    socket: socketRef.current,
    isConnected,
    on,
    emit,
  };

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    // Return a no-op implementation if context is not available
    return {
      socket: null,
      isConnected: false,
      on: () => () => {},
      emit: () => false,
    };
  }
  return context;
};

