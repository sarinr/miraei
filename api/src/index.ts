/**
 * MirAIe API Server
 * REST API for controlling Panasonic MirAIe air conditioners
 */

import { Elysia, t } from "elysia";
import { authService, deviceService, mqttHandler, profileService } from "./services";
import {
  HVAC_MODES,
  FAN_SPEEDS,
  SWING_MODES,
  POWER_STATES,
  TEMP_MIN,
  TEMP_MAX,
} from "./constants";

const app = new Elysia()
  // Root endpoint
  .get("/", () => ({
    name: "MirAIe API",
    version: "1.0.0",
    description: "REST API for Panasonic MirAIe air conditioners",
    endpoints: {
      auth: {
        login: "POST /auth/login",
        logout: "POST /auth/logout",
        status: "GET /auth/status",
      },
      devices: {
        list: "GET /devices",
        discover: "POST /devices/discover",
        status: "GET /devices/:id/status",
        control: "POST /devices/:id/control",
      },
      mqtt: {
        connect: "POST /mqtt/connect",
        disconnect: "POST /mqtt/disconnect",
        status: "GET /mqtt/status",
      },
      profiles: {
        list: "GET /profiles",
        get: "GET /profiles/:id",
        create: "POST /profiles",
        update: "PUT /profiles/:id",
        delete: "DELETE /profiles/:id",
        start: "POST /profiles/:id/start",
        stop: "POST /profiles/:id/stop",
        status: "GET /profiles/:id/status",
        running: "GET /profiles/running",
      },
    },
  }))

  // ============== AUTH ROUTES ==============
  .post(
    "/auth/login",
    async ({ body, set }) => {
      try {
        const { userId, email, mobile, password } = body;

        // Support both userId field and legacy email/mobile fields
        const userIdentifier = userId || email || mobile;
        
        if (!userIdentifier) {
          set.status = 400;
          return { success: false, error: "User ID (email or mobile) is required" };
        }

        const authState = await authService.login({
          email: userIdentifier, // Will be auto-detected as email or mobile
          password,
        });

        return {
          success: true,
          data: {
            isAuthenticated: authState.isAuthenticated,
            homeId: authState.homeId,
          },
        };
      } catch (error) {
        set.status = 401;
        return {
          success: false,
          error: error instanceof Error ? error.message : "Login failed",
        };
      }
    },
    {
      body: t.Object({
        userId: t.Optional(t.String()),
        email: t.Optional(t.String()),
        mobile: t.Optional(t.String()),
        password: t.String(),
      }),
    }
  )

  .post("/auth/logout", () => {
    authService.logout();
    mqttHandler.disconnect();
    return { success: true, message: "Logged out successfully" };
  })

  .get("/auth/status", () => ({
    success: true,
    data: {
      isAuthenticated: authService.isAuthenticated(),
      homeId: authService.getHomeId(),
    },
  }))

  // ============== DEVICE ROUTES ==============
  .get("/devices", async ({ set }) => {
    if (!authService.isAuthenticated()) {
      set.status = 401;
      return { success: false, error: "Not authenticated" };
    }

    try {
      // Fetch fresh status for all devices
      await deviceService.fetchAllDeviceStatuses();
      
      const devices = deviceService.getAllDevices();
      return {
        success: true,
        data: devices.map((d) => ({
          id: d.deviceId,
          name: d.deviceName,
          type: d.deviceType,
          model: d.model,
          online: d.state.online,
          state: d.state,
        })),
      };
    } catch (error) {
      set.status = 500;
      return {
        success: false,
        error: error instanceof Error ? error.message : "Failed to get devices",
      };
    }
  })

  .post("/devices/discover", async ({ set }) => {
    if (!authService.isAuthenticated()) {
      set.status = 401;
      return { success: false, error: "Not authenticated" };
    }

    try {
      const devices = await deviceService.discoverDevices();
      return {
        success: true,
        data: devices.map((d) => ({
          id: d.deviceId,
          name: d.deviceName,
          type: d.deviceType,
          model: d.model,
          topics: d.topic,
        })),
        message: `Discovered ${devices.length} device(s)`,
      };
    } catch (error) {
      set.status = 500;
      return {
        success: false,
        error: error instanceof Error ? error.message : "Discovery failed",
      };
    }
  })

  .get("/devices/:id/status", async ({ params, set }) => {
    if (!authService.isAuthenticated()) {
      set.status = 401;
      return { success: false, error: "Not authenticated" };
    }

    try {
      const device = deviceService.getDevice(params.id);
      if (!device) {
        set.status = 404;
        return { success: false, error: "Device not found" };
      }

      // Optionally fetch fresh status from API
      await deviceService.fetchDeviceStatus(params.id);

      return {
        success: true,
        data: {
          id: device.deviceId,
          name: device.deviceName,
          state: device.state,
        },
      };
    } catch (error) {
      set.status = 500;
      return {
        success: false,
        error: error instanceof Error ? error.message : "Failed to get status",
      };
    }
  })

  .post(
    "/devices/:id/control",
    async ({ params, body, set }) => {
      if (!authService.isAuthenticated()) {
        set.status = 401;
        return { success: false, error: "Not authenticated" };
      }

      if (!mqttHandler.isConnected()) {
        set.status = 503;
        return { success: false, error: "MQTT not connected. Call POST /mqtt/connect first" };
      }

      try {
        const device = deviceService.getDevice(params.id);
        if (!device) {
          set.status = 404;
          return { success: false, error: "Device not found" };
        }

        // Validate temperature range
        if (body.temperature !== undefined) {
          if (body.temperature < TEMP_MIN || body.temperature > TEMP_MAX) {
            set.status = 400;
            return {
              success: false,
              error: `Temperature must be between ${TEMP_MIN} and ${TEMP_MAX}`,
            };
          }
        }

        await mqttHandler.sendCommand(params.id, body);

        return {
          success: true,
          message: "Command sent successfully",
          command: body,
        };
      } catch (error) {
        set.status = 500;
        return {
          success: false,
          error: error instanceof Error ? error.message : "Command failed",
        };
      }
    },
    {
      body: t.Object({
        power: t.Optional(t.Enum(POWER_STATES)),
        mode: t.Optional(t.Enum(HVAC_MODES)),
        temperature: t.Optional(t.Number()),
        fanSpeed: t.Optional(t.Enum(FAN_SPEEDS)),
        verticalSwing: t.Optional(t.Enum(SWING_MODES)),
        horizontalSwing: t.Optional(t.Enum(SWING_MODES)),
        nanoe: t.Optional(t.Boolean()),
        powerful: t.Optional(t.Boolean()),
        economy: t.Optional(t.Boolean()),
        clean: t.Optional(t.Boolean()),
        converti7: t.Optional(t.Number()),
        acDisplay: t.Optional(t.Boolean()),
      }, { additionalProperties: true }),
    }
  )

  // ============== MQTT ROUTES ==============
  .post("/mqtt/connect", async ({ set }) => {
    if (!authService.isAuthenticated()) {
      set.status = 401;
      return { success: false, error: "Not authenticated" };
    }

    if (mqttHandler.isConnected()) {
      return { success: true, message: "Already connected" };
    }

    try {
      await mqttHandler.connect();
      mqttHandler.subscribeToDevices();
      return { success: true, message: "Connected to MQTT broker" };
    } catch (error) {
      set.status = 500;
      return {
        success: false,
        error: error instanceof Error ? error.message : "MQTT connection failed",
      };
    }
  })

  .post("/mqtt/disconnect", async () => {
    await mqttHandler.disconnect();
    return { success: true, message: "Disconnected from MQTT broker" };
  })

  .get("/mqtt/status", () => ({
    success: true,
    data: {
      connected: mqttHandler.isConnected(),
    },
  }))

  // ============== PROFILE ROUTES ==============
  .get("/profiles", ({ query, set }) => {
    try {
      const deviceId = query?.deviceId as string | undefined;
      const profiles = deviceId
        ? profileService.getProfilesByDevice(deviceId)
        : profileService.getAllProfiles();
      return { success: true, data: profiles };
    } catch (error) {
      set.status = 500;
      return { success: false, error: error instanceof Error ? error.message : "Failed to get profiles" };
    }
  })

  .get("/profiles/running", () => {
    const executions = profileService.getRunningExecutions();
    return {
      success: true,
      data: executions.map((e) => ({
        ...e,
        profile: profileService.getProfile(e.profileId),
      })),
    };
  })

  .get("/profiles/:id", ({ params, set }) => {
    const profile = profileService.getProfile(params.id);
    if (!profile) {
      set.status = 404;
      return { success: false, error: "Profile not found" };
    }
    const execution = profileService.getExecution(params.id);
    return { success: true, data: { ...profile, execution } };
  })

  .post(
    "/profiles",
    ({ body, set }) => {
      try {
        const profile = profileService.createProfile(body);
        set.status = 201;
        return { success: true, data: profile };
      } catch (error) {
        set.status = 400;
        return { success: false, error: error instanceof Error ? error.message : "Failed to create profile" };
      }
    },
    {
      body: t.Object({
        name: t.String(),
        deviceId: t.String(),
        steps: t.Array(
          t.Object({
            stepNumber: t.Optional(t.Number()),
            powerOff: t.Boolean(),
            temperature: t.Optional(t.Number()),
            mode: t.Optional(t.String()),
            converti7: t.Optional(t.Number()),
            fanSpeed: t.Optional(t.String()),
            nanoe: t.Optional(t.Boolean()),
            powerful: t.Optional(t.Boolean()),
            economy: t.Optional(t.Boolean()),
            clean: t.Optional(t.Boolean()),
            acDisplay: t.Optional(t.Boolean()),
            durationMinutes: t.Number({ minimum: 1 }),
          }, { additionalProperties: true })
        ),
      }),
    }
  )

  .put(
    "/profiles/:id",
    ({ params, body, set }) => {
      try {
        const profile = profileService.updateProfile(params.id, body);
        return { success: true, data: profile };
      } catch (error) {
        set.status = 400;
        return { success: false, error: error instanceof Error ? error.message : "Failed to update profile" };
      }
    },
    {
      body: t.Object({
        name: t.Optional(t.String()),
        steps: t.Optional(
          t.Array(
            t.Object({
              stepNumber: t.Optional(t.Number()),
              powerOff: t.Boolean(),
              temperature: t.Optional(t.Number()),
              mode: t.Optional(t.String()),
              converti7: t.Optional(t.Number()),
              fanSpeed: t.Optional(t.String()),
              nanoe: t.Optional(t.Boolean()),
              powerful: t.Optional(t.Boolean()),
              economy: t.Optional(t.Boolean()),
              clean: t.Optional(t.Boolean()),
              acDisplay: t.Optional(t.Boolean()),
              durationMinutes: t.Number({ minimum: 1 }),
            }, { additionalProperties: true })
          )
        ),
      }),
    }
  )

  .delete("/profiles/:id", ({ params, set }) => {
    try {
      profileService.deleteProfile(params.id);
      return { success: true, message: "Profile deleted" };
    } catch (error) {
      set.status = 400;
      return { success: false, error: error instanceof Error ? error.message : "Failed to delete profile" };
    }
  })

  .post("/profiles/:id/start", async ({ params, set }) => {
    if (!mqttHandler.isConnected()) {
      set.status = 503;
      return { success: false, error: "MQTT not connected" };
    }
    try {
      const execution = await profileService.startProfile(params.id);
      return { success: true, data: execution, message: "Profile started" };
    } catch (error) {
      set.status = 400;
      return { success: false, error: error instanceof Error ? error.message : "Failed to start profile" };
    }
  })

  .post("/profiles/:id/stop", ({ params }) => {
    profileService.stopProfile(params.id);
    return { success: true, message: "Profile stopped" };
  })

  .get("/profiles/:id/status", ({ params, set }) => {
    const profile = profileService.getProfile(params.id);
    if (!profile) {
      set.status = 404;
      return { success: false, error: "Profile not found" };
    }
    const execution = profileService.getExecution(params.id);
    return {
      success: true,
      data: {
        profile: profile.name,
        steps: profile.steps.length,
        execution: execution ?? null,
      },
    };
  })

  // Error handler
  .onError(({ error, set }) => {
    console.error("[Server] Error:", error);
    set.status = 500;
    return {
      success: false,
      error: error instanceof Error ? error.message : "Internal server error",
    };
  })

  .listen(3000);

console.log(`
🌡️  MirAIe API Server is running!
📍 URL: http://${app.server?.hostname}:${app.server?.port}

Available endpoints:
  GET  /                    - API info
  POST /auth/login          - Login with MirAIe credentials
  POST /auth/logout         - Logout
  GET  /auth/status         - Check auth status
  POST /devices/discover    - Discover devices
  GET  /devices             - List all devices
  GET  /devices/:id/status  - Get device status
  POST /devices/:id/control - Send control command
  POST /mqtt/connect        - Connect to MQTT broker
  POST /mqtt/disconnect     - Disconnect from MQTT
  GET  /mqtt/status         - MQTT connection status
  GET  /profiles            - List all profiles
  POST /profiles            - Create a profile
  PUT  /profiles/:id        - Update a profile
  DEL  /profiles/:id        - Delete a profile
  POST /profiles/:id/start  - Start running a profile
  POST /profiles/:id/stop   - Stop a running profile
`);
