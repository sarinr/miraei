/**
 * MirAIe Device Service
 * Handles device discovery, status fetching, and state management
 */

import { APP_BASE_URL } from "../constants";
import { authService } from "./auth";
import type {
  MirAIeHome,
  MirAIeSpace,
  MirAIeDevice,
  DeviceState,
  HomeResponse,
  DeviceStatusResponse,
} from "../types";
import { HVAC_MODES, FAN_SPEEDS, SWING_MODES, POWER_STATES } from "../constants";

export class DeviceService {
  private homes: Map<string, MirAIeHome> = new Map();
  private devices: Map<string, MirAIeDevice> = new Map();

  /**
   * Fetch all homes and devices from the API
   */
  async discoverDevices(): Promise<MirAIeDevice[]> {
    if (!authService.isAuthenticated()) {
      throw new Error("Not authenticated. Please login first.");
    }

    try {
      console.log("[Devices] Discovering devices...");

      const client = authService.getAppClient();
      const response = await client.get<HomeResponse[]>("/homeManagement/homes");

      this.homes.clear();
      this.devices.clear();

      for (const homeData of response.data) {
        const home: MirAIeHome = {
          homeId: homeData.homeId,
          homeName: homeData.homeName,
          spaces: [],
        };

        for (const spaceData of homeData.spaces || []) {
          const space: MirAIeSpace = {
            spaceId: spaceData.spaceId,
            spaceName: spaceData.spaceName,
            devices: [],
          };

          for (const deviceData of spaceData.devices || []) {
            const device: MirAIeDevice = {
              deviceId: deviceData.deviceId,
              deviceName: deviceData.deviceName,
              deviceType: deviceData.deviceType,
              topic: deviceData.topic || [],
              model: deviceData.model,
              firmwareVersion: deviceData.firmwareVersion,
              state: this.createDefaultState(),
            };

            space.devices.push(device);
            this.devices.set(device.deviceId, device);
          }

          home.spaces.push(space);
        }

        this.homes.set(home.homeId, home);
      }

      console.log(`[Devices] Discovered ${this.devices.size} device(s)`);
      
      // Fetch status for all devices
      await this.fetchAllDeviceStatuses();
      
      return this.getAllDevices();
    } catch (error) {
      console.error("[Devices] Discovery failed:", error);
      throw error;
    }
  }

  /**
   * Fetch status for all discovered devices
   */
  async fetchAllDeviceStatuses(): Promise<void> {
    console.log("[Devices] Fetching status for all devices...");
    const promises = Array.from(this.devices.keys()).map(async (deviceId) => {
      try {
        await this.fetchDeviceStatus(deviceId);
      } catch (error) {
        console.error(`[Devices] Failed to fetch status for ${deviceId}:`, error);
      }
    });
    await Promise.all(promises);
    console.log("[Devices] Status fetch complete");
  }

  /**
   * Create default device state
   */
  private createDefaultState(): DeviceState {
    return {
      online: false,
      power: POWER_STATES.OFF,
      mode: HVAC_MODES.AUTO,
      targetTemperature: 24,
      currentTemperature: null,
      fanSpeed: FAN_SPEEDS.AUTO,
      verticalSwing: SWING_MODES.OFF,
      horizontalSwing: SWING_MODES.OFF,
      nanoe: false,
      powerful: false,
      economy: false,
      clean: false,
      converti7: 0,
      acDisplay: true,
      lastUpdated: new Date(),
    };
  }

  /**
   * Fetch device status from REST API (fallback for MQTT)
   */
  async fetchDeviceStatus(deviceId: string): Promise<DeviceState | null> {
    if (!authService.isAuthenticated()) {
      throw new Error("Not authenticated. Please login first.");
    }

    const device = this.devices.get(deviceId);
    if (!device) {
      throw new Error(`Device not found: ${deviceId}`);
    }

    try {
      const client = authService.getAppClient();
      const response = await client.get<DeviceStatusResponse>(
        `/deviceManagement/devices/${deviceId}/mobile/status`
      );

      const state = this.parseStateFromApi(response.data);
      this.updateDeviceState(deviceId, state);

      return device.state;
    } catch (error) {
      console.error(`[Devices] Failed to fetch status for ${deviceId}:`, error);
      throw error;
    }
  }

  /**
   * Parse device state from API response
   */
  private parseStateFromApi(data: DeviceStatusResponse): Partial<DeviceState> {
    const state: Partial<DeviceState> = {
      lastUpdated: new Date(),
    };

    // Handle onlineStatus which can be boolean, string "true"/"false", or number 1/0
    if (data.onlineStatus !== undefined) {
      if (typeof data.onlineStatus === 'boolean') {
        state.online = data.onlineStatus;
      } else if (typeof data.onlineStatus === 'string') {
        state.online = data.onlineStatus.toLowerCase() === 'true' || data.onlineStatus === '1';
      } else if (typeof data.onlineStatus === 'number') {
        state.online = data.onlineStatus === 1;
      }
    }
    if (data.ps !== undefined) {
      state.power = data.ps as DeviceState["power"];
    }
    if (data.acmd !== undefined) {
      state.mode = data.acmd as DeviceState["mode"];
    }
    if (data.actmp !== undefined) {
      state.targetTemperature = parseFloat(String(data.actmp));
    }
    if (data.rmtmp !== undefined) {
      state.currentTemperature = parseFloat(String(data.rmtmp));
    }
    if (data.acfs !== undefined) {
      state.fanSpeed = data.acfs as DeviceState["fanSpeed"];
    }
    if (data.acvs !== undefined) {
      state.verticalSwing = data.acvs as DeviceState["verticalSwing"];
    }
    if (data.achs !== undefined) {
      state.horizontalSwing = data.achs as DeviceState["horizontalSwing"];
    }
    if (data.acng !== undefined) {
      state.nanoe = data.acng === "on";
    }
    if (data.acpm !== undefined) {
      state.powerful = data.acpm === "on";
    }
    if (data.acem !== undefined) {
      state.economy = data.acem === "on";
    }
    if (data.acec !== undefined) {
      state.clean = data.acec === "on";
    }
    if (data.cnv !== undefined) {
      state.converti7 = data.cnv as DeviceState["converti7"];
    }
    if (data.acdc !== undefined) {
      state.acDisplay = data.acdc === "on";
    }

    return state;
  }

  /**
   * Update device state
   */
  updateDeviceState(deviceId: string, state: Partial<DeviceState>): void {
    const device = this.devices.get(deviceId);
    if (device) {
      device.state = { ...device.state, ...state, lastUpdated: new Date() };
    }
  }

  /**
   * Get all devices
   */
  getAllDevices(): MirAIeDevice[] {
    return Array.from(this.devices.values());
  }

  /**
   * Get device by ID
   */
  getDevice(deviceId: string): MirAIeDevice | undefined {
    return this.devices.get(deviceId);
  }

  /**
   * Get all homes
   */
  getAllHomes(): MirAIeHome[] {
    return Array.from(this.homes.values());
  }

  /**
   * Get device MQTT topics
   */
  getDeviceTopics(): Map<string, string[]> {
    const topics = new Map<string, string[]>();
    for (const [deviceId, device] of this.devices) {
      if (device.topic.length > 0) {
        topics.set(deviceId, device.topic);
      }
    }
    return topics;
  }

  /**
   * Find device by topic
   */
  findDeviceByTopic(topic: string): MirAIeDevice | undefined {
    for (const device of this.devices.values()) {
      if (device.topic.some((t) => topic.includes(t))) {
        return device;
      }
    }
    return undefined;
  }
}

// Singleton instance
export const deviceService = new DeviceService();
