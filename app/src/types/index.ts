// Types matching the API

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
  stepNumber: number;
  powerOff: boolean;
  temperature?: number;
  mode?: string;
  converti7?: number;
  fanSpeed?: string;
  durationMinutes: number;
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
  deviceId: string;
  steps: ProfileStep[];
  createdAt: string;
  updatedAt: string;
  execution?: ProfileExecution | null;
}

export interface ControlCommand {
  power?: 'on' | 'off';
  mode?: string;
  temperature?: number;
  fanSpeed?: string;
  verticalSwing?: string;
  horizontalSwing?: string;
  nanoe?: boolean;
  powerful?: boolean;
  economy?: boolean;
  clean?: boolean;
  converti7?: number;
  acDisplay?: boolean;
}
