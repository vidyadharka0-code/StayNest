import { api } from './api';
import { ApiResponse } from '../types/auth.types';
import {
  ListMembersParams,
  ListMembersResponse,
  MemberProfileDto,
  CreateMemberPayload,
  UpdateMemberPayload,
  MemberStatus,
} from '../types/member.types';

export const memberService = {
  async getMembers(params?: ListMembersParams): Promise<ApiResponse<ListMembersResponse>> {
    const res = await api.get<ApiResponse<ListMembersResponse>>('/members', { params });
    return res.data;
  },

  async getMemberById(memberId: number): Promise<ApiResponse<{ member: MemberProfileDto }>> {
    const res = await api.get<ApiResponse<{ member: MemberProfileDto }>>(`/members/${memberId}`);
    return res.data;
  },

  async registerMember(
    payload: CreateMemberPayload
  ): Promise<ApiResponse<{ member: Omit<MemberProfileDto, 'assignmentHistory'> }>> {
    const res = await api.post<ApiResponse<{ member: Omit<MemberProfileDto, 'assignmentHistory'> }>>(
      '/members',
      payload
    );
    return res.data;
  },

  async updateMember(
    memberId: number,
    payload: UpdateMemberPayload
  ): Promise<ApiResponse<{ member: Omit<MemberProfileDto, 'assignmentHistory'> }>> {
    const res = await api.patch<ApiResponse<{ member: Omit<MemberProfileDto, 'assignmentHistory'> }>>(
      `/members/${memberId}`,
      payload
    );
    return res.data;
  },

  async updateMemberStatus(
    memberId: number,
    status: MemberStatus
  ): Promise<ApiResponse<{ member: Omit<MemberProfileDto, 'assignmentHistory'> }>> {
    const res = await api.patch<ApiResponse<{ member: Omit<MemberProfileDto, 'assignmentHistory'> }>>(
      `/members/${memberId}/status`,
      { status }
    );
    return res.data;
  },

  async getMemberPayments(memberId: number): Promise<
    ApiResponse<{
      payments: any[];
      summary?: {
        totalPaymentsReceived: number;
        lastPaymentDate: string | null;
      };
    }>
  > {
    const res = await api.get(`/members/${memberId}/payments`);
    return res.data;
  },
};
