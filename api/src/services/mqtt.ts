/**
 * MirAIe MQTT Handler
 * Handles MQTT connection, subscriptions, and message publishing
 */

import mqtt, { type MqttClient, type IClientOptions } from "mqtt";
import {
  MQTT_BROKER,
  MQTT_PORT,
  MQTT_KEEPALIVE,
  MQTT_RECONNECT_INTERVAL,
  MQTT_CONTROL_PAYLOAD_BASE,
  MQTT_COMMANDS,
} from "../constants";
import { authService } from "./auth";
import { deviceService } from "./devices";
import type {
  ControlCommand,
  DeviceState,
  MqttStateMessage,
  MqttControlPayload,
  DeviceStateCallback,
  ConnectionCallback,
  ErrorCallback,
} from "../types";

export class MqttHandler {
  private client: MqttClient | null = null;
  private connected = false;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private subscriptions: Set<string> = new Set();

  // Event callbacks
  private onStateUpdate: DeviceStateCallback | null = null;
  private onConnectionChange: ConnectionCallback | null = null;
  private onError: ErrorCallback | null = null;

  /**
   * Connect to MQTT broker
   */
  async connect(): Promise<void> {
    if (!authService.isAuthenticated()) {
      throw new Error("Not authenticated. Please login first.");
    }

    const homeId = authService.getHomeId();
    const accessToken = authService.getAccessToken();

    if (!homeId || !accessToken) {
      throw new Error("Missing authentication credentials for MQTT");
    }

    return new Promise((resolve, reject) => {
      console.log(`[MQTT] Connecting to ${MQTT_BROKER}:${MQTT_PORT}...`);

      const options: IClientOptions = {
        host: MQTT_BROKER,
        port: MQTT_PORT,
        protocol: "mqtts",
        username: homeId,
        password: accessToken,
        keepalive: MQTT_KEEPALIVE,
        reconnectPeriod: MQTT_RECONNECT_INTERVAL,
        rejectUnauthorized: true,
        clientId: `miraie_node_${Date.now()}`,
      };

      this.client = mqtt.connect(options);

      this.client.on("connect", () => {
        console.log("[MQTT] Connected successfully");
        this.connected = true;
        this.onConnectionChange?.(true);
        this.resubscribe();
        resolve();
      });

      this.client.on("error", (error) => {
        console.error("[MQTT] Connection error:", error);
        this.onError?.(error);
        if (!this.connected) {
          reject(error);
        }
      });

      this.client.on("close", () => {
        console.log("[MQTT] Connection closed");
        this.connected = false;
        this.onConnectionChange?.(false);
      });

      this.client.on("reconnect", () => {
        console.log("[MQTT] Reconnecting...");
      });

      this.client.on("message", (topic, payload) => {
        this.handleMessage(topic, payload);
      });
    });
  }

  /**
   * Disconnect from MQTT broker
   */
  async disconnect(): Promise<void> {
    return new Promise((resolve) => {
      if (this.reconnectTimer) {
        clearTimeout(this.reconnectTimer);
        this.reconnectTimer = null;
      }

      if (this.client) {
        this.client.end(true, () => {
          console.log("[MQTT] Disconnected");
          this.client = null;
          this.connected = false;
          this.subscriptions.clear();
          resolve();
        });
      } else {
        resolve();
      }
    });
  }

  /**
   * Subscribe to device state topics
   */
  subscribeToDevices(): void {
    const topics = deviceService.getDeviceTopics();

    for (const [deviceId, deviceTopics] of topics) {
      for (const topic of deviceTopics) {
        const stateTopic = `${topic}/state`;
        this.subscribe(stateTopic);
      }
    }
  }

  /**
   * Subscribe to a topic
   */
  private subscribe(topic: string): void {
    if (!this.client || !this.connected) {
      console.warn("[MQTT] Cannot subscribe - not connected");
      return;
    }

    if (this.subscriptions.has(topic)) {
      return;
    }

    this.client.subscribe(topic, { qos: 1 }, (error) => {
      if (error) {
        console.error(`[MQTT] Failed to subscribe to ${topic}:`, error);
      } else {
        console.log(`[MQTT] Subscribed to ${topic}`);
        this.subscriptions.add(topic);
      }
    });
  }

  /**
   * Resubscribe to all topics after reconnect
   */
  private resubscribe(): void {
    const topics = Array.from(this.subscriptions);
    this.subscriptions.clear();
    topics.forEach((topic) => this.subscribe(topic));
  }

  /**
   * Handle incoming MQTT message
   */
  private handleMessage(topic: string, payload: Buffer): void {
    try {
      const message = JSON.parse(payload.toString()) as MqttStateMessage;
      const device = deviceService.findDeviceByTopic(topic);

      if (device) {
        const state = this.parseStateMessage(message);
        deviceService.updateDeviceState(device.deviceId, state);
        this.onStateUpdate?.(device.deviceId, state);
        console.log(`[MQTT] State update for ${device.deviceName}:`, state);
      }
    } catch (error) {
      console.error("[MQTT] Failed to parse message:", error);
    }
  }

  /**
   * Parse MQTT state message to DeviceState
   */
  private parseStateMessage(message: MqttStateMessage): Partial<DeviceState> {
    const state: Partial<DeviceState> = {
      lastUpdated: new Date(),
    };

    // Handle onlineStatus which can be boolean, string "true"/"false", or number 1/0
    if (message.onlineStatus !== undefined) {
      const onlineVal = message.onlineStatus;
      if (typeof onlineVal === 'boolean') {
        state.online = onlineVal;
      } else if (typeof onlineVal === 'string') {
        state.online = onlineVal.toLowerCase() === 'true' || onlineVal === '1';
      } else if (typeof onlineVal === 'number') {
        state.online = onlineVal === 1;
      }
    }
    if (message.ps !== undefined) {
      state.power = message.ps as DeviceState["power"];
    }
    if (message.acmd !== undefined) {
      state.mode = message.acmd as DeviceState["mode"];
    }
    if (message.actmp !== undefined) {
      state.targetTemperature = parseFloat(String(message.actmp));
    }
    if (message.rmtmp !== undefined) {
      state.currentTemperature = parseFloat(String(message.rmtmp));
    }
    if (message.acfs !== undefined) {
      state.fanSpeed = message.acfs as DeviceState["fanSpeed"];
    }
    if (message.acvs !== undefined) {
      state.verticalSwing = message.acvs as DeviceState["verticalSwing"];
    }
    if (message.achs !== undefined) {
      state.horizontalSwing = message.achs as DeviceState["horizontalSwing"];
    }
    if (message.acng !== undefined) {
      state.nanoe = message.acng === "on";
    }
    if (message.acpm !== undefined) {
      state.powerful = message.acpm === "on";
    }
    if (message.acem !== undefined) {
      state.economy = message.acem === "on";
    }
    if (message.acec !== undefined) {
      state.clean = message.acec === "on";
    }
    if (message.cnv !== undefined) {
      state.converti7 = message.cnv as DeviceState["converti7"];
    }
    if (message.acdc !== undefined) {
      state.acDisplay = message.acdc === "on";
    }
    if (message.filterDustLevel !== undefined) {
      state.filterDustLevel = message.filterDustLevel;
    }
    if (message.filterCleaningRequired !== undefined) {
      state.filterCleaningRequired = message.filterCleaningRequired;
    }
    if (message.errors !== undefined) {
      state.errors = message.errors;
    }
    if (message.warnings !== undefined) {
      state.warnings = message.warnings;
    }

    return state;
  }

  /**
   * Send control command to device
   */
  async sendCommand(deviceId: string, command: ControlCommand): Promise<void> {
    if (!this.client || !this.connected) {
      throw new Error("MQTT not connected");
    }

    const device = deviceService.getDevice(deviceId);
    if (!device) {
      throw new Error(`Device not found: ${deviceId}`);
    }

    if (device.topic.length === 0) {
      throw new Error(`No topic configured for device: ${deviceId}`);
    }

    const controlTopic = `${device.topic[0]}/control`;
    const payload = this.buildControlPayload(command);

    return new Promise((resolve, reject) => {
      this.client!.publish(
        controlTopic,
        JSON.stringify(payload),
        { qos: 1 },
        (error) => {
          if (error) {
            console.error(`[MQTT] Failed to send command to ${deviceId}:`, error);
            reject(error);
          } else {
            console.log(`[MQTT] Command sent to ${device.deviceName}:`, command);
            resolve();
          }
        }
      );
    });
  }

  /**
   * Build MQTT control payload from command
   */
  private buildControlPayload(command: ControlCommand): MqttControlPayload {
    const payload: MqttControlPayload = { ...MQTT_CONTROL_PAYLOAD_BASE };

    if (command.power !== undefined) {
      payload[MQTT_COMMANDS.POWER] = command.power;
    }
    if (command.mode !== undefined) {
      payload[MQTT_COMMANDS.MODE] = command.mode;
    }
    if (command.temperature !== undefined) {
      payload[MQTT_COMMANDS.TEMPERATURE] = String(command.temperature);
    }
    if (command.fanSpeed !== undefined) {
      payload[MQTT_COMMANDS.FAN_SPEED] = command.fanSpeed;
    }
    if (command.verticalSwing !== undefined) {
      payload[MQTT_COMMANDS.VERTICAL_SWING] = command.verticalSwing;
    }
    if (command.horizontalSwing !== undefined) {
      payload[MQTT_COMMANDS.HORIZONTAL_SWING] = command.horizontalSwing;
    }
    if (command.nanoe !== undefined) {
      payload[MQTT_COMMANDS.NANOE] = command.nanoe ? "on" : "off";
    }
    if (command.powerful !== undefined) {
      payload[MQTT_COMMANDS.POWERFUL] = command.powerful ? "on" : "off";
    }
    if (command.economy !== undefined) {
      payload[MQTT_COMMANDS.ECONOMY] = command.economy ? "on" : "off";
    }
    if (command.clean !== undefined) {
      payload[MQTT_COMMANDS.CLEAN] = command.clean ? "on" : "off";
    }
    if (command.converti7 !== undefined) {
      payload[MQTT_COMMANDS.CONVERTI7] = command.converti7;
    }
    if (command.acDisplay !== undefined) {
      payload[MQTT_COMMANDS.AC_DISPLAY] = command.acDisplay ? "on" : "off";
    }

    return payload;
  }

  /**
   * Check if connected
   */
  isConnected(): boolean {
    return this.connected;
  }

  /**
   * Set state update callback
   */
  setStateUpdateCallback(callback: DeviceStateCallback): void {
    this.onStateUpdate = callback;
  }

  /**
   * Set connection change callback
   */
  setConnectionChangeCallback(callback: ConnectionCallback): void {
    this.onConnectionChange = callback;
  }

  /**
   * Set error callback
   */
  setErrorCallback(callback: ErrorCallback): void {
    this.onError = callback;
  }
}

// Singleton instance
export const mqttHandler = new MqttHandler();
