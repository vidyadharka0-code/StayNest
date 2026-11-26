/**
 * StayNest – Phase 7E Payment Collection Management Types
 */

import { RentStatus } from './rent.types';

export type PaymentMethod =
  | 'CASH'
  | 'UPI'
  | 'BANK_TRANSFER'
  | 'CARD'
  | 'CHEQUE'
  | 'OTHER';

export interface PaymentDto {
  id: number;
  paymentId: number;
  rentRecordId: number;
  memberId: number;
  amount: number;
  paymentDate: string;
  paymentMethod: PaymentMethod;
  transactionReference?: string | null;
  notes?: string | null;
  idempotencyKey?: string | null;
  isReversed: boolean;
  reversedAt?: string | null;
  reversalReason?: string | null;
  createdAt: string;
  updatedAt: string;
  totalDue?: number | null;
  amountPaid?: number | null;
  balance?: number | null;
  rentStatus?: RentStatus | null;
  member?: {
    id: number;
    fullName: string;
    phone: string;
    email?: string | null;
    idProofNumberMasked?: string;
  };
  rentRecord?: {
    id: number;
    billingPeriod: string;
    dueDate: string;
    totalDue: number;
    amountPaid: number;
    balance: number;
    status: RentStatus;
  };
  recordedBy?: {
    id: number;
    name: string;
    email: string;
  };
  reversedBy?: {
    id: number;
    name: string;
    email: string;
  };
}

export interface RecordPaymentPayload {
  rentRecordId: number;
  amount: number;
  paymentMethod: PaymentMethod;
  transactionReference?: string | null;
  paymentDate?: string | null;
  notes?: string | null;
}

export interface ReversePaymentPayload {
  reason: string;
  notes?: string;
}

export interface ListPaymentsParams {
  page?: number;
  limit?: number;
  paymentMethod?: PaymentMethod;
  startDate?: string;
  endDate?: string;
  memberId?: number;
  rentRecordId?: number;
  billingMonth?: number;
  billingYear?: number;
  transactionReference?: string;
}

export interface PaymentPaginationDto {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaymentListResponse {
  records: PaymentDto[];
  pagination: PaymentPaginationDto;
}

export interface PaymentMethodCollection {
  method: PaymentMethod;
  amount: number;
  count: number;
}

export interface PaymentDateCollection {
  date: string;
  totalAmount: number;
  count: number;
}

export interface PaymentSummaryDto {
  totalCollected: number;
  paymentCount?: number;
  totalTransactions?: number;
  reversedCount?: number;
  cashCollection: number;
  upiCollection: number;
  bankTransferCollection: number;
  cardCollection: number;
  chequeCollection: number;
  otherCollection: number;
  collectionsByMethod?: PaymentMethodCollection[];
  collectionsByDate?: PaymentDateCollection[];
}

export interface ReversalResultDto {
  payment: PaymentDto;
  reversal: {
    paymentId: number;
    reversedAt: string;
    reversalReason: string;
    reversedByUserId?: number;
    previousAmountPaid: number;
    newAmountPaid: number;
    totalDue: number;
    remainingBalance: number;
    revisedRentStatus: RentStatus;
  };
}
