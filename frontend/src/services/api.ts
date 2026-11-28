import axios, { AxiosError } from "axios";
import { ApiResponse, ApiError } from "../types/auth.types";

const baseURL = import.meta.env.VITE_API_BASE_URL || "/api";

export const api = axios.create({
  baseURL,
  withCredentials: true, // Required for secure HTTP-only cookie exchange
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiResponse>) => {
    const responseData = error.response?.data;
    const firstDetailMessage = Array.isArray(responseData?.error?.details)
      ? (responseData?.error?.details[0] as any)?.message
      : undefined;

    let message =
      firstDetailMessage ||
      responseData?.message;

    if (!message) {
      if (error.response?.status === 500 && (!responseData || typeof responseData === "string")) {
        message = "Backend server is unreachable. Please ensure the backend server is running on port 5000.";
      } else {
        message = error.message || "An unexpected server error occurred.";
      }
    }

    const apiError: ApiError = {
      statusCode: error.response?.status || 500,
      code: responseData?.code || responseData?.error?.code || "NETWORK_ERROR",
      message,
      details: responseData?.error?.details,
    };

    return Promise.reject(apiError);
  }
);
