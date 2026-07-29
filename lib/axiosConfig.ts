import axios from 'axios';
import { API_BASE_URL } from '@/lib/domain';

const BEARER_TOKEN = 'eyJhbGciOiJIUIsInRbaDas2344rr308ohagn0wer4XVCJ9.';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${BEARER_TOKEN}`,
  },
});

apiClient.interceptors.request.use(
  (config: any) => {
    if (config.url && config.url.includes('undefined')) {
      console.error('❌ API call contains undefined parameter');
      console.error('   URL:', config.url);
      return Promise.reject(new Error(`API call blocked: URL contains undefined parameter (${config.url})`));
    }

    if (!config.headers) config.headers = {};
    config.headers.Authorization = `Bearer ${BEARER_TOKEN}`;
    config.headers['X-App-Version'] = '1.0.0';
    config.headers['X-Platform'] = 'mobile';

    console.log(`🔐 API Request: ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  },
  (error: any) => {
    console.error('❌ Request interceptor error:', error);
    return Promise.reject(error);
  }
);

apiClient.interceptors.response.use(
  (response: any) => {
    console.log(`✅ API Response: ${response.status} ${response.config.url}`);
    return response;
  },
  (error: any) => {
    const status = error.response?.status;
    const url = error.config?.url;

    if (status === 404) {
      console.log(`📝 API Not Found (404): ${url}`, error.response?.data?.message || 'Resource not found');
    } else if (status === 401) {
      console.error('🚫 Unauthorized access - Bearer token may be invalid');
      console.error(`❌ API Error: ${status} ${url}`, error.response?.data);
    } else if (status >= 500) {
      console.error(`🔥 Server Error (${status}): ${url}`, error.response?.data);
    } else {
      console.warn(`⚠️ API Error: ${status} ${url}`, error.response?.data);
    }

    return Promise.reject(error);
  }
);

export const getAuthHeaders = () => ({
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${BEARER_TOKEN}`,
  'X-App-Version': '1.0.0',
  'X-Platform': 'mobile',
});

export default apiClient;
