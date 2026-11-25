import { api } from './api';
import { ApiResponse } from '../types/auth.types';
import { MembersListResponse } from '../types/assignment.types';

export interface GetMembersParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
}

export const memberService = {
  async getMembers(params?: GetMembersParams): Promise<ApiResponse<MembersListResponse>> {
    const res = await api.get<ApiResponse<MembersListResponse>>('/members', { params });
    return res.data;
  },

  async getMemberById(memberId: number): Promise<ApiResponse<{ member: any }>> {
    const res = await api.get(`/members/${memberId}`);
    return res.data;
  },
};
