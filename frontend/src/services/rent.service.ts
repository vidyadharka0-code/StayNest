import { api } from './api';
import { ApiResponse } from '../types/auth.types';
import {
  RentRecordDto,
  RentSummaryDto,
  ListRentParams,
  GenerateRentInput,
  GenerateRentResult,
} from '../types/rent.types';
import { PaymentDto } from '../types/payment.types';

export const rentService = {
  /**
   * Retrieve aggregate rent metrics (generated, paid, overdue, pending) for a billing period
   */
  async getSummary(params?: {
    billingMonth?: number;
    billingYear?: number;
  }): Promise<ApiResponse<RentSummaryDto>> {
    const res = await api.get<ApiResponse<RentSummaryDto>>('/rent/summary', { params });
    return res.data;
  },

  /**
   * List rent records with optional filters (month, year, status, search, pagination)
   */
  async listRentRecords(params?: ListRentParams): Promise<
    ApiResponse<{
      records: RentRecordDto[];
      pagination: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
      };
    }>
  > {
    const res = await api.get('/rent', { params });
    return res.data;
  },

  /**
   * Retrieve a single rent record by ID with member, room, and bed details
   */
  async getRentRecordById(rentId: number): Promise<ApiResponse<{ rentRecord: RentRecordDto }>> {
    const res = await api.get<ApiResponse<{ rentRecord: RentRecordDto }>>(`/rent/${rentId}`);
    return res.data;
  },

  /**
   * Retrieve chronological payment history for a specific rent record
   */
  async getRentPayments(rentId: number): Promise<
    ApiResponse<{
      rentRecord: {
        id: number;
        billingPeriod: string;
        totalDue: number;
        amountPaid: number;
        balance: number;
        status: string;
        dueDate: string;
      };
      member: {
        id: number;
        fullName: string;
        phone: string;
      };
      payments: PaymentDto[];
    }>
  > {
    const res = await api.get(`/rent/${rentId}/payments`);
    return res.data;
  },

  /**
   * Trigger monthly rent generation for active members
   */
  async generateMonthlyRent(input: GenerateRentInput): Promise<ApiResponse<GenerateRentResult>> {
    const res = await api.post<ApiResponse<GenerateRentResult>>('/rent/generate', input);
    return res.data;
  },
};
