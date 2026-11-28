import { api } from "./api";
import { ApiResponse } from "../types/auth.types";
import {
  MemberDashboardData,
  MemberProfileData,
  MemberRentListResponse,
  MemberPaymentsResponse,
  MemberComplaintsResponse,
  MemberComplaintDetailDto,
  CreateMemberComplaintPayload,
  MemberComplaintDto,
} from "../types/memberPortal.types";

export const memberPortalService = {
  /**
   * Fetch resident dashboard overview metrics
   */
  async getDashboard(): Promise<ApiResponse<MemberDashboardData>> {
    const res = await api.get<ApiResponse<MemberDashboardData>>("/member/dashboard");
    return res.data;
  },

  /**
   * Fetch resident profile details with masked KYC
   */
  async getProfile(): Promise<ApiResponse<MemberProfileData>> {
    const res = await api.get<ApiResponse<MemberProfileData>>("/member/profile");
    return res.data;
  },

  /**
   * Fetch member rent records with optional month & status filters
   */
  async getRentRecords(params?: {
    billingMonth?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<ApiResponse<MemberRentListResponse>> {
    const res = await api.get<ApiResponse<MemberRentListResponse>>("/member/rent", {
      params,
    });
    return res.data;
  },

  /**
   * Fetch member payment history
   */
  async getPayments(params?: {
    page?: number;
    limit?: number;
  }): Promise<ApiResponse<MemberPaymentsResponse>> {
    const res = await api.get<ApiResponse<MemberPaymentsResponse>>("/member/payments", {
      params,
    });
    return res.data;
  },

  /**
   * Download official payment receipt PDF
   */
  async downloadReceiptPdf(paymentId: number): Promise<{ blob: Blob; filename: string }> {
    const res = await api.get(`/member/payments/${paymentId}/receipt`, {
      responseType: "blob",
    });

    const contentDisposition = res.headers["content-disposition"] || "";
    const filenameMatch = contentDisposition.match(/filename="?([^";]+)"?/);
    const filename = filenameMatch ? filenameMatch[1] : `Receipt-${paymentId}.pdf`;

    return {
      blob: new Blob([res.data], { type: "application/pdf" }),
      filename,
    };
  },

  /**
   * Fetch member submitted complaints
   */
  async getComplaints(params?: {
    status?: string;
    category?: string;
    page?: number;
    limit?: number;
  }): Promise<ApiResponse<MemberComplaintsResponse>> {
    const res = await api.get<ApiResponse<MemberComplaintsResponse>>("/member/complaints", {
      params,
    });
    return res.data;
  },

  /**
   * Fetch single complaint details with timeline updates
   */
  async getComplaintById(
    complaintId: number
  ): Promise<ApiResponse<MemberComplaintDetailDto>> {
    const res = await api.get<ApiResponse<MemberComplaintDetailDto>>(
      `/member/complaints/${complaintId}`
    );
    return res.data;
  },

  /**
   * Submit a new maintenance complaint
   */
  async createComplaint(
    payload: CreateMemberComplaintPayload
  ): Promise<ApiResponse<MemberComplaintDto>> {
    const res = await api.post<ApiResponse<MemberComplaintDto>>(
      "/member/complaints",
      payload
    );
    return res.data;
  },
};
