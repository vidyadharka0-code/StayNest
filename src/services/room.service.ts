import { prisma } from "../config/prisma.js";
import { BedStatus, AssignmentStatus } from "@prisma/client";
import { AppError } from "../utils/appError.js";

export interface BedOccupantDto {
  memberId: number;
  fullName: string;
  phone: string | null;
  joiningDate: string;
  agreedMonthlyRent: number;
  assignmentStatus: string;
  assignmentId: number;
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

export interface RoomBedListItemDto {
  id: number;
  bedNumber: string;
  bedCode: string;
  status: BedStatus;
  roomId: number;
  roomNumber: string;
  floorNumber: number;
  currentOccupant: BedOccupantDto | null;
}

export interface RoomBedsResponseDto {
  roomId: number;
  roomNumber: string;
  floorNumber: number;
  totalBeds: number;
  beds: RoomBedListItemDto[];
}

export async function getRoomById(roomId: number): Promise<RoomDetailDto> {
  const room = await prisma.room.findUnique({
    where: { id: roomId },
    include: {
      floor: true,
      roomType: true,
      beds: {
        orderBy: { bedNumber: "asc" },
        include: {
          assignments: {
            where: { status: AssignmentStatus.ACTIVE },
            include: {
              member: {
                select: {
                  id: true,
                  fullName: true,
                  phone: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!room) {
    throw new AppError("Room not found", 404, undefined, "ROOM_NOT_FOUND");
  }

  let availableBeds = 0;
  let occupiedBeds = 0;

  const beds: BedDetailDto[] = room.beds.map((bed) => {
    if (bed.status === BedStatus.AVAILABLE) {
      availableBeds++;
    } else if (bed.status === BedStatus.OCCUPIED) {
      occupiedBeds++;
    }

    const activeAssignment = bed.assignments[0];
    const currentOccupant: BedOccupantDto | null = activeAssignment
      ? {
          memberId: activeAssignment.member.id,
          fullName: activeAssignment.member.fullName,
          phone: activeAssignment.member.phone,
          joiningDate: activeAssignment.startDate.toISOString().split("T")[0],
          agreedMonthlyRent: Number(activeAssignment.agreedMonthlyRent),
          assignmentStatus: activeAssignment.status,
          assignmentId: activeAssignment.id,
        }
      : null;

    return {
      id: bed.id,
      bedNumber: bed.bedNumber,
      bedCode: bed.bedCode,
      status: bed.status,
      currentOccupant,
    };
  });

  const totalBeds = beds.length;
  const occupancyPercentage =
    totalBeds > 0 ? Number(((occupiedBeds / totalBeds) * 100).toFixed(1)) : 0;

  return {
    id: room.id,
    roomNumber: room.roomNumber,
    floor: {
      id: room.floor.id,
      floorNumber: room.floor.floorNumber,
      name: room.floor.name,
    },
    roomType: {
      id: room.roomType.id,
      name: room.roomType.name,
      sharingType: room.roomType.sharingType,
      defaultMonthlyRent: Number(room.roomType.defaultMonthlyRent),
    },
    capacity: room.capacity,
    configuredMonthlyRent: Number(room.roomType.defaultMonthlyRent),
    totalBeds,
    availableBeds,
    occupiedBeds,
    occupancyPercentage,
    beds,
  };
}

export async function getRoomBeds(roomId: number): Promise<RoomBedsResponseDto> {
  const room = await prisma.room.findUnique({
    where: { id: roomId },
    include: {
      floor: true,
      beds: {
        orderBy: { bedNumber: "asc" },
        include: {
          assignments: {
            where: { status: AssignmentStatus.ACTIVE },
            include: {
              member: {
                select: {
                  id: true,
                  fullName: true,
                  phone: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!room) {
    throw new AppError("Room not found", 404, undefined, "ROOM_NOT_FOUND");
  }

  const beds: RoomBedListItemDto[] = room.beds.map((bed) => {
    const activeAssignment = bed.assignments[0];
    const currentOccupant: BedOccupantDto | null = activeAssignment
      ? {
          memberId: activeAssignment.member.id,
          fullName: activeAssignment.member.fullName,
          phone: activeAssignment.member.phone,
          joiningDate: activeAssignment.startDate.toISOString().split("T")[0],
          agreedMonthlyRent: Number(activeAssignment.agreedMonthlyRent),
          assignmentStatus: activeAssignment.status,
          assignmentId: activeAssignment.id,
        }
      : null;

    return {
      id: bed.id,
      bedNumber: bed.bedNumber,
      bedCode: bed.bedCode,
      status: bed.status,
      roomId: room.id,
      roomNumber: room.roomNumber,
      floorNumber: room.floor.floorNumber,
      currentOccupant,
    };
  });

  return {
    roomId: room.id,
    roomNumber: room.roomNumber,
    floorNumber: room.floor.floorNumber,
    totalBeds: beds.length,
    beds,
  };
}
