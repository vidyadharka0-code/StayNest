import { api } from './api';
import { ApiResponse } from '../types/auth.types';
import {
  PaymentDto,
  RecordPaymentPayload,
  ReversePaymentPayload,
  ListPaymentsParams,
  PaymentListResponse,
  PaymentSummaryDto,
  ReversalResultDto,
} from '../types/payment.types';

export const paymentService = {
  /**
   * List payments with optional filters and pagination
   */
  async listPayments(
    params?: ListPaymentsParams
  ): Promise<ApiResponse<PaymentListResponse>> {
    const res = await api.get<ApiResponse<PaymentListResponse>>('/payments', {
      params,
    });
    return res.data;
  },

  /**
   * Record a full or partial rent payment
   */
  async recordPayment(
    payload: RecordPaymentPayload,
    idempotencyKey?: string
  ): Promise<ApiResponse<PaymentDto>> {
    const headers: Record<string, string> = {};
    if (idempotencyKey) {
      headers['Idempotency-Key'] = idempotencyKey;
    }
    const res = await api.post<ApiResponse<PaymentDto>>('/payments', payload, { headers });
    return res.data;
  },

  /**
   * Reverse an existing payment with mandatory reason and optional notes
   */
  async reversePayment(
    paymentId: number,
    payload: ReversePaymentPayload
  ): Promise<ApiResponse<ReversalResultDto>> {
    const res = await api.post<ApiResponse<ReversalResultDto>>(
      `/payments/${paymentId}/reverse`,
      payload
    );
    return res.data;
  },

  /**
   * Retrieve payment details by ID
   */
  async getPaymentById(paymentId: number): Promise<ApiResponse<{ payment: PaymentDto }>> {
    const res = await api.get<ApiResponse<{ payment: PaymentDto }>>(`/payments/${paymentId}`);
    return res.data;
  },

  /**
   * Retrieve aggregated payment metrics
   */
  async getPaymentsSummary(params?: {
    billingMonth?: number;
    billingYear?: number;
    startDate?: string;
    endDate?: string;
    paymentMethod?: string;
  }): Promise<ApiResponse<PaymentSummaryDto>> {
    const res = await api.get<ApiResponse<PaymentSummaryDto>>('/payments/summary', { params });
    return res.data;
  },

  /**
   * Download official PDF receipt for a recorded payment
   */
  async downloadReceipt(paymentId: number, filename?: string): Promise<void> {
    const res = await api.get(`/payments/${paymentId}/receipt`, {
      responseType: 'blob',
    });
    const blob = new Blob([res.data], { type: 'application/pdf' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename || `StayNest-Receipt-${paymentId}.pdf`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};
