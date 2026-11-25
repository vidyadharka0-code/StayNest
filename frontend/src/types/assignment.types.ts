import { BedStatus } from './inventory.types';

export type MemberStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';

export interface ActiveAssignmentDto {
  assignmentId: number;
  bedId: number;
  bedCode: string;
  roomNumber: string;
  floorNumber: number;
  startDate: string;
  agreedMonthlyRent: number;
}

export interface MemberListItemDto {
  id: number;
  fullName: string;
  phone: string;
  email: string | null;
  status: MemberStatus;
  createdAt: string;
  currentAssignment: ActiveAssignmentDto | null;
}

export interface MembersListResponse {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  members: MemberListItemDto[];
}

export interface CreateAssignmentPayload {
  memberId: number;
  bedId: number;
  startDate?: string;
  joiningDate?: string;
  agreedMonthlyRent: number;
  securityDeposit?: number;
  rentDueDay?: number;
  notes?: string | null;
}

export interface MoveOutPayload {
  moveOutDate?: string;
  endDate?: string;
  notes?: string | null;
}

export interface AssignmentDetailDto {
  id: number;
  status: string;
  startDate: string;
  endDate: string | null;
  agreedMonthlyRent: number;
  securityDeposit: number;
  rentDueDay: number;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  member: {
    id: number;
    fullName: string;
    phone: string;
    email: string | null;
    status: MemberStatus;
    idProofType: string;
    idProofNumberMasked: string;
    emergencyContactName: string;
    emergencyContactPhone: string;
  };
  bed: {
    id: number;
    bedNumber: string;
    bedCode: string;
    status: BedStatus;
  };
  room: {
    id: number;
    roomNumber: string;
    capacity: number;
    roomCategory: string;
    configuredMonthlyRent: number;
  };
  floor: {
    id: number;
    floorNumber: number;
    name: string;
  };
}
