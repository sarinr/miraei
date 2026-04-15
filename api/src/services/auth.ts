/**
 * MirAIe Authentication Service
 * Handles login, token management, and auto-refresh
 */

import axios, { type AxiosInstance, type AxiosError } from "axios";
import {
  AUTH_BASE_URL,
  APP_BASE_URL,
  CLIENT_ID,
  API_TIMEOUT,
} from "../constants";
import type {
  LoginCredentials,
  AuthResponse,
  AuthState,
  HomeResponse,
} from "../types";

export class AuthService {
  private httpClient: AxiosInstance;
  private appClient: AxiosInstance;
  private state: AuthState = {
    accessToken: null,
    homeId: null,
    userId: null,
    isAuthenticated: false,
  };

  constructor() {
    this.httpClient = axios.create({
      baseURL: AUTH_BASE_URL,
      timeout: API_TIMEOUT,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
    });

    this.appClient = axios.create({
      baseURL: APP_BASE_URL,
      timeout: API_TIMEOUT,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
    });

    // Add response interceptor for token refresh
    this.appClient.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        if (error.response?.status === 401 && this.state.accessToken) {
          console.log("[Auth] Token expired, attempting refresh...");
          // For now, we don't have refresh token flow - user needs to re-login
          this.state.isAuthenticated = false;
        }
        return Promise.reject(error);
      }
    );
  }

  /**
   * Generate a random scope for the session
   */
  private generateScope(): string {
    const randomNum = Math.floor(Math.random() * 1000000);
    return `an_${randomNum}`;
  }

  /**
   * Login with email/mobile and password
   */
  async login(credentials: LoginCredentials): Promise<AuthState> {
    try {
      const payload: Record<string, string> = {
        clientId: CLIENT_ID,
        password: credentials.password,
        scope: this.generateScope(),
      };

      // Get the user ID (either email or mobile)
      const userId = credentials.email || credentials.mobile;
      
      if (!userId) {
        throw new Error("Either email or mobile number is required");
      }

      // Auto-detect if it's email or mobile based on @ symbol (like original Python code)
      if (userId.includes("@")) {
        payload.email = userId;
      } else {
        payload.mobile = userId;
      }

      console.log("[Auth] Attempting login...");

      const response = await this.httpClient.post<AuthResponse>(
        "/userManagement/login",
        payload
      );

      this.state.accessToken = response.data.accessToken;
      this.state.userId = response.data.userId || null;

      // Update app client with auth header
      this.appClient.defaults.headers.common[
        "Authorization"
      ] = `Bearer ${this.state.accessToken}`;

      // Fetch home ID for MQTT authentication
      await this.fetchHomeId();

      this.state.isAuthenticated = true;
      console.log("[Auth] Login successful");

      return this.getState();
    } catch (error) {
      console.error("[Auth] Login failed:", error);
      this.state.isAuthenticated = false;
      throw error;
    }
  }

  /**
   * Fetch the home ID (required for MQTT connection)
   */
  private async fetchHomeId(): Promise<void> {
    try {
      const response = await this.appClient.get<HomeResponse[]>(
        "/homeManagement/homes"
      );

      if (response.data && response.data.length > 0) {
        this.state.homeId = response.data[0].homeId;
        console.log("[Auth] Home ID fetched:", this.state.homeId);
      } else {
        throw new Error("No homes found for this account");
      }
    } catch (error) {
      console.error("[Auth] Failed to fetch home ID:", error);
      throw error;
    }
  }

  /**
   * Get current authentication state
   */
  getState(): AuthState {
    return { ...this.state };
  }

  /**
   * Get access token
   */
  getAccessToken(): string | null {
    return this.state.accessToken;
  }

  /**
   * Get home ID (used as MQTT username)
   */
  getHomeId(): string | null {
    return this.state.homeId;
  }

  /**
   * Check if authenticated
   */
  isAuthenticated(): boolean {
    return this.state.isAuthenticated && !!this.state.accessToken;
  }

  /**
   * Get the authenticated app client for API calls
   */
  getAppClient(): AxiosInstance {
    return this.appClient;
  }

  /**
   * Logout and clear state
   */
  logout(): void {
    this.state = {
      accessToken: null,
      homeId: null,
      userId: null,
      isAuthenticated: false,
    };
    delete this.appClient.defaults.headers.common["Authorization"];
    console.log("[Auth] Logged out");
  }
}

// Singleton instance
export const authService = new AuthService();
