import { api } from "./api";
import { ApiResponse, AuthStatusResponse, LoginResponse, User } from "../types/auth.types";

export interface LoginCredentials {
  email: string;
  password: string;
}

export const authService = {
  /**
   * Submit credentials to login endpoint and receive authenticated user
   */
  async login(credentials: LoginCredentials): Promise<User> {
    const response = await api.post<ApiResponse<LoginResponse>>("/auth/login", credentials);
    const user = response.data.data?.user;
    if (!user) {
      throw new Error("Invalid response format received from login endpoint.");
    }
    return user;
  },

  /**
   * Clear session server-side and clear HTTP-only cookie
   */
  async logout(): Promise<void> {
    await api.post<ApiResponse<{ loggedOut: boolean }>>("/auth/logout");
  },

  /**
   * Query authentication status on application bootstrap
   */
  async checkStatus(): Promise<{ isAuthenticated: boolean; user: User | null }> {
    const response = await api.get<ApiResponse<AuthStatusResponse>>("/auth/status");
    const data = response.data.data;
    if (data?.isAuthenticated && data.user) {
      return { isAuthenticated: true, user: data.user };
    }
    return { isAuthenticated: false, user: null };
  },

  /**
   * Retrieve active authenticated profile
   */
  async getMe(): Promise<User> {
    const response = await api.get<ApiResponse<{ user: User }>>("/auth/me");
    const user = response.data.data?.user;
    if (!user) {
      throw new Error("User profile not found in response.");
    }
    return user;
  },
};
