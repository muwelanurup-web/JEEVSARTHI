import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';

// Complete the auth session for better UX
WebBrowser.maybeCompleteAuthSession();

// Your Web Client ID (Expo Go uses ONLY Web Client ID)
const GOOGLE_CLIENT_ID = 
  '748159108658-2ivt56v734tf1lgclltkqh672mu5dcea.apps.googleusercontent.com';

/**
 * Decode JWT token
 */
const decodeJWT = (token) => {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    const base64Url = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    let base64 = base64Url;

    while (base64.length % 4) base64 += '=';

    const decoded = Buffer.from(base64, 'base64').toString('binary');

    const jsonPayload = decodeURIComponent(
      decoded
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );

    return JSON.parse(jsonPayload);
  } catch (error) {
    console.error('Error decoding JWT:', error);
    return null;
  }
};

/**
 * Initiate Google OAuth login
 */
export const signInWithGoogle = async () => {
  try {
    // Redirect URI (Expo)
    const redirectUri = AuthSession.makeRedirectUri({
      useProxy: true,
      scheme: 'jeevsarthi',
    });

    // Create auth request
    const request = new AuthSession.AuthRequest({
      clientId: GOOGLE_CLIENT_ID, // <-- Always web client
      scopes: ['openid', 'profile', 'email'],
      responseType: AuthSession.ResponseType.IdToken,
      redirectUri,
      usePKCE: false,
    });

    // Google OAuth discovery document
    const discovery = {
      authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
      tokenEndpoint: 'https://oauth2.googleapis.com/token',
      revocationEndpoint: 'https://oauth2.googleapis.com/revoke',
    };

    // Start OAuth flow
    const result = await request.promptAsync(discovery, {
      useProxy: true, // REQUIRED FOR EXPO GO
      showInRecents: true,
    });

    if (result.type === 'success') {
      const { id_token } = result.params;

      if (!id_token) {
        return { success: false, error: 'No ID token received from Google' };
      }

      const payload = decodeJWT(id_token);

      return {
        success: true,
        data: {
          googleId: payload.sub,
          email: payload.email,
          name: payload.name,
          picture: payload.picture,
        },
        idToken: id_token,
      };
    }

    if (result.type === 'cancel') {
      return { success: false, error: 'Google sign-in was cancelled' };
    }

    return { success: false, error: 'Google sign-in failed' };
  } catch (error) {
    console.error('Google Auth Error:', error);
    return { success: false, error: error.message };
  }
};
