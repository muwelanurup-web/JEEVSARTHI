import React, { createContext, useState, useEffect, useContext } from 'react';
import * as SecureStore from 'expo-secure-store';
import { authAPI } from '../config/api';
import * as IdentityService from '../services/IdentityService';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const token = await SecureStore.getItemAsync('token');
      const userData = await SecureStore.getItemAsync('user');
      
      if (token && userData) {
        setUser(JSON.parse(userData));
        setIsAuthenticated(true);
      }
    } catch (error) {
      console.error('Error loading user:', error);
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    try {
      const response = await authAPI.login({ email, password });
      const { data } = response.data;
      
      if (data && data.token && data.user) {
        // Ensure token and user are strings before saving
        const tokenString = typeof data.token === 'string' ? data.token : String(data.token || '');
        const userString = typeof data.user === 'string' ? data.user : JSON.stringify(data.user || {});
        
        if (!tokenString || !userString) {
          throw new Error('Invalid token or user data');
        }
        
        await SecureStore.setItemAsync('token', tokenString);
        await SecureStore.setItemAsync('user', userString);
        
        setUser(data.user);
        setIsAuthenticated(true);
        
        return { success: true, user: data.user };
      } else {
        return {
          success: false,
          error: 'Invalid response from server',
        };
      }
    } catch (error) {
      console.error('Login error:', error);
      
      // Network error handling
      if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
        return {
          success: false,
          error: 'Connection timeout. Please check your internet connection and try again.',
        };
      }
      
      if (error.code === 'ECONNREFUSED' || error.message?.includes('Network Error')) {
        return {
          success: false,
          error: 'Cannot connect to server. Please ensure:\n1. Backend server is running\n2. Correct IP address in config\n3. Device and computer on same network',
        };
      }
      
      if (!error.response) {
        return {
          success: false,
          error: 'Network error. Please check your connection and backend server.',
        };
      }
      
      // Server error responses
      const errorMessage = error.response?.data?.message || 
                          error.response?.data?.error ||
                          error.message || 
                          'Login failed';
      
      return {
        success: false,
        error: errorMessage,
      };
    }
  };

  const googleAuth = async (googleData, role = null) => {
    try {
      const response = await authAPI.googleAuth({
        googleId: googleData.googleId,
        email: googleData.email,
        name: googleData.name,
        picture: googleData.picture,
        role: role, // null for login, role value for signup
      });
      
      const { data } = response.data;
      
      if (data && data.token && data.user) {
        // Ensure token and user are strings before saving
        const tokenString = typeof data.token === 'string' ? data.token : String(data.token || '');
        const userString = typeof data.user === 'string' ? data.user : JSON.stringify(data.user || {});
        
        if (!tokenString || !userString) {
          throw new Error('Invalid token or user data');
        }
        
        await SecureStore.setItemAsync('token', tokenString);
        await SecureStore.setItemAsync('user', userString);
        
        setUser(data.user);
        setIsAuthenticated(true);
        
        return { success: true, user: data.user };
      } else {
        return {
          success: false,
          error: 'Invalid response from server',
        };
      }
    } catch (error) {
      console.error('Google auth error:', error);
      
      // Network error handling
      if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
        return {
          success: false,
          error: 'Connection timeout. Please check your internet connection and try again.',
        };
      }
      
      if (error.code === 'ECONNREFUSED' || error.message?.includes('Network Error')) {
        return {
          success: false,
          error: 'Cannot connect to server. Please ensure:\n1. Backend server is running\n2. Correct IP address in config\n3. Device and computer on same network',
        };
      }
      
      if (!error.response) {
        return {
          success: false,
          error: 'Network error. Please check your connection and backend server.',
        };
      }
      
      // Server error responses
      const errorMessage = error.response?.data?.message || 
                          error.response?.data?.error ||
                          error.message || 
                          'Google authentication failed';
      
      return {
        success: false,
        error: errorMessage,
      };
    }
  };

  const register = async (data) => {
    try {
      const response = await authAPI.register(data);
      const { data: responseData } = response.data;
      
      if (responseData && responseData.token && responseData.user) {
        await SecureStore.setItemAsync('token', responseData.token);
        await SecureStore.setItemAsync('user', JSON.stringify(responseData.user));
        
        setUser(responseData.user);
        setIsAuthenticated(true);
        
        return { success: true };
      } else {
        return {
          success: false,
          error: 'Invalid response from server',
        };
      }
    } catch (error) {
      console.error('Registration error:', error);
      
      // Network error handling
      if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
        return {
          success: false,
          error: 'Connection timeout. Please check your internet connection and try again.',
        };
      }
      
      if (error.code === 'ECONNREFUSED' || error.message?.includes('Network Error')) {
        return {
          success: false,
          error: 'Cannot connect to server. Please ensure:\n1. Backend server is running\n2. Correct IP address in config\n3. Device and computer on same network',
        };
      }
      
      if (!error.response) {
        return {
          success: false,
          error: 'Network error. Please check your connection and backend server.',
        };
      }
      
      // Server error responses
      const errorMessage = error.response?.data?.message || 
                          error.response?.data?.error ||
                          error.message || 
                          'Registration failed';
      
      return {
        success: false,
        error: errorMessage,
      };
    }
  };

  const updateUserRole = async (role) => {
    try {
      console.log('🔄 updateUserRole called with role:', role);
      // Update user role in stored data
      const storedUser = await SecureStore.getItemAsync('user');
      const currentUser = user || (storedUser ? JSON.parse(storedUser) : null);
      
      if (currentUser) {
        const updatedUser = { ...currentUser, role: role.toLowerCase().trim() };
        console.log('🔄 Updated user object:', updatedUser);
        // Ensure user is a string before saving
        const updatedUserString = typeof updatedUser === 'string' ? updatedUser : JSON.stringify(updatedUser || {});
        await SecureStore.setItemAsync('user', updatedUserString);
        setUser(updatedUser);
        console.log('✅ User role updated successfully:', role);
        return { success: true };
      }
      console.error('❌ User not found in updateUserRole');
      return { success: false, error: 'User not found' };
    } catch (error) {
      console.error('❌ Error updating user role:', error);
      return { success: false, error: error.message };
    }
  };

  const phoneLogin = async ({ phoneNumber, firebaseToken, token, user }) => {
    try {
      // If token and user are provided directly (from backend verification), use them
      if (token && user) {
        await SecureStore.setItemAsync('token', token);
        await SecureStore.setItemAsync('user', JSON.stringify(user));
        
        setUser(user);
        setIsAuthenticated(true);
        
        return { success: true, user: user };
      }

      // Otherwise, call backend API (for Firebase token-based login)
      const response = await authAPI.phoneLogin({
        phoneNumber,
        firebaseToken,
      });
      
      const { data } = response.data;
      
      if (data && data.token && data.user) {
        // Ensure token and user are strings before saving
        const tokenString = typeof data.token === 'string' ? data.token : String(data.token || '');
        const userString = typeof data.user === 'string' ? data.user : JSON.stringify(data.user || {});
        
        if (!tokenString || !userString) {
          throw new Error('Invalid token or user data');
        }
        
        await SecureStore.setItemAsync('token', tokenString);
        await SecureStore.setItemAsync('user', userString);
        
        setUser(data.user);
        setIsAuthenticated(true);
        
        return { success: true, user: data.user };
      } else {
        return {
          success: false,
          error: 'Invalid response from server',
        };
      }
    } catch (error) {
      console.error('Phone login error:', error);
      
      // Network error handling
      if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
        return {
          success: false,
          error: 'Connection timeout. Please check your internet connection and try again.',
        };
      }
      
      if (error.code === 'ECONNREFUSED' || error.message?.includes('Network Error')) {
        return {
          success: false,
          error: 'Cannot connect to server. Please ensure:\n1. Backend server is running\n2. Correct IP address in config\n3. Device and computer on same network',
        };
      }
      
      if (!error.response) {
        return {
          success: false,
          error: 'Network error. Please check your connection and backend server.',
        };
      }
      
      // Server error responses
      const errorMessage = error.response?.data?.message || 
                          error.response?.data?.error ||
                          error.message || 
                          'Phone authentication failed';
      
      return {
        success: false,
        error: errorMessage,
      };
    }
  };

  const logout = async () => {
    try {
      // Clear regular auth data (token and user session)
      await SecureStore.deleteItemAsync('token');
      await SecureStore.deleteItemAsync('user');
      
      // IMPORTANT: Do NOT clear DID identity (private key and DID)
      // The private key should remain on device for future logins
      // Only clear the session (token and user data)
      // If user wants to completely remove identity, they can do it from settings
      
      setUser(null);
      setIsAuthenticated(false);
    } catch (error) {
      console.error('Error logging out:', error);
    }
  };

  const didLogin = async ({ token, user }) => {
    try {
      // Validate that token and user are provided
      if (!token || !user) {
        console.error('❌ didLogin: Missing token or user', { token: !!token, user: !!user });
        throw new Error('Invalid token or user data');
      }
      
      // Ensure token and user are strings before saving
      const tokenString = typeof token === 'string' ? token : String(token);
      const userString = typeof user === 'string' ? user : JSON.stringify(user);
      
      // Additional validation: token and userString should not be empty
      if (!tokenString || tokenString.trim() === '' || !userString || userString.trim() === '') {
        console.error('❌ didLogin: Empty token or user string', { 
          tokenLength: tokenString?.length, 
          userLength: userString?.length 
        });
        throw new Error('Invalid token or user data');
      }
      
      await SecureStore.setItemAsync('token', tokenString);
      await SecureStore.setItemAsync('user', userString);
      
      setUser(user);
      setIsAuthenticated(true);
      
      return { success: true, user };
    } catch (error) {
      console.error('DID login error:', error);
      return {
        success: false,
        error: error.message || 'Login failed',
      };
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated,
        login,
        register,
        logout,
        updateUserRole,
        googleAuth,
        phoneLogin,
        didLogin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

