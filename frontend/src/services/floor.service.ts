import { api } from './api';
import { ApiResponse } from '../types/auth.types';
import { FloorSummaryDto, FloorRoomsResponse } from '../types/inventory.types';

export const floorService = {
  async getAllFloors(): Promise<ApiResponse<{ floors: FloorSummaryDto[] }>> {
    const res = await api.get<ApiResponse<{ floors: FloorSummaryDto[] }>>('/floors');
    return res.data;
  },

  async getFloorRooms(floorId: number): Promise<ApiResponse<FloorRoomsResponse>> {
    const res = await api.get<ApiResponse<FloorRoomsResponse>>(`/floors/${floorId}/rooms`);
    return res.data;
  },
};
