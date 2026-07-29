import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import apiClient from '@/lib/axiosConfig';
import { domain } from '@/lib/domain';

interface AuthContextType {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: any | null;
  clientId: string | null;
  checkAuthStatus: () => Promise<void>;
  logout: () => Promise<void>;
  forceRefresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<any | null>(null);
  const [clientId, setClientId] = useState<string | null>(null);

  const validateAuthenticationState = async (): Promise<boolean> => {
    try {
      const userDetails = await AsyncStorage.getItem('user');

      if (
        !userDetails ||
        userDetails.trim() === '' ||
        userDetails === 'null' ||
        userDetails === 'undefined' ||
        userDetails === '{}'
      ) {
        await AsyncStorage.multiRemove(['user', 'userType', 'token', 'refreshToken', 'loginTimestamp']);
        return false;
      }

      try {
        const data = JSON.parse(userDetails);

        if (
          !data ||
          typeof data !== 'object' ||
          Object.keys(data).length === 0 ||
          !data._id ||
          !data.email ||
          !data.email.includes('@')
        ) {
          console.log('❌ Corrupted user data structure, clearing...');
          await AsyncStorage.multiRemove(['user', 'userType', 'token', 'refreshToken', 'loginTimestamp']);
          return false;
        }

        // No time-based expiry: the session stays valid until the user
        // explicitly logs out. We only invalidate on missing/corrupted data.
        return true;
      } catch (parseError) {
        await AsyncStorage.multiRemove(['user', 'userType', 'token', 'refreshToken', 'loginTimestamp']);
        return false;
      }
    } catch (error) {
      await AsyncStorage.multiRemove(['user', 'userType', 'token', 'refreshToken', 'loginTimestamp']);
      return false;
    }
  };

  const clearCorruptedData = async () => {
    try {
      await AsyncStorage.multiRemove(['user', 'userType', 'token', 'refreshToken', 'loginTimestamp']);
    } catch (clearError) {
      console.error('❌ Error clearing corrupted data:', clearError);
    } finally {
      setIsAuthenticated(false);
      setUser(null);
      setClientId(null);
    }
  };

  const checkAuthStatus = async () => {
    try {
      console.log('🔍 Checking auth status...');

      const isValid = await validateAuthenticationState();
      if (!isValid) {
        setIsAuthenticated(false);
        setUser(null);
        setClientId(null);
        setIsLoading(false);
        return;
      }

      const userDetails = await AsyncStorage.getItem('user');

      if (userDetails && userDetails.trim() !== '' && userDetails !== 'null' && userDetails !== 'undefined') {
        try {
          const data = JSON.parse(userDetails);

          if (
            data &&
            typeof data === 'object' &&
            Object.keys(data).length > 0 &&
            data._id &&
            data.email &&
            data.email.includes('@')
          ) {
            let extractedClientId: string | null = null;

            if (data.clients?.length > 0) {
              extractedClientId =
                data.clients[0].clientId?.toString() ||
                data.clients[0]._id?.toString() ||
                null;
              console.log('🏢 clientId from clients[0]:', extractedClientId);
            } else if (data.clientId) {
              extractedClientId = data.clientId.toString();
              console.log('🏢 clientId from data.clientId:', extractedClientId);
            } else {
              extractedClientId = data._id?.toString() || null;
              console.log('⚠️ Falling back to own _id as clientId:', extractedClientId);
            }

            if (extractedClientId) {
              setIsAuthenticated(true);
              setUser(data);
              setClientId(extractedClientId);

              await AsyncStorage.setItem('userId', data._id?.toString() || '');
              await AsyncStorage.setItem('userRole', data.userType || 'admin');
              console.log('✅ Auth state updated - clientId:', extractedClientId);
            } else {
              console.warn('⚠️ No client ID found in stored user data');
              await clearCorruptedData();
            }
          } else {
            console.warn('⚠️ Invalid user data structure');
            await clearCorruptedData();
          }
        } catch (parseError) {
          console.error('❌ Error parsing user data:', parseError);
          await clearCorruptedData();
        }
      } else {
        setIsAuthenticated(false);
        setUser(null);
        setClientId(null);
      }
    } catch (error) {
      console.error('❌ Error checking auth status:', error);
      await clearCorruptedData();
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      console.log('🚪 Starting logout...');

      const keysToRemove = [
        'user', 'userType', 'admin', 'staff', 'client',
        'authToken', 'auth_token', 'sessionId', 'lastLoginTime', 'clientId',
        'isAuthenticated', 'loginTimestamp', 'token', 'refreshToken',
      ];

      await Promise.all(
        keysToRemove.map(key =>
          AsyncStorage.removeItem(key).catch(err =>
            console.warn(`⚠️ Failed to remove ${key}:`, err)
          )
        )
      );

      setIsAuthenticated(false);
      setUser(null);
      setClientId(null);

      await new Promise(resolve => setTimeout(resolve, 100));
      console.log('✅ Logout completed');
    } catch (error) {
      console.error('❌ Logout error:', error);
      setIsAuthenticated(false);
      setUser(null);
      setClientId(null);
    }
  };

  const fetchFreshUserData = async (userEmail: string, userType: string) => {
    try {
      const endpoint =
        userType === 'staff'
          ? `${domain}api/staff?email=${userEmail}`
          : `${domain}api/${userType}?email=${userEmail}`;

      const response = await apiClient.get(endpoint);
      if (response.status === 200) {
        return (response.data as any)?.data;
      }
      return null;
    } catch (error) {
      console.error('❌ Failed to fetch fresh user data:', error);
      return null;
    }
  };

  const forceRefresh = async () => {
    console.log('🔄 Force refresh triggered...');
    try {
      const userDetails = await AsyncStorage.getItem('user');
      if (!userDetails) return;

      const currentUser = JSON.parse(userDetails);
      if (!currentUser.email) return;

      const userType = currentUser.userType || 'clients';
      const freshUserData = await fetchFreshUserData(currentUser.email, userType);

      if (freshUserData) {
        const updatedUserData = { ...currentUser, ...freshUserData, userType };
        await AsyncStorage.setItem('user', JSON.stringify(updatedUserData));
        await checkAuthStatus();
        console.log('✅ Force refresh completed');
      } else {
        await checkAuthStatus();
      }
    } catch (error) {
      console.error('❌ Error during force refresh:', error);
      await checkAuthStatus();
    }
  };

  useEffect(() => {
    checkAuthStatus();
  }, []);

  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active') {
        checkAuthStatus();
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription.remove();
  }, []);

  const value: AuthContextType = {
    isAuthenticated,
    isLoading,
    user,
    clientId,
    checkAuthStatus,
    logout,
    forceRefresh,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
