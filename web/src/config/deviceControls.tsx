import type { LucideIcon } from 'lucide-react';
import {
  Snowflake,
  Sun,
  Droplet,
  Fan,
  RefreshCw,
  Volume1,
  SignalLow,
  SignalMedium,
  SignalHigh,
  Ban,
  BatteryMedium,
  BatteryFull,
  Zap,
  Flame,
} from 'lucide-react';

export const TEMP_MIN = 16;
export const TEMP_MAX = 30;

export type ModeId = 'cool' | 'heat' | 'dry' | 'fan' | 'auto';
export type FanId = 'quiet' | 'low' | 'medium' | 'high' | 'auto';
export type CapacityId = 'off' | '40' | '70' | 'fc' | 'hc';

export const MODE_OPTIONS: { id: ModeId; name: string; Icon: LucideIcon }[] = [
  { id: 'cool', name: 'Cool', Icon: Snowflake },
  { id: 'heat', name: 'Heat', Icon: Sun },
  { id: 'dry', name: 'Dry', Icon: Droplet },
  { id: 'fan', name: 'Fan', Icon: Fan },
  { id: 'auto', name: 'Auto', Icon: RefreshCw },
];

export const FAN_OPTIONS: { id: FanId; name: string; Icon: LucideIcon }[] = [
  { id: 'quiet', name: 'Quiet', Icon: Volume1 },
  { id: 'low', name: 'Low', Icon: SignalLow },
  { id: 'medium', name: 'Med', Icon: SignalMedium },
  { id: 'high', name: 'High', Icon: SignalHigh },
  { id: 'auto', name: 'Auto', Icon: RefreshCw },
];

export const CAPACITY_OPTIONS: { id: CapacityId; name: string; Icon: LucideIcon }[] = [
  { id: 'off', name: 'Off', Icon: Ban },
  { id: '40', name: '40%', Icon: BatteryMedium },
  { id: '70', name: '70%', Icon: BatteryFull },
  { id: 'fc', name: 'FC', Icon: Zap },
  { id: 'hc', name: 'HC', Icon: Flame },
];

/** Single profile step: max 2h; slider uses 5-minute steps. */
export const STEP_DURATION_MIN_MINS = 5;
export const STEP_DURATION_MAX_MINS = 120;
export const STEP_DURATION_STEP_MINS = 5;
