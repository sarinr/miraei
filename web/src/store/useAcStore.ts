import { create } from 'zustand';

// Types
export interface DeviceState {
  online: boolean;
  power: 'on' | 'off';
  mode: 'auto' | 'cool' | 'heat' | 'dry' | 'fan';
  targetTemperature: number;
  currentTemperature: number | null;
  fanSpeed: 'auto' | 'low' | 'medium' | 'high' | 'quiet';
  verticalSwing: string;
  horizontalSwing: string;
  nanoe: boolean;
  powerful: boolean;
  economy: boolean;
  clean: boolean;
  converti7: number;
  acDisplay: boolean;
}

export interface Device {
  id: string;
  name: string;
  type: string;
  model?: string;
  online: boolean;
  state: DeviceState;
}

export interface ProfileStep {
  id: string | number;
  stepNumber?: number;
  power: boolean;
  powerOff?: boolean;
  temp: number;
  temperature?: number;
  mode: string;
  cap: string;
  converti7?: number;
  fan: string;
  fanSpeed?: string;
  nanoe?: boolean;
  powerful?: boolean;
  economy?: boolean;
  clean?: boolean;
  acDisplay?: boolean;
  duration: number;
  durationMinutes?: number;
}

export interface ProfileExecution {
  profileId: string;
  deviceId: string;
  currentStepIndex: number;
  startedAt: string;
  stepStartedAt: string;
  status: 'running' | 'paused' | 'completed' | 'stopped';
}

export interface Profile {
  id: string;
  name: string;
  active: boolean;
  deviceId?: string;
  steps: ProfileStep[];
  createdAt?: string;
  updatedAt?: string;
  execution?: ProfileExecution | null;
}

interface AcStore {
  // App State
  isAuthenticated: boolean;
  isLoadingAuth: boolean;
  isMqttConnected: boolean;
  devices: Device[];
  profiles: Profile[];
  loading: boolean;
  error: string | null;
  theme: 'light' | 'dark';
  
  // API Helpers
  checkAuthStatus: () => Promise<void>;
  login: (userId: string, pass: string) => Promise<boolean>;
  logout: () => Promise<void>;
  connectMqtt: () => Promise<void>;
  disconnectMqtt: () => Promise<void>;
  fetchDevices: () => Promise<void>;
  discoverDevices: () => Promise<void>;
  fetchProfiles: () => Promise<void>;
  sendCommand: (deviceId: string, command: Record<string, unknown>) => Promise<void>;
  
  // Profile Helpers (server: api/data/profiles.json via REST)
  createProfile: (name: string, deviceId: string) => Promise<string | null>;
  updateProfile: (
    id: string,
    updates: Partial<Profile>,
    options?: { localOnly?: boolean }
  ) => Promise<void>;
  deleteProfile: (id: string) => Promise<void>;
  startProfile: (id: string) => Promise<void>;
  stopProfile: (id: string) => Promise<void>;

  toggleTheme: () => void;
  clearError: () => void;
}

/** API profile shape (miraei api/src/services/profiles.ts) */
interface ApiProfileStep {
  stepNumber: number;
  powerOff: boolean;
  durationMinutes: number;
  temperature?: number;
  mode?: string;
  fanSpeed?: string;
  converti7?: number;
  nanoe?: boolean;
  powerful?: boolean;
  economy?: boolean;
  clean?: boolean;
  acDisplay?: boolean;
}

interface ApiProfile {
  id: string;
  name: string;
  deviceId: string;
  steps: ApiProfileStep[];
  createdAt?: string;
  updatedAt?: string;
  execution?: unknown;
}

/** Row from GET /profiles/running */
interface ApiRunningRow extends ProfileExecution {
  profile?: unknown;
}

function capToConverti7(cap: string): number {
  if (cap === '40') return 40;
  if (cap === '70') return 70;
  if (cap === 'fc') return 100;
  if (cap === 'hc') return 110;
  return 0;
}

function converti7ToCap(cnv?: number): string {
  if (cnv === 40) return '40';
  if (cnv === 70) return '70';
  if (cnv === 100) return 'fc';
  if (cnv === 110) return 'hc';
  return 'off';
}

function fanUiToApi(fan: string): string {
  return fan === 'med' ? 'medium' : fan;
}

function fanApiToUi(fs?: string): string {
  if (!fs) return 'auto';
  return fs === 'medium' ? 'med' : fs;
}

function profileStepsToApi(steps: ProfileStep[]): ApiProfileStep[] {
  return steps.map((s, i) => ({
    stepNumber: i + 1,
    powerOff: !s.power,
    durationMinutes: s.duration,
    ...(s.power
      ? {
          temperature: s.temp,
          mode: s.mode,
          fanSpeed: fanUiToApi(s.fan),
          converti7: capToConverti7(s.cap),
          ...(s.nanoe !== undefined ? { nanoe: s.nanoe } : {}),
          ...(s.powerful !== undefined ? { powerful: s.powerful } : {}),
          ...(s.economy !== undefined ? { economy: s.economy } : {}),
          ...(s.clean !== undefined ? { clean: s.clean } : {}),
          ...(s.acDisplay !== undefined ? { acDisplay: s.acDisplay } : {}),
        }
      : {}),
  }));
}

function normalizeProfileFromApi(raw: ApiProfile): Profile {
  const { execution: _e, ...rest } = raw;
  return {
    id: rest.id,
    name: rest.name,
    deviceId: rest.deviceId,
    active: false,
    createdAt: rest.createdAt,
    updatedAt: rest.updatedAt,
    steps: rest.steps.map((s, i) => ({
      id: `${rest.id}_step_${i}`,
      duration: s.durationMinutes,
      power: !s.powerOff,
      temp: s.temperature ?? 24,
      mode: s.mode ?? 'cool',
      fan: fanApiToUi(s.fanSpeed),
      cap: converti7ToCap(s.converti7),
      ...(s.nanoe !== undefined ? { nanoe: s.nanoe } : {}),
      ...(s.powerful !== undefined ? { powerful: s.powerful } : {}),
      ...(s.economy !== undefined ? { economy: s.economy } : {}),
      ...(s.clean !== undefined ? { clean: s.clean } : {}),
      ...(s.acDisplay !== undefined ? { acDisplay: s.acDisplay } : {}),
    })),
  };
}

const api = async (endpoint: string, options: RequestInit = {}) => {
  const response = await fetch(`/api${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
  return response.json();
};

export const useAcStore = create<AcStore>((set, get) => ({
  isAuthenticated: false,
  isLoadingAuth: true,
  isMqttConnected: false,
  devices: [],
  profiles: [],
  loading: false,
  error: null,
  theme: (localStorage.getItem('theme') as 'light' | 'dark') || 
         (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'),

  toggleTheme: () => {
    set((state) => {
      const newTheme = state.theme === 'light' ? 'dark' : 'light';
      localStorage.setItem('theme', newTheme);
      if (newTheme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      return { theme: newTheme };
    });
  },

  clearError: () => set({ error: null }),

  checkAuthStatus: async () => {
    try {
      const [authResult, mqttResult] = await Promise.all([
        api('/auth/status'),
        api('/mqtt/status'),
      ]);
      set({ 
        isAuthenticated: authResult.data?.isAuthenticated ?? false,
        isMqttConnected: mqttResult.data?.connected ?? false
      });
      
      // Auto-fetch if authenticated
      if (authResult.data?.isAuthenticated) {
        get().fetchDevices();
        get().fetchProfiles();
        if (!mqttResult.data?.connected) {
          get().connectMqtt(); // Auto-connect MQTT on load
        }
      }
    } catch (err) {
      console.error('Failed to check status', err);
    } finally {
      set({ isLoadingAuth: false });
    }
  },

  login: async (userId: string, pass: string) => {
    set({ loading: true, error: null });
    try {
      const result = await api('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ userId, password: pass }),
      });
      if (result.success) {
        set({ isAuthenticated: true });
        // Connect, run AC discovery scan, then profiles (discover refreshes devices)
        get().connectMqtt();
        void get().discoverDevices();
        get().fetchProfiles();
        return true;
      } else {
        set({ error: result.error || 'Login failed' });
        return false;
      }
    } catch (err) {
      set({ error: 'Network error during login' });
      return false;
    } finally {
      set({ loading: false });
    }
  },

  logout: async () => {
    try {
      await api('/auth/logout', { method: 'POST' });
    } finally {
      set({ 
        isAuthenticated: false, 
        isMqttConnected: false, 
        devices: [], 
        profiles: [] 
      });
    }
  },

  connectMqtt: async () => {
    try {
      const result = await api('/mqtt/connect', { method: 'POST' });
      if (result.success) {
        set({ isMqttConnected: true });
      } else {
        set({ error: result.error || 'Failed to connect MQTT' });
      }
    } catch (err) {
      set({ error: 'Network error connecting MQTT' });
    }
  },

  disconnectMqtt: async () => {
    try {
      const result = await api('/mqtt/disconnect', { method: 'POST' });
      if (result.success) {
        set({ isMqttConnected: false });
      }
    } catch (err) {
      console.error('Failed to disconnect MQTT', err);
    }
  },

  fetchDevices: async () => {
    set({ loading: true });
    try {
      const result = await api('/devices');
      if (result.success) {
        set({ devices: result.data });
      } else {
        set({ error: result.error || 'Failed to load devices' });
      }
    } catch (err) {
      set({ error: 'Network error loading devices' });
    } finally {
      set({ loading: false });
    }
  },

  discoverDevices: async () => {
    set({ loading: true, error: null });
    try {
      const result = await api('/devices/discover', { method: 'POST' });
      if (result.success) {
        await get().fetchDevices();
      } else {
        set({ error: result.error || 'Discovery failed' });
      }
    } catch (err) {
      set({ error: 'Network error during device discovery' });
    } finally {
      set({ loading: false });
    }
  },

  fetchProfiles: async () => {
    try {
      const result = await api('/profiles');
      if (result.success && Array.isArray(result.data)) {
        const enriched = await Promise.all(
          result.data.map(async (p: ApiProfile) => {
            const detail = await api(`/profiles/${encodeURIComponent(p.id)}`);
            return detail.success ? (detail.data as ApiProfile) : p;
          })
        );
        const normalized = enriched.map((p) => normalizeProfileFromApi(p));

        const runningRes = await api('/profiles/running');
        const runningById = new Map<string, ProfileExecution>();
        if (runningRes.success && Array.isArray(runningRes.data)) {
          for (const row of runningRes.data as ApiRunningRow[]) {
            const { profile: _prof, ...exec } = row;
            if (exec.status === 'running') {
              runningById.set(exec.profileId, exec as ProfileExecution);
            }
          }
        }

        set({
          profiles: normalized.map((p) => {
            const ex = runningById.get(p.id);
            return {
              ...p,
              active: !!ex,
              execution: ex ?? null,
            };
          }),
        });
      }
    } catch (err) {
      console.error('Failed to load profiles', err);
    }
  },

  sendCommand: async (deviceId: string, command: Record<string, unknown>) => {
    const optimistic: Record<string, unknown> = { ...command };
    if (optimistic.temperature !== undefined) {
      optimistic.targetTemperature = optimistic.temperature;
      delete optimistic.temperature;
    }
    set((state) => ({
      devices: state.devices.map(d =>
        d.id === deviceId ? { ...d, state: { ...d.state, ...optimistic } } : d
      ),
    }));

    try {
      const result = await api(`/devices/${deviceId}/control`, {
        method: 'POST',
        body: JSON.stringify(command),
      });
      if (!result.success) {
        // Revert on failure by re-fetching
        set({ error: result.error || 'Command failed' });
        get().fetchDevices();
      }
    } catch (err) {
      set({ error: 'Network error sending command' });
      get().fetchDevices(); // Revert
    }
  },

  createProfile: async (name: string, deviceId: string) => {
    if (!deviceId) {
      set({ error: 'No device for this profile. Open your AC from the home screen, then tap Manage Profiles.' });
      return null;
    }
    set({ error: null });
    try {
      const result = await api('/profiles', {
        method: 'POST',
        body: JSON.stringify({ name, deviceId, steps: [] }),
      });
      if (result.success && result.data) {
        const profile = normalizeProfileFromApi(result.data as ApiProfile);
        set((state) => ({ profiles: [...state.profiles, profile] }));
        return profile.id;
      }
      set({ error: result.error || 'Failed to create profile' });
      return null;
    } catch {
      set({ error: 'Network error creating profile' });
      return null;
    }
  },

  updateProfile: async (id, updates, options) => {
    set((state) => ({
      profiles: state.profiles.map((p) => (p.id === id ? { ...p, ...updates } : p)),
    }));
    if (options?.localOnly) return;
    const merged = get().profiles.find((p) => p.id === id);
    if (!merged) return;
    try {
      const result = await api(`/profiles/${encodeURIComponent(id)}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: merged.name,
          steps: profileStepsToApi(merged.steps),
        }),
      });
      if (!result.success) {
        set({ error: result.error || 'Failed to update profile' });
        await get().fetchProfiles();
      }
    } catch {
      set({ error: 'Network error updating profile' });
      await get().fetchProfiles();
    }
  },

  deleteProfile: async (id: string) => {
    set({ error: null });
    try {
      const result = await api(`/profiles/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (result.success) {
        set((state) => ({ profiles: state.profiles.filter((p) => p.id !== id) }));
      } else {
        set({ error: result.error || 'Failed to delete profile' });
      }
    } catch {
      set({ error: 'Network error deleting profile' });
    }
  },

  startProfile: async (id: string) => {
    set({ error: null });
    try {
      const result = await api(`/profiles/${encodeURIComponent(id)}/start`, {
        method: 'POST',
      });
      if (result.success && result.data) {
        set((state) => ({
          profiles: state.profiles.map((p) =>
            p.id === id
              ? { ...p, active: true, execution: result.data as ProfileExecution }
              : p
          ),
        }));
      } else {
        set({ error: result.error || 'Failed to start profile' });
      }
    } catch {
      set({ error: 'Network error starting profile' });
    }
  },

  stopProfile: async (id: string) => {
    set({ error: null });
    try {
      const result = await api(`/profiles/${encodeURIComponent(id)}/stop`, {
        method: 'POST',
      });
      if (result.success) {
        set((state) => ({
          profiles: state.profiles.map((p) =>
            p.id === id ? { ...p, active: false, execution: null } : p
          ),
        }));
      } else {
        set({ error: result.error || 'Failed to stop profile' });
      }
    } catch {
      set({ error: 'Network error stopping profile' });
    }
  },
}));
