/**
 * StayNest – Phase 7D Rent Management Types
 */

export type RentStatus = 'PENDING' | 'PARTIALLY_PAID' | 'PAID' | 'OVERDUE';

export interface RentMemberSummaryDto {
  id: number;
  fullName: string;
  phone: string;
  email?: string | null;
  status: string;
  idProofType?: string;
  idProofNumberMasked?: string;
}

export interface RentBedAssignmentDto {
  id: number;
  agreedMonthlyRent: number;
  rentDueDay: number;
  status: string;
  bed?: {
    id: number;
    bedNumber: string;
    bedCode: string;
    status: string;
    room?: {
      id: number;
      roomNumber: string;
      floor?: {
        id: number;
        floorNumber: number;
        name: string;
      };
    };
  };
}

export interface RentRecordPaymentItemDto {
  id: number;
  amount: number;
  paymentDate: string;
  paymentMethod: string;
  transactionReference?: string | null;
  createdAt: string;
}

export interface RentRecordDto {
  id: number;
  memberId: number;
  bedAssignmentId: number;
  billingPeriod: string;
  billingMonth: number;
  billingYear: number;
  dueDate: string;
  baseRent: number;
  penaltyAmount: number;
  discountAmount: number;
  totalDue: number;
  amountDue: number;
  amountPaid: number;
  status: RentStatus;
  createdAt: string;
  updatedAt: string;
  member?: RentMemberSummaryDto;
  bedAssignment?: RentBedAssignmentDto;
  payments?: RentRecordPaymentItemDto[];
}

export interface RentSummaryDto {
  billingMonth: number;
  billingYear: number;
  billingPeriod: string;
  totalRentGenerated: number;
  billedMembersCount: number;
  pendingRentAmount: number;
  overdueRentAmount: number;
  paidAmount: number;
  pendingRecordCount: number;
  overdueRecordCount: number;
  paidRecordCount: number;
  partiallyPaidRecordCount: number;
}

export interface ListRentParams {
  page?: number;
  limit?: number;
  billingMonth?: number;
  billingYear?: number;
  status?: RentStatus;
  search?: string;
  floorId?: number;
  roomId?: number;
}

export interface GenerateRentInput {
  billingMonth: number;
  billingYear: number;
  dueDay?: number;
}

export interface GenerateRentResult {
  billingMonth: number;
  billingYear: number;
  generatedCount: number;
  skippedCount: number;
  failedCount: number;
  skippedDetails: Array<{
    memberId: number;
    memberName: string;
    reason: string;
  }>;
}
