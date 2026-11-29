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

  /**
   * Validate activation token
   */
  async validateActivationToken(token: string): Promise<{
    valid: boolean;
    email: string;
    maskedEmail: string;
    fullName: string;
  }> {
    const response = await api.get<ApiResponse<{
      valid: boolean;
      email: string;
      maskedEmail: string;
      fullName: string;
    }>>(`/auth/member/activation-status?token=${encodeURIComponent(token)}`);
    const data = response.data.data;
    if (!data) {
      throw new Error("Invalid response received from server.");
    }
    return data;
  },

  /**
   * Activate member account with permanent password
   */
  async activateMember(input: {
    token: string;
    password: string;
    confirmPassword: string;
  }): Promise<{ user: User }> {
    const response = await api.post<ApiResponse<{ user: User }>>(
      "/auth/member/activate",
      input
    );
    const data = response.data.data;
    if (!data) {
      throw new Error("Invalid response received from activation endpoint.");
    }
    return data;
  },

  /**
   * Request password reset instructions (anti-enumeration)
   */
  async requestPasswordReset(email: string): Promise<{
    success: boolean;
    message: string;
    devPreviewUrl?: string;
  }> {
    const response = await api.post<ApiResponse<{
      success: boolean;
      message: string;
      devPreviewUrl?: string;
    }>>("/auth/member/forgot-password", { email });
    const data = response.data.data;
    if (!data) {
      throw new Error("Invalid response received from password reset endpoint.");
    }
    return data;
  },

  /**
   * Validate password reset token
   */
  async validateResetToken(token: string): Promise<{
    valid: boolean;
    maskedEmail: string;
    fullName: string;
  }> {
    const response = await api.get<ApiResponse<{
      valid: boolean;
      maskedEmail: string;
      fullName: string;
    }>>(`/auth/member/reset-status?token=${encodeURIComponent(token)}`);
    const data = response.data.data;
    if (!data) {
      throw new Error("Invalid response received from server.");
    }
    return data;
  },

  /**
   * Complete password reset with new password
   */
  async resetPassword(input: {
    token: string;
    password: string;
    confirmPassword: string;
  }): Promise<{ success: boolean; message: string }> {
    const response = await api.post<ApiResponse<{
      success: boolean;
      message: string;
    }>>("/auth/member/reset-password", input);
    const data = response.data.data;
    if (!data) {
      throw new Error("Invalid response received from server.");
    }
    return data;
  },
};
