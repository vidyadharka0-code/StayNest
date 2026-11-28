export type AnnouncementPriority = 'NORMAL' | 'IMPORTANT' | 'CRITICAL';
export type AnnouncementStatus = 'ACTIVE' | 'EXPIRED' | 'ARCHIVED';
export type AnnouncementLifecycleStatus = 'ACTIVE' | 'EXPIRED' | 'DEACTIVATED' | 'ARCHIVED';

export interface AnnouncementAuthorDto {
  id: number;
  name: string;
  email: string;
  role: string;
}

export interface AnnouncementDto {
  id: number;
  propertyId: number;
  authorUserId: number;
  title: string;
  content: string;
  priority: AnnouncementPriority;
  expiresAt: string | null;
  originalExpiresAt?: string | null;
  status: AnnouncementStatus;
  isActive: boolean;
  isExpired: boolean;
  isDeactivated?: boolean;
  isArchived?: boolean;
  lifecycleStatus?: AnnouncementLifecycleStatus;
  createdAt: string;
  updatedAt: string;
  author?: AnnouncementAuthorDto;
}

export interface AnnouncementMetricsDto {
  total: number;
  activeCount: number;
  expiredCount: number;
  deactivatedCount?: number;
  archivedCount?: number;
  criticalCount: number;
}

export interface ListAnnouncementsParams {
  page?: number;
  limit?: number;
  search?: string;
  priority?: AnnouncementPriority;
  status?: 'ALL' | 'ACTIVE' | 'EXPIRED' | 'ARCHIVED' | 'DEACTIVATED';
  includeArchived?: boolean;
}

export interface ListAnnouncementsResponse {
  records: AnnouncementDto[];
  metrics: AnnouncementMetricsDto;
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface CreateAnnouncementPayload {
  title: string;
  content: string;
  priority?: AnnouncementPriority;
  expiresAt?: string | null;
}

export interface UpdateAnnouncementPayload {
  title?: string;
  content?: string;
  priority?: AnnouncementPriority;
  expiresAt?: string | null;
}
