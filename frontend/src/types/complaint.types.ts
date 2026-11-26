/**
 * StayNest – Phase 7F Complaint & Maintenance Management Types
 */

export enum ComplaintCategory {
  ELECTRICAL = 'ELECTRICAL',
  PLUMBING = 'PLUMBING',
  WIFI = 'WIFI',
  CLEANING = 'CLEANING',
  CARPENTRY = 'CARPENTRY',
  FOOD = 'FOOD',
  OTHER = 'OTHER',
}

export enum ComplaintPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  URGENT = 'URGENT',
}

export enum ComplaintStatus {
  OPEN = 'OPEN',
  IN_PROGRESS = 'IN_PROGRESS',
  RESOLVED = 'RESOLVED',
  CLOSED = 'CLOSED',
}

export const MAINTENANCE_CATEGORIES: ComplaintCategory[] = [
  ComplaintCategory.ELECTRICAL,
  ComplaintCategory.PLUMBING,
  ComplaintCategory.WIFI,
  ComplaintCategory.CLEANING,
  ComplaintCategory.CARPENTRY,
];

export interface ComplaintAuthorDto {
  id: number;
  name: string;
  email: string;
  role: string;
}

export interface ComplaintUpdateDto {
  id: number;
  comment?: string;
  notes?: string;
  statusTransition?: ComplaintStatus | null;
  status?: ComplaintStatus | null;
  createdAt: string;
  author?: ComplaintAuthorDto;
  authorUser?: ComplaintAuthorDto;
}

export interface ComplaintMemberDto {
  id: number;
  fullName: string;
  phone: string;
  email?: string | null;
  idProofNumberMasked?: string;
}

export interface ComplaintRoomDto {
  id: number;
  roomNumber: string;
  floorId: number;
  floorNumber?: number;
  category?: string;
}

export interface ComplaintDto {
  id: number;
  title: string;
  description: string;
  category: ComplaintCategory;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  resolvedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  memberId: number;
  roomId: number;
  member?: ComplaintMemberDto;
  room?: ComplaintRoomDto;
  updates?: ComplaintUpdateDto[];
  _count?: {
    updates: number;
  };
}

export interface ComplaintSummaryDto {
  total: number;
  open: number;
  inProgress: number;
  resolved: number;
  closed: number;
  urgent: number;
  high: number;
  activeComplaints: number;
  maintenanceCount: number;
  totalComplaints?: number;
  openCount?: number;
  inProgressCount?: number;
  resolvedCount?: number;
  closedCount?: number;
  urgentCount?: number;
  highCount?: number;
}

export interface ListComplaintsParams {
  page?: number;
  limit?: number;
  status?: ComplaintStatus | '';
  priority?: ComplaintPriority | '';
  category?: ComplaintCategory | '';
  roomId?: number;
  memberId?: number;
  search?: string;
}

export interface ComplaintListResponse {
  complaints: ComplaintDto[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CreateComplaintPayload {
  memberId: number;
  roomId: number;
  title: string;
  description: string;
  category: ComplaintCategory;
  priority?: ComplaintPriority;
}

export interface UpdateComplaintStatusPayload {
  status: ComplaintStatus;
  comment?: string;
  notes?: string;
}

export interface AddComplaintUpdatePayload {
  comment?: string;
  notes?: string;
  statusTransition?: ComplaintStatus;
}
