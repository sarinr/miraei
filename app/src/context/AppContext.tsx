import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import { authApi, deviceApi, mqttApi, profileApi } from '../services/api';
import type { Device, Profile } from '../types';

interface AppState {
  isAuthenticated: boolean;
  isMqttConnected: boolean;
  devices: Device[];
  profiles: Profile[];
  loading: boolean;
  toast: { message: string; type: 'success' | 'error' } | null;
}

interface AppContextType extends AppState {
  login: (userId: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  discoverDevices: () => Promise<void>;
  fetchDevices: () => Promise<void>;
  fetchProfiles: () => Promise<void>;
  connectMqtt: () => Promise<void>;
  disconnectMqtt: () => Promise<void>;
  sendCommand: (deviceId: string, command: Record<string, unknown>) => Promise<boolean>;
  createProfile: (data: { name: string; deviceId: string; steps: any[] }) => Promise<boolean>;
  updateProfile: (id: string, data: { name?: string; steps?: any[] }) => Promise<boolean>;
  deleteProfile: (id: string) => Promise<boolean>;
  startProfile: (id: string) => Promise<boolean>;
  stopProfile: (id: string) => Promise<boolean>;
  showToast: (message: string, type?: 'success' | 'error') => void;
  clearToast: () => void;
  refreshAll: () => Promise<void>;
}

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>({
    isAuthenticated: false,
    isMqttConnected: false,
    devices: [],
    profiles: [],
    loading: true,
    toast: null,
  });

  const profilePollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setState(s => ({ ...s, toast: { message, type } }));
  }, []);

  const clearToast = useCallback(() => {
    setState(s => ({ ...s, toast: null }));
  }, []);

  const checkStatus = useCallback(async () => {
    try {
      const [authResult, mqttResult] = await Promise.all([
        authApi.status(),
        mqttApi.status(),
      ]);
      setState(s => ({
        ...s,
        isAuthenticated: authResult.data?.isAuthenticated ?? false,
        isMqttConnected: mqttResult.data?.connected ?? false,
        loading: false,
      }));
    } catch {
      setState(s => ({ ...s, loading: false }));
    }
  }, []);

  const fetchDevices = useCallback(async () => {
    const result = await deviceApi.list();
    if (result.success && result.data) {
      setState(s => ({ ...s, devices: result.data as any }));
    }
  }, []);

  const fetchProfiles = useCallback(async () => {
    const result = await profileApi.list();
    if (result.success && result.data) {
      const profiles = result.data as Profile[];
      const enriched = await Promise.all(
        profiles.map(async (p) => {
          const detail = await profileApi.get(p.id);
          return detail.success && detail.data ? (detail.data as Profile) : p;
        })
      );
      setState(s => ({ ...s, profiles: enriched }));
    }
  }, []);

  const refreshAll = useCallback(async () => {
    await Promise.all([fetchDevices(), fetchProfiles()]);
  }, [fetchDevices, fetchProfiles]);

  const login = useCallback(async (userId: string, password: string) => {
    const result = await authApi.login(userId, password);
    if (result.success) {
      setState(s => ({ ...s, isAuthenticated: true }));
      showToast('Logged in successfully!');
      // Discover and fetch devices
      await deviceApi.discover();
      await fetchDevices();
      await fetchProfiles();
      return true;
    } else {
      showToast(result.error || 'Login failed', 'error');
      return false;
    }
  }, [showToast, fetchDevices, fetchProfiles]);

  const logout = useCallback(async () => {
    await authApi.logout();
    setState(s => ({
      ...s,
      isAuthenticated: false,
      isMqttConnected: false,
      devices: [],
      profiles: [],
    }));
    showToast('Logged out');
  }, [showToast]);

  const discoverDevices = useCallback(async () => {
    showToast('Discovering devices...');
    const result = await deviceApi.discover();
    if (result.success) {
      showToast(`Found ${(result.data as any)?.length ?? 0} device(s)`);
      await fetchDevices();
    } else {
      showToast(result.error || 'Discovery failed', 'error');
    }
  }, [showToast, fetchDevices]);

  const connectMqtt = useCallback(async () => {
    const result = await mqttApi.connect();
    if (result.success) {
      setState(s => ({ ...s, isMqttConnected: true }));
      showToast('Connected to MQTT');
    } else {
      showToast(result.error || 'MQTT connection failed', 'error');
    }
  }, [showToast]);

  const disconnectMqtt = useCallback(async () => {
    await mqttApi.disconnect();
    setState(s => ({ ...s, isMqttConnected: false }));
    showToast('Disconnected from MQTT');
  }, [showToast]);

  const sendCommand = useCallback(async (deviceId: string, command: Record<string, unknown>) => {
    if (!state.isMqttConnected) {
      showToast('Connect to MQTT first', 'error');
      return false;
    }
    const result = await deviceApi.control(deviceId, command);
    if (result.success) {
      showToast('Command sent!');
      setTimeout(fetchDevices, 1000);
      return true;
    } else {
      showToast(result.error || 'Command failed', 'error');
      return false;
    }
  }, [state.isMqttConnected, showToast, fetchDevices]);

  const createProfile = useCallback(async (data: { name: string; deviceId: string; steps: any[] }) => {
    const result = await profileApi.create(data);
    if (result.success) {
      showToast(`Profile "${data.name}" created!`);
      await fetchProfiles();
      return true;
    } else {
      showToast(result.error || 'Failed to create profile', 'error');
      return false;
    }
  }, [showToast, fetchProfiles]);

  const updateProfile = useCallback(async (id: string, data: { name?: string; steps?: any[] }) => {
    const result = await profileApi.update(id, data);
    if (result.success) {
      showToast('Profile updated!');
      await fetchProfiles();
      return true;
    } else {
      showToast(result.error || 'Failed to update profile', 'error');
      return false;
    }
  }, [showToast, fetchProfiles]);

  const deleteProfile = useCallback(async (id: string) => {
    const result = await profileApi.delete(id);
    if (result.success) {
      showToast('Profile deleted');
      await fetchProfiles();
      return true;
    } else {
      showToast(result.error || 'Failed to delete profile', 'error');
      return false;
    }
  }, [showToast, fetchProfiles]);

  const startProfile = useCallback(async (id: string) => {
    const result = await profileApi.start(id);
    if (result.success) {
      showToast('Profile started!');
      await fetchProfiles();
      return true;
    } else {
      showToast(result.error || 'Failed to start profile', 'error');
      return false;
    }
  }, [showToast, fetchProfiles]);

  const stopProfile = useCallback(async (id: string) => {
    const result = await profileApi.stop(id);
    if (result.success) {
      showToast('Profile stopped');
      await fetchProfiles();
      return true;
    } else {
      showToast(result.error || 'Failed to stop profile', 'error');
      return false;
    }
  }, [showToast, fetchProfiles]);

  // Initial status check
  useEffect(() => {
    checkStatus();
  }, [checkStatus]);

  // Fetch data when authenticated
  useEffect(() => {
    if (state.isAuthenticated) {
      fetchDevices();
      fetchProfiles();
    }
  }, [state.isAuthenticated, fetchDevices, fetchProfiles]);

  // Poll profiles when running
  useEffect(() => {
    const hasRunning = state.profiles.some(p => p.execution?.status === 'running');
    if (hasRunning) {
      profilePollRef.current = setInterval(fetchProfiles, 10000);
    } else if (profilePollRef.current) {
      clearInterval(profilePollRef.current);
      profilePollRef.current = null;
    }
    return () => {
      if (profilePollRef.current) clearInterval(profilePollRef.current);
    };
  }, [state.profiles, fetchProfiles]);

  return (
    <AppContext.Provider value={{
      ...state,
      login,
      logout,
      discoverDevices,
      fetchDevices,
      fetchProfiles,
      connectMqtt,
      disconnectMqtt,
      sendCommand,
      createProfile,
      updateProfile,
      deleteProfile,
      startProfile,
      stopProfile,
      showToast,
      clearToast,
      refreshAll,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
}
