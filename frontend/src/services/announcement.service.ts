import { api } from './api';
import { ApiResponse } from '../types/auth.types';
import {
  AnnouncementDto,
  ListAnnouncementsParams,
  ListAnnouncementsResponse,
  CreateAnnouncementPayload,
  UpdateAnnouncementPayload,
} from '../types/announcement.types';

export const announcementService = {
  /**
   * List announcements for owner management with search, filters, pagination, and metrics
   */
  async listAnnouncements(
    params?: ListAnnouncementsParams
  ): Promise<ApiResponse<ListAnnouncementsResponse>> {
    const res = await api.get<ApiResponse<ListAnnouncementsResponse>>('/announcements', {
      params,
    });
    return res.data;
  },

  /**
   * Get member announcement feed (sorted newest first)
   */
  async getFeed(): Promise<ApiResponse<{ records: AnnouncementDto[] }>> {
    const res = await api.get<ApiResponse<{ records: AnnouncementDto[] }>>(
      '/announcements/feed'
    );
    return res.data;
  },

  /**
   * Get single announcement by ID
   */
  async getById(id: number): Promise<ApiResponse<AnnouncementDto>> {
    const res = await api.get<ApiResponse<AnnouncementDto>>(`/announcements/${id}`);
    return res.data;
  },

  /**
   * Create a new announcement (Owner only)
   */
  async create(
    payload: CreateAnnouncementPayload
  ): Promise<ApiResponse<AnnouncementDto>> {
    const res = await api.post<ApiResponse<AnnouncementDto>>(
      '/announcements',
      payload
    );
    return res.data;
  },

  /**
   * Update an announcement (Owner only)
   */
  async update(
    id: number,
    payload: UpdateAnnouncementPayload
  ): Promise<ApiResponse<AnnouncementDto>> {
    const res = await api.patch<ApiResponse<AnnouncementDto>>(
      `/announcements/${id}`,
      payload
    );
    return res.data;
  },

  /**
   * Deactivate or reactivate an announcement (Owner only)
   * DEF-7G-05: Supports providing newExpiresAt for expired announcements
   */
  async updateStatus(
    id: number,
    isActive: boolean,
    newExpiresAt?: string
  ): Promise<ApiResponse<AnnouncementDto>> {
    const res = await api.patch<ApiResponse<AnnouncementDto>>(
      `/announcements/${id}/status`,
      { isActive, ...(newExpiresAt ? { newExpiresAt } : {}) }
    );
    return res.data;
  },

  /**
   * Archive an announcement (soft delete to preserve history, Owner only)
   */
  async archive(id: number): Promise<ApiResponse<AnnouncementDto>> {
    const res = await api.patch<ApiResponse<AnnouncementDto>>(
      `/announcements/${id}/archive`
    );
    return res.data;
  },

  /**
   * Restore an archived announcement (Owner only)
   */
  async restore(id: number): Promise<ApiResponse<AnnouncementDto>> {
    const res = await api.patch<ApiResponse<AnnouncementDto>>(
      `/announcements/${id}/restore`
    );
    return res.data;
  },

  /**
   * Delete an announcement (soft-archives published notices to preserve history, Owner only)
   */
  async delete(id: number): Promise<ApiResponse<{ id: number }>> {
    const res = await api.delete<ApiResponse<{ id: number }>>(
      `/announcements/${id}`
    );
    return res.data;
  },
};
