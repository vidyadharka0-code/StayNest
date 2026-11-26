import { api } from './api';
import { ApiResponse } from '../types/auth.types';
import {
  NotificationListResponse,
  ListNotificationsParams,
} from '../types/notification.types';

export const notificationService = {
  /**
   * List notifications for the authenticated user
   */
  async listNotifications(
    params?: ListNotificationsParams
  ): Promise<ApiResponse<NotificationListResponse>> {
    const res = await api.get<ApiResponse<NotificationListResponse>>(
      '/notifications',
      { params }
    );
    return res.data;
  },

  /**
   * Mark a single notification as read
   */
  async markAsRead(id: number): Promise<ApiResponse<void>> {
    const res = await api.patch<ApiResponse<void>>(`/notifications/${id}/read`);
    return res.data;
  },

  /**
   * Mark all notifications as read for current user
   */
  async markAllAsRead(): Promise<ApiResponse<void>> {
    const res = await api.post<ApiResponse<void>>('/notifications/read-all');
    return res.data;
  },
};
