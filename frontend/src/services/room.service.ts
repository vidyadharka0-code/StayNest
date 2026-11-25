import { api } from './api';
import { ApiResponse } from '../types/auth.types';
import { RoomDetailDto } from '../types/inventory.types';

export const roomService = {
  async getRoomById(roomId: number): Promise<ApiResponse<{ room: RoomDetailDto }>> {
    const res = await api.get<ApiResponse<{ room: RoomDetailDto }>>(`/rooms/${roomId}`);
    return res.data;
  },

  async getRoomBeds(roomId: number): Promise<ApiResponse<{
    roomId: number;
    roomNumber: string;
    floorNumber: number;
    totalBeds: number;
    beds: any[];
  }>> {
    const res = await api.get(`/rooms/${roomId}/beds`);
    return res.data;
  },
};
