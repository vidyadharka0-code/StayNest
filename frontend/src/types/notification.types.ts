/**
 * StayNest – Phase 7F Notification Types
 */

export type NotificationType =
  | 'RENT_DUE'
  | 'PAYMENT_RECEIVED'
  | 'NEW_COMPLAINT'
  | 'MAINTENANCE_ALERT'
  | 'GENERAL';

export interface NotificationDto {
  id: number;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  actionUrl?: string | null;
  createdAt: string;
}

export interface ListNotificationsParams {
  page?: number;
  limit?: number;
  isRead?: boolean;
}

export interface NotificationListResponse {
  records: NotificationDto[];
  unreadCount: number;
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}
