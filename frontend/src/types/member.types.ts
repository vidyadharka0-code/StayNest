export type MemberStatus = 'ACTIVE' | 'INACTIVE';

export type AccountStatus = 'PENDING_ACTIVATION' | 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED';

export interface MemberAccountStatusDto {
  memberId: number;
  hasAccount: boolean;
  accountStatus: AccountStatus | 'UNREGISTERED';
  isActive: boolean;
  email: string | null;
  invitationSentAt: string | null;
  invitationExpiresAt: string | null;
  isInvited: boolean;
  canResend: boolean;
  canSuspend: boolean;
  canReactivate: boolean;
}

export type IdProofType =
  | 'Aadhaar'
  | 'PAN'
  | 'Passport'
  | 'Driving License'
  | 'Voter ID'
  | 'Other';

export interface ActiveAssignmentDto {
  assignmentId: number;
  bedId: number;
  bedNumber?: string;
  bedCode: string;
  roomId?: number;
  roomNumber: string;
  floorNumber: number;
  roomCategory?: string;
  agreedMonthlyRent: number;
  securityDeposit?: number;
  rentDueDay?: number;
  startDate: string;
  status: string;
}

export interface AssignmentHistoryItem {
  assignmentId: number;
  bedId: number;
  bedCode: string;
  roomNumber: string;
  floorNumber: number;
  startDate: string;
  endDate: string | null;
  agreedMonthlyRent: number;
  status: string;
}

export interface MemberListItemDto {
  id: number;
  fullName: string;
  phone: string;
  email: string | null;
  status: MemberStatus;
  createdAt: string;
  currentAssignment: ActiveAssignmentDto | null;
  accountStatus?: AccountStatus | string | null;
  userId?: number | null;
}

export interface MemberProfileDto {
  id: number;
  fullName: string;
  phone: string;
  email: string | null;
  idProofType: string;
  idProofNumberMasked: string;
  emergencyContactName: string;
  emergencyContactRelation: string;
  emergencyContactPhone: string;
  status: MemberStatus;
  createdAt: string;
  updatedAt: string;
  accountStatus?: AccountStatus | string | null;
  userId?: number | null;
  devPreviewUrl?: string;
  currentAssignment: ActiveAssignmentDto | null;
  assignmentHistory: AssignmentHistoryItem[];
}

export interface ListMembersResponse {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  members: MemberListItemDto[];
}

export interface ListMembersParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: MemberStatus;
  floorNumber?: number;
  roomId?: number;
  roomNumber?: string;
  sortBy?: 'name' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
}

export interface CreateMemberPayload {
  fullName: string;
  phone: string;
  email?: string | null;
  idProofType: IdProofType;
  idProofNumber: string;
  emergencyContactName: string;
  emergencyContactRelation: string;
  emergencyContactPhone: string;
}

export interface UpdateMemberPayload {
  fullName?: string;
  phone?: string;
  email?: string | null;
  idProofType?: IdProofType;
  idProofNumber?: string;
  emergencyContactName?: string;
  emergencyContactRelation?: string;
  emergencyContactPhone?: string;
}

export type MemberFilterType =
  | 'ALL'
  | 'ACTIVE'
  | 'INACTIVE'
  | 'ASSIGNED'
  | 'UNASSIGNED';
