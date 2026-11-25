import { api } from './api';
import { ApiResponse } from '../types/auth.types';
import {
  CreateAssignmentPayload,
  MoveOutPayload,
  AssignmentDetailDto,
} from '../types/assignment.types';

export const assignmentService = {
  async createAssignment(payload: CreateAssignmentPayload): Promise<ApiResponse<{ assignment: AssignmentDetailDto }>> {
    const res = await api.post<ApiResponse<{ assignment: AssignmentDetailDto }>>('/assignments', payload);
    return res.data;
  },

  async getAssignmentById(assignmentId: number): Promise<ApiResponse<{ assignment: AssignmentDetailDto }>> {
    const res = await api.get<ApiResponse<{ assignment: AssignmentDetailDto }>>(`/assignments/${assignmentId}`);
    return res.data;
  },

  async moveOutMember(
    assignmentId: number,
    payload: MoveOutPayload
  ): Promise<ApiResponse<{ assignment: AssignmentDetailDto; freedBed: { id: number; bedCode: string; status: string } }>> {
    const res = await api.post(`/assignments/${assignmentId}/move-out`, payload);
    return res.data;
  },
};
