/**
 * MirAIe API Constants
 * Ported from: https://github.com/chrissmartin/hass-panasonic-miraie
 */

// API Endpoints
export const AUTH_BASE_URL = "https://auth.miraie.in/simplifi/v1";
export const APP_BASE_URL = "https://app.miraie.in/simplifi/v1";

// MQTT Configuration
export const MQTT_BROKER = "mqtt.miraie.in";
export const MQTT_PORT = 8883;
export const MQTT_KEEPALIVE = 60;
export const MQTT_RECONNECT_INTERVAL = 5000;

// API Client ID (from MirAIe mobile app)
export const CLIENT_ID = "PBcMcfG19njNCL8AOgvRzIC8AjQa";

// Timeouts
export const API_TIMEOUT = 30000;
export const DEVICE_STATUS_POLL_INTERVAL = 300000; // 5 minutes

// HVAC Modes
export const HVAC_MODES = {
  AUTO: "auto",
  COOL: "cool",
  HEAT: "heat",
  DRY: "dry",
  FAN: "fan",
} as const;

// Fan Speeds
export const FAN_SPEEDS = {
  AUTO: "auto",
  LOW: "low",
  MEDIUM: "medium",
  HIGH: "high",
  QUIET: "quiet",
} as const;

// Swing Modes
export const SWING_MODES = {
  OFF: "off",
  VERTICAL: "vertical",
  HORIZONTAL: "horizontal",
  BOTH: "both",
} as const;

// Power States
export const POWER_STATES = {
  ON: "on",
  OFF: "off",
} as const;

// Temperature Range
export const TEMP_MIN = 16;
export const TEMP_MAX = 30;
export const TEMP_STEP = 0.5;

// Converti7 Values (energy saving levels)
export const CONVERTI7_VALUES = [0, 40, 55, 70, 80, 90, 100, 110] as const;

// MQTT Control Payload Base
export const MQTT_CONTROL_PAYLOAD_BASE = {
  ki: 1,
  cnt: "an",
  sid: "1",
};

// MQTT Command Keys
export const MQTT_COMMANDS = {
  POWER: "ps",
  MODE: "acmd",
  TEMPERATURE: "actmp",
  FAN_SPEED: "acfs",
  VERTICAL_SWING: "acvs",
  HORIZONTAL_SWING: "achs",
  NANOE: "acng",
  POWERFUL: "acpm",
  ECONOMY: "acem",
  CLEAN: "acec",
  CONVERTI7: "cnv",
  AC_DISPLAY: "acdc",
} as const;

// State Field Mappings
export const STATE_FIELDS = {
  ONLINE_STATUS: "onlineStatus",
  ROOM_TEMP: "rmtmp",
  TARGET_TEMP: "actmp",
  MODE: "acmd",
  FAN_SPEED: "acfs",
  VERTICAL_SWING: "acvs",
  HORIZONTAL_SWING: "achs",
  POWER: "ps",
  NANOE: "acng",
  POWERFUL: "acpm",
  ECONOMY: "acem",
  CLEAN: "acec",
  CONVERTI7: "cnv",
  AC_DISPLAY: "acdc",
  FILTER_DUST_LEVEL: "filterDustLevel",
  FILTER_CLEANING_REQUIRED: "filterCleaningRequired",
  ERRORS: "errors",
  WARNINGS: "warnings",
} as const;

// Type definitions
export type HvacMode = (typeof HVAC_MODES)[keyof typeof HVAC_MODES];
export type FanSpeed = (typeof FAN_SPEEDS)[keyof typeof FAN_SPEEDS];
export type SwingMode = (typeof SWING_MODES)[keyof typeof SWING_MODES];
export type PowerState = (typeof POWER_STATES)[keyof typeof POWER_STATES];
export type Converti7Value = (typeof CONVERTI7_VALUES)[number];
