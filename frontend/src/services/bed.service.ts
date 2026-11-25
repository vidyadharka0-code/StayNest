import { api } from './api';
import { ApiResponse } from '../types/auth.types';
import { BedDetailWithRoomDto } from '../types/inventory.types';

export const bedService = {
  async getBedById(bedId: number): Promise<ApiResponse<{ bed: BedDetailWithRoomDto }>> {
    const res = await api.get<ApiResponse<{ bed: BedDetailWithRoomDto }>>(`/beds/${bedId}`);
    return res.data;
  },
};
