export type BedStatus = 'AVAILABLE' | 'OCCUPIED' | 'MAINTENANCE';

export interface FloorSummaryDto {
  id: number;
  floorNumber: number;
  name: string;
  totalRooms: number;
  totalBeds: number;
  availableBeds: number;
  occupiedBeds: number;
  occupancyPercentage: number;
}

export interface FloorRoomDto {
  id: number;
  roomNumber: string;
  floorId: number;
  floorNumber: number;
  roomTypeId: number;
  roomCategory: string;
  sharingCapacity: number;
  configuredMonthlyRent: number;
  totalBeds: number;
  availableBeds: number;
  occupiedBeds: number;
  occupancyPercentage: number;
}

export interface FloorRoomsResponse {
  floor: {
    id: number;
    floorNumber: number;
    name: string;
  };
  totalRooms: number;
  rooms: FloorRoomDto[];
}

export interface BedOccupantDto {
  memberId: number;
  fullName: string;
  phone: string | null;
  joiningDate: string;
  agreedMonthlyRent: number;
  assignmentStatus: string;
  assignmentId: number;
  securityDeposit?: number;
  rentDueDay?: number;
}

export interface BedDetailDto {
  id: number;
  bedNumber: string;
  bedCode: string;
  status: BedStatus;
  currentOccupant: BedOccupantDto | null;
}

export interface RoomDetailDto {
  id: number;
  roomNumber: string;
  floor: {
    id: number;
    floorNumber: number;
    name: string;
  };
  roomType: {
    id: number;
    name: string;
    sharingType: number;
    defaultMonthlyRent: number;
  };
  capacity: number;
  configuredMonthlyRent: number;
  totalBeds: number;
  availableBeds: number;
  occupiedBeds: number;
  occupancyPercentage: number;
  beds: BedDetailDto[];
}

export interface BedDetailWithRoomDto {
  id: number;
  bedNumber: string;
  bedCode: string;
  status: BedStatus;
  room: {
    id: number;
    roomNumber: string;
    capacity: number;
    roomCategory: string;
    configuredMonthlyRent: number;
  };
  floor: {
    id: number;
    floorNumber: number;
    name: string;
  };
  currentOccupant: (BedOccupantDto & {
    securityDeposit: number;
    rentDueDay: number;
  }) | null;
}
