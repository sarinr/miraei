/**
 * MirAIe Type Definitions
 */

import type {
  HvacMode,
  FanSpeed,
  SwingMode,
  PowerState,
  Converti7Value,
} from "./constants";

// Authentication
export interface LoginCredentials {
  email?: string;
  mobile?: string;
  password: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken?: string;
  expiresIn?: number;
  userId?: string;
}

export interface AuthState {
  accessToken: string | null;
  homeId: string | null;
  userId: string | null;
  isAuthenticated: boolean;
}

// Device Hierarchy
export interface MirAIeHome {
  homeId: string;
  homeName: string;
  spaces: MirAIeSpace[];
}

export interface MirAIeSpace {
  spaceId: string;
  spaceName: string;
  devices: MirAIeDevice[];
}

export interface MirAIeDevice {
  deviceId: string;
  deviceName: string;
  deviceType: string;
  topic: string[];
  model?: string;
  firmwareVersion?: string;
  state: DeviceState;
}

// Device State
export interface DeviceState {
  online: boolean;
  power: PowerState;
  mode: HvacMode;
  targetTemperature: number;
  currentTemperature: number | null;
  fanSpeed: FanSpeed;
  verticalSwing: SwingMode;
  horizontalSwing: SwingMode;
  nanoe: boolean;
  powerful: boolean;
  economy: boolean;
  clean: boolean;
  converti7: Converti7Value;
  acDisplay: boolean;
  filterDustLevel?: number;
  filterCleaningRequired?: boolean;
  errors?: string[];
  warnings?: string[];
  lastUpdated: Date;
}

// Control Commands
export interface ControlCommand {
  power?: PowerState;
  mode?: HvacMode;
  temperature?: number;
  fanSpeed?: FanSpeed;
  verticalSwing?: SwingMode;
  horizontalSwing?: SwingMode;
  nanoe?: boolean;
  powerful?: boolean;
  economy?: boolean;
  clean?: boolean;
  converti7?: Converti7Value;
  acDisplay?: boolean;
}

// MQTT Messages
export interface MqttStateMessage {
  onlineStatus?: string | boolean | number;
  rmtmp?: string | number;
  actmp?: string | number;
  acmd?: string;
  acfs?: string;
  acvs?: string;
  achs?: string;
  ps?: string;
  acng?: string;
  acpm?: string;
  acem?: string;
  acec?: string;
  acdc?: string;
  cnv?: number;
  filterDustLevel?: number;
  filterCleaningRequired?: boolean;
  errors?: string[];
  warnings?: string[];
  [key: string]: unknown;
}

export interface MqttControlPayload {
  ki: number;
  cnt: string;
  sid: string;
  ps?: string;
  acmd?: string;
  actmp?: string;
  acfs?: string;
  acvs?: string;
  achs?: string;
  acng?: string;
  acpm?: string;
  acem?: string;
  acec?: string;
  acdc?: string;
  cnv?: number;
}

// API Responses
export interface HomeResponse {
  homeId: string;
  homeName: string;
  spaces: SpaceResponse[];
}

export interface SpaceResponse {
  spaceId: string;
  spaceName: string;
  devices: DeviceResponse[];
}

export interface DeviceResponse {
  deviceId: string;
  deviceName: string;
  deviceType: string;
  topic: string[];
  model?: string;
  firmwareVersion?: string;
}

export interface DeviceStatusResponse {
  onlineStatus?: string | boolean | number;
  ps?: string;
  acmd?: string;
  actmp?: string | number;
  rmtmp?: string | number;
  acfs?: string;
  acvs?: string;
  achs?: string;
  acng?: string;
  acpm?: string;
  acem?: string;
  acec?: string;
  acdc?: string;
  cnv?: number;
  filterDustLevel?: number;
  filterCleaningRequired?: boolean;
  errors?: string[];
  warnings?: string[];
  [key: string]: unknown;
}

// Event Types
export type DeviceStateCallback = (
  deviceId: string,
  state: Partial<DeviceState>
) => void;
export type ConnectionCallback = (connected: boolean) => void;
export type ErrorCallback = (error: Error) => void;
