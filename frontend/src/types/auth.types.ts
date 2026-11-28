export type UserRole = "OWNER" | "MANAGER" | "STAFF" | "MEMBER";

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  isActive: boolean;
  tokenVersion?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data: T;
  code?: string;
  error?: {
    code?: string;
    details?: unknown;
  };
  timestamp: string;
}

export interface AuthStatusResponse {
  isAuthenticated: boolean;
  user?: User;
}

export interface LoginResponse {
  user: User;
}

export interface ApiError {
  statusCode: number;
  code: string;
  message: string;
  details?: unknown;
}
