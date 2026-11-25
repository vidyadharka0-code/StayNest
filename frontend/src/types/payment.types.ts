/**
 * StayNest – Phase 7D Payment Management Types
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

export interface PaymentSummaryDto {
  totalCollected: number;
  totalTransactions: number;
  reversedCount: number;
  cashCollection: number;
  upiCollection: number;
  bankTransferCollection: number;
  cardCollection: number;
  chequeCollection: number;
  otherCollection: number;
}
