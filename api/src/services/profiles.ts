/**
 * MirAIe Profile Service
 * Handles multi-step automation profiles for AC control
 * Each profile has ordered steps with temperature, mode, converti7, fan speed, duration, and power on/off
 */

import { writeFileSync, readFileSync, existsSync } from "fs";
import { join } from "path";
import { mqttHandler } from "./mqtt";
import { deviceService } from "./devices";
import type { ControlCommand } from "../types";

// ==================== Types ====================

export interface ProfileStep {
  /** Step number (1-based) */
  stepNumber: number;
  /** Whether to turn AC off for this step */
  powerOff: boolean;
  /** Target temperature (ignored if powerOff) */
  temperature?: number;
  /** HVAC mode (ignored if powerOff) */
  mode?: string;
  /** Converti7 value (ignored if powerOff) */
  converti7?: number;
  /** Fan speed (ignored if powerOff) */
  fanSpeed?: string;
  /** Nanoe air purification (ignored if powerOff) */
  nanoe?: boolean;
  /** Powerful boost mode (ignored if powerOff) */
  powerful?: boolean;
  /** Economy mode (ignored if powerOff) */
  economy?: boolean;
  /** Self-clean mode (ignored if powerOff) */
  clean?: boolean;
  /** AC display light (ignored if powerOff) */
  acDisplay?: boolean;
  /** Duration in minutes */
  durationMinutes: number;
}

export interface Profile {
  id: string;
  name: string;
  deviceId: string;
  steps: ProfileStep[];
  createdAt: string;
  updatedAt: string;
}

export interface ProfileExecution {
  profileId: string;
  deviceId: string;
  currentStepIndex: number;
  startedAt: string;
  stepStartedAt: string;
  status: "running" | "paused" | "completed" | "stopped";
}

// ==================== Service ====================

const DATA_FILE = join(import.meta.dir, "../../data/profiles.json");

class ProfileService {
  private profiles: Map<string, Profile> = new Map();
  private executions: Map<string, ProfileExecution> = new Map(); // keyed by profileId
  private stepTimers: Map<string, ReturnType<typeof setTimeout>> = new Map(); // keyed by profileId

  constructor() {
    this.loadFromDisk();
  }

  // ==================== CRUD ====================

  createProfile(data: { name: string; deviceId: string; steps: ProfileStep[] }): Profile {
    const id = `profile_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const now = new Date().toISOString();

    const profile: Profile = {
      id,
      name: data.name,
      deviceId: data.deviceId,
      steps: data.steps.map((s, i) => ({ ...s, stepNumber: i + 1 })),
      createdAt: now,
      updatedAt: now,
    };

    this.profiles.set(id, profile);
    this.saveToDisk();
    console.log(`[Profiles] Created profile "${profile.name}" with ${profile.steps.length} step(s)`);
    return profile;
  }

  updateProfile(id: string, data: { name?: string; steps?: ProfileStep[] }): Profile {
    const profile = this.profiles.get(id);
    if (!profile) throw new Error(`Profile not found: ${id}`);

    // Can't update while running
    const exec = this.executions.get(id);
    if (exec && exec.status === "running") {
      throw new Error("Cannot update a running profile. Stop it first.");
    }

    if (data.name !== undefined) profile.name = data.name;
    if (data.steps !== undefined) {
      profile.steps = data.steps.map((s, i) => ({ ...s, stepNumber: i + 1 }));
    }
    profile.updatedAt = new Date().toISOString();

    this.profiles.set(id, profile);
    this.saveToDisk();
    console.log(`[Profiles] Updated profile "${profile.name}"`);
    return profile;
  }

  deleteProfile(id: string): void {
    const profile = this.profiles.get(id);
    if (!profile) throw new Error(`Profile not found: ${id}`);

    // Stop if running
    this.stopProfile(id);

    this.profiles.delete(id);
    this.saveToDisk();
    console.log(`[Profiles] Deleted profile "${profile.name}"`);
  }

  getProfile(id: string): Profile | undefined {
    return this.profiles.get(id);
  }

  getAllProfiles(): Profile[] {
    return Array.from(this.profiles.values());
  }

  getProfilesByDevice(deviceId: string): Profile[] {
    return this.getAllProfiles().filter((p) => p.deviceId === deviceId);
  }

  // ==================== Execution ====================

  async startProfile(profileId: string): Promise<ProfileExecution> {
    const profile = this.profiles.get(profileId);
    if (!profile) throw new Error(`Profile not found: ${profileId}`);

    if (profile.steps.length === 0) {
      throw new Error("Profile has no steps");
    }

    if (!mqttHandler.isConnected()) {
      throw new Error("MQTT not connected. Connect first.");
    }

    const device = deviceService.getDevice(profile.deviceId);
    if (!device) throw new Error(`Device not found: ${profile.deviceId}`);

    // Stop existing execution for this profile
    this.stopProfile(profileId);

    const now = new Date().toISOString();
    const execution: ProfileExecution = {
      profileId,
      deviceId: profile.deviceId,
      currentStepIndex: 0,
      startedAt: now,
      stepStartedAt: now,
      status: "running",
    };

    this.executions.set(profileId, execution);
    console.log(`[Profiles] Starting profile "${profile.name}" on ${device.deviceName}`);

    // Execute first step
    await this.executeStep(profileId);

    return execution;
  }

  stopProfile(profileId: string): void {
    const timer = this.stepTimers.get(profileId);
    if (timer) {
      clearTimeout(timer);
      this.stepTimers.delete(profileId);
    }

    const exec = this.executions.get(profileId);
    if (exec && exec.status === "running") {
      exec.status = "stopped";
      console.log(`[Profiles] Stopped profile ${profileId}`);
    }
  }

  getExecution(profileId: string): ProfileExecution | undefined {
    return this.executions.get(profileId);
  }

  getAllExecutions(): ProfileExecution[] {
    return Array.from(this.executions.values());
  }

  getRunningExecutions(): ProfileExecution[] {
    return this.getAllExecutions().filter((e) => e.status === "running");
  }

  // ==================== Step Execution ====================

  private async executeStep(profileId: string): Promise<void> {
    const exec = this.executions.get(profileId);
    if (!exec || exec.status !== "running") return;

    const profile = this.profiles.get(profileId);
    if (!profile) return;

    const step = profile.steps[exec.currentStepIndex];
    if (!step) {
      exec.status = "completed";
      console.log(`[Profiles] Profile "${profile.name}" completed all steps`);
      return;
    }

    const device = deviceService.getDevice(profile.deviceId);
    const deviceName = device?.deviceName ?? profile.deviceId;

    console.log(
      `[Profiles] Executing step ${step.stepNumber}/${profile.steps.length} for "${profile.name}" on ${deviceName} — ` +
        (step.powerOff
          ? `Power OFF for ${step.durationMinutes}min`
          : `Temp ${step.temperature}°C, Mode ${step.mode}, Converti7 ${step.converti7 ?? 0}, Fan ${step.fanSpeed ?? "auto"} for ${step.durationMinutes}min`)
    );

    try {
      if (step.powerOff) {
        await mqttHandler.sendCommand(profile.deviceId, { power: "off" });
      } else {
        const command: ControlCommand = { power: "on" };
        if (step.temperature !== undefined) command.temperature = step.temperature;
        if (step.mode !== undefined) command.mode = step.mode as ControlCommand["mode"];
        if (step.converti7 !== undefined) command.converti7 = step.converti7 as ControlCommand["converti7"];
        if (step.fanSpeed !== undefined) command.fanSpeed = step.fanSpeed as ControlCommand["fanSpeed"];
        if (step.nanoe !== undefined) command.nanoe = step.nanoe;
        if (step.powerful !== undefined) command.powerful = step.powerful;
        if (step.economy !== undefined) command.economy = step.economy;
        if (step.clean !== undefined) command.clean = step.clean;
        if (step.acDisplay !== undefined) command.acDisplay = step.acDisplay;
        await mqttHandler.sendCommand(profile.deviceId, command);
      }
    } catch (error) {
      console.error(`[Profiles] Failed to execute step ${step.stepNumber}:`, error);
      exec.status = "stopped";
      return;
    }

    exec.stepStartedAt = new Date().toISOString();

    // Schedule next step
    const durationMs = step.durationMinutes * 60 * 1000;
    const timer = setTimeout(async () => {
      this.stepTimers.delete(profileId);
      exec.currentStepIndex++;

      if (exec.currentStepIndex >= profile.steps.length) {
        exec.status = "completed";
        console.log(`[Profiles] Profile "${profile.name}" completed all steps`);
      } else {
        await this.executeStep(profileId);
      }
    }, durationMs);

    this.stepTimers.set(profileId, timer);
  }

  // ==================== Persistence ====================

  private saveToDisk(): void {
    try {
      const dir = join(import.meta.dir, "../../data");
      if (!existsSync(dir)) {
        const { mkdirSync } = require("fs");
        mkdirSync(dir, { recursive: true });
      }
      const data = JSON.stringify(Array.from(this.profiles.values()), null, 2);
      writeFileSync(DATA_FILE, data, "utf-8");
    } catch (error) {
      console.error("[Profiles] Failed to save profiles:", error);
    }
  }

  private loadFromDisk(): void {
    try {
      if (existsSync(DATA_FILE)) {
        const data = JSON.parse(readFileSync(DATA_FILE, "utf-8")) as Profile[];
        for (const profile of data) {
          this.profiles.set(profile.id, profile);
        }
        console.log(`[Profiles] Loaded ${this.profiles.size} profile(s) from disk`);
      }
    } catch (error) {
      console.error("[Profiles] Failed to load profiles:", error);
    }
  }
}

export const profileService = new ProfileService();
