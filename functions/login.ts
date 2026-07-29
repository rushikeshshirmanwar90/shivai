import apiClient from '@/lib/axiosConfig';

interface ApiResponse<T = any> {
  success?: boolean;
  data?: T;
  message?: string;
  error?: string;
  token?: string;
  user?: any;
}

interface UserData {
  _id?: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  userType?: string;
  [key: string]: any;
}

interface FindUserResponse {
  isUser: {
    userType: string;
  };
}

export const getUser = async (email: string, userType: string): Promise<UserData | null> => {
  try {
    console.log('🌐 Fetching user data...');
    console.log('   Email:', email);
    console.log('   UserType:', userType);

    const endpoint =
      userType === 'clients'
        ? `/api/clients?email=${email}`
        : `/api/${userType}?email=${email}`;

    console.log('   URL:', endpoint);

    const res = await apiClient.get<ApiResponse<UserData>>(endpoint);

    console.log('📦 API Response Status:', res.status);

    if (res.status === 200) {
      const userData = res.data.data;
      console.log('✅ Extracted user data keys:', Object.keys(userData || {}));
      return userData || null;
    }
    return null;
  } catch (error) {
    console.error('❌ Failed to fetch user:', error);
    return null;
  }
};

export const confirmMail = async (email: string): Promise<{ verified: boolean; isUser: boolean; userType: string }> => {
  try {
    const res = await apiClient.post<FindUserResponse>(`/api/findUser`, { email });

    const data = res.data.isUser;

    if (res.status === 200) {
      return { verified: true, isUser: true, userType: data.userType };
    } else if (res.status === 201) {
      return { verified: false, isUser: true, userType: data.userType };
    } else {
      return { verified: false, isUser: false, userType: '' };
    }
  } catch (error: any) {
    console.error('❌ Failed to confirm mail:', error);
    if (error.response?.status === 404) {
      return { verified: false, isUser: false, userType: '' };
    }
    return { verified: false, isUser: false, userType: '' };
  }
};

export const sendOtp = async (email: string, OTP: number): Promise<boolean> => {
  try {
    console.log('📧 Sending OTP email to:', email);
    const res = await apiClient.post<ApiResponse>(`/api/otp`, { email, OTP });
    console.log('✅ OTP email sent, status:', res.status);
    return res.status === 200;
  } catch (error: any) {
    console.error('❌ Failed to send OTP email:', error);
    return false;
  }
};

export const addPassword = async (
  email: string,
  password: string,
  userType: string
): Promise<{ success: boolean; message?: string; error?: string; token?: string; user?: any }> => {
  try {
    console.log('🔐 ADD PASSWORD API CALL - Email:', email, 'UserType:', userType);

    const res = await apiClient.post<ApiResponse>(`/api/password`, { email, password, userType });

    console.log('✅ Password API Response Status:', res.status);

    if (res.status === 200) {
      return {
        success: true,
        message: res.data.message || 'Password set successfully',
        token: res.data.token,
        user: res.data.user,
      };
    } else {
      return { success: false, error: res.data.message || 'Failed to set password' };
    }
  } catch (error: any) {
    console.error('❌ Add Password Error:', error);
    if (error.response) {
      return {
        success: false,
        error: error.response.data.message || error.response.data.error || 'Failed to set password',
      };
    }
    return { success: false, error: 'Network error occurred' };
  }
};

export const login = async (
  email: string,
  password: string
): Promise<{ success: boolean; error?: string; token?: string; user?: any }> => {
  try {
    console.log('🌐 LOGIN API CALL - Email:', email);

    const res = await apiClient.post<ApiResponse>(`/api/login`, { email, password });

    console.log('📦 LOGIN API Response Status:', res.status);

    if (res.status === 200) {
      const responseData = res.data;
      const token = responseData.token || responseData.data?.token;
      const user = responseData.user || responseData.data?.user;

      console.log('✅ LOGIN SUCCESS - Token found:', !!token, 'User found:', !!user);

      return { success: true, token, user };
    } else {
      return { success: false, error: res.data.message || 'Login failed' };
    }
  } catch (error: any) {
    console.error('❌ LOGIN ERROR:', error.message);
    return {
      success: false,
      error: error.response?.data?.message || error.message || 'An error occurred',
    };
  }
};

export const findUserType = async (email: string): Promise<{ success: boolean; userType: string }> => {
  try {
    const res = await apiClient.post<FindUserResponse>(`/api/findUser`, { email });

    if (res.status === 200 || res.status === 201) {
      const data = res.data.isUser;
      return { success: true, userType: data.userType };
    } else {
      return { success: false, userType: '' };
    }
  } catch (error: any) {
    console.error('Failed to find user type:', error);
    if (error.response?.status === 404) {
      return { success: false, userType: '' };
    }
    return { success: false, userType: '' };
  }
};
