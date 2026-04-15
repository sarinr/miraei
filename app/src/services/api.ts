// API base URL - update this to your API server address
// For local development on physical device, use your machine's LAN IP
// For iOS simulator, localhost works. For Android emulator, use 10.0.2.2
import { Platform } from 'react-native';

const getBaseUrl = () => {
  if (__DEV__) {
    // Android emulator uses 10.0.2.2 to reach host machine's localhost
    if (Platform.OS === 'android') {
      return 'http://10.0.2.2:3000';
    }
    // iOS simulator and web can use localhost
    return 'http://localhost:3000';
  }
  // Production: update this to your deployed API URL
  return 'http://localhost:3000';
};

const BASE_URL = getBaseUrl();

export const api = async <T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<{ success: boolean; data?: T; error?: string; message?: string }> => {
  try {
    const response = await fetch(`${BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });
    return await response.json();
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error',
    };
  }
};

// Auth API
export const authApi = {
  login: (userId: string, password: string) =>
    api('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ userId, password }),
    }),
  logout: () => api('/auth/logout', { method: 'POST' }),
  status: () => api<{ isAuthenticated: boolean; homeId: string | null }>('/auth/status'),
};

// Device API
export const deviceApi = {
  list: () => api('/devices'),
  discover: () => api('/devices/discover', { method: 'POST' }),
  status: (id: string) => api(`/devices/${id}/status`),
  control: (id: string, command: Record<string, unknown>) =>
    api(`/devices/${id}/control`, {
      method: 'POST',
      body: JSON.stringify(command),
    }),
};

// MQTT API
export const mqttApi = {
  connect: () => api('/mqtt/connect', { method: 'POST' }),
  disconnect: () => api('/mqtt/disconnect', { method: 'POST' }),
  status: () => api<{ connected: boolean }>('/mqtt/status'),
};

// Profile API
export const profileApi = {
  list: (deviceId?: string) =>
    api(`/profiles${deviceId ? `?deviceId=${deviceId}` : ''}`),
  get: (id: string) => api(`/profiles/${id}`),
  create: (data: { name: string; deviceId: string; steps: any[] }) =>
    api('/profiles', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: { name?: string; steps?: any[] }) =>
    api(`/profiles/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: string) => api(`/profiles/${id}`, { method: 'DELETE' }),
  start: (id: string) => api(`/profiles/${id}/start`, { method: 'POST' }),
  stop: (id: string) => api(`/profiles/${id}/stop`, { method: 'POST' }),
  status: (id: string) => api(`/profiles/${id}/status`),
  running: () => api('/profiles/running'),
};
