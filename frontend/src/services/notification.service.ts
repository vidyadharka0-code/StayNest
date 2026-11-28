import { api } from './api';
import { ApiResponse } from '../types/auth.types';
import {
  ListNotificationsParams,
  NotificationListResponse,
} from '../types/notification.types';

export const notificationService = {
  /**
   * List notifications for authenticated user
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
  async markAsRead(id: number): Promise<ApiResponse<{ id: number; isRead: boolean }>> {
    const res = await api.patch<ApiResponse<{ id: number; isRead: boolean }>>(
      `/notifications/${id}/read`
    );
    return res.data;
  },

  /**
   * Mark all notifications as read for current user
   */
  async markAllAsRead(): Promise<ApiResponse<{ markedCount: number }>> {
    const res = await api.post<ApiResponse<{ markedCount: number }>>(
      '/notifications/read-all'
    );
    return res.data;
  },
};
