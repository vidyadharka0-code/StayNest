import { api } from './api';
import { ApiResponse } from '../types/auth.types';
import {
  ComplaintDto,
  ComplaintSummaryDto,
  ListComplaintsParams,
  ComplaintListResponse,
  CreateComplaintPayload,
  UpdateComplaintStatusPayload,
  AddComplaintUpdatePayload,
  ComplaintUpdateDto,
} from '../types/complaint.types';

export const complaintService = {
  /**
   * List complaints with filtering and pagination
   */
  async listComplaints(
    params?: ListComplaintsParams
  ): Promise<ApiResponse<ComplaintListResponse>> {
    const res = await api.get<ApiResponse<ComplaintListResponse>>('/complaints', {
      params,
    });
    return res.data;
  },

  /**
   * Retrieve complaint status counts and priority metrics
   */
  async getSummary(): Promise<ApiResponse<ComplaintSummaryDto>> {
    const res = await api.get<ApiResponse<ComplaintSummaryDto>>('/complaints/summary');
    return res.data;
  },

  /**
   * Alias for getSummary
   */
  async getComplaintSummary(): Promise<ApiResponse<ComplaintSummaryDto>> {
    return this.getSummary();
  },

  /**
   * Retrieve full details of a specific complaint by ID
   */
  async getComplaintById(
    id: number
  ): Promise<ApiResponse<{ complaint: ComplaintDto }>> {
    const res = await api.get<ApiResponse<{ complaint: ComplaintDto }>>(
      `/complaints/${id}`
    );
    return res.data;
  },

  /**
   * Register a new complaint ticket
   */
  async createComplaint(
    payload: CreateComplaintPayload
  ): Promise<ApiResponse<ComplaintDto>> {
    const res = await api.post<ApiResponse<ComplaintDto>>('/complaints', payload);
    return res.data;
  },

  /**
   * Update complaint status with transition log
   */
  async updateStatus(
    id: number,
    payload: UpdateComplaintStatusPayload
  ): Promise<ApiResponse<ComplaintDto>> {
    const res = await api.patch<ApiResponse<ComplaintDto>>(
      `/complaints/${id}/status`,
      {
        status: payload.status,
        comment: payload.comment || payload.notes,
      }
    );
    return res.data;
  },

  /**
   * Alias for updateStatus
   */
  async updateComplaintStatus(
    id: number,
    payload: UpdateComplaintStatusPayload
  ): Promise<ApiResponse<ComplaintDto>> {
    return this.updateStatus(id, payload);
  },

  /**
   * Add an investigation note or update comment
   */
  async addUpdate(
    id: number,
    payload: AddComplaintUpdatePayload
  ): Promise<ApiResponse<ComplaintUpdateDto>> {
    const res = await api.post<ApiResponse<ComplaintUpdateDto>>(
      `/complaints/${id}/updates`,
      {
        comment: payload.comment || payload.notes,
        statusTransition: payload.statusTransition,
      }
    );
    return res.data;
  },
};
